import path from "node:path";
import os from "node:os";
import chokidar, { type FSWatcher } from "chokidar";

export function createWatcher(onChange: (path: string) => void): () => void {
  const home = os.homedir();
  const paths: string[] = [
    path.join(home, ".claude", "settings.json"),
    path.join(home, ".claude", "settings.local.json"),
    path.join(home, ".claude", ".mcp.json"),
    path.join(home, ".claude", "hooks", "hooks.json"),
    path.join(process.cwd(), ".claude", "settings.json"),
  ];

  let watcher: FSWatcher | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  const pending = new Set<string>();

  try {
    watcher = chokidar.watch(paths, {
      persistent: true,
      ignoreInitial: true,
      ignored: [/src/, /node_modules/],
      awaitWriteFinish: { stabilityThreshold: 100, pollInterval: 50 },
    });

    const fire = (p: string): void => {
      pending.add(p);
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        for (const pp of pending) onChange(pp);
        pending.clear();
      }, 200);
    };

    watcher.on("add", fire);
    watcher.on("change", fire);
    watcher.on("unlink", fire);
    watcher.on("error", (err: unknown) => {
      const e = err as NodeJS.ErrnoException;
      if (e?.code === "EMFILE" || e?.code === "ENFILE") {
        // Too many open files — log and continue.
        // eslint-disable-next-line no-console
        console.warn(
          `[watcher] file handle limit reached (${e.code}); watcher degraded`,
        );
        return;
      }
      // eslint-disable-next-line no-console
      console.warn("[watcher] error:", e?.message ?? String(err));
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("[watcher] failed to initialize:", (err as Error).message);
  }

  return () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    if (watcher) {
      void watcher.close();
    }
  };
}
