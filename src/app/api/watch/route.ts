import { createWatcher } from "@/lib/watcher";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request): Promise<Response> {
  const encoder = new TextEncoder();
  let cleanup: (() => void) | null = null;
  let pingInterval: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (chunk: string): void => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          // controller closed
        }
      };

      send(`: connected\n\n`);

      cleanup = createWatcher((path: string) => {
        const payload = JSON.stringify({ path, ts: Date.now() });
        send(`data: ${payload}\n\n`);
      });

      pingInterval = setInterval(() => {
        send(`: ping\n\n`);
      }, 15000);

      const onAbort = (): void => {
        if (pingInterval) clearInterval(pingInterval);
        if (cleanup) cleanup();
        try {
          controller.close();
        } catch {
          // already closed
        }
      };

      if (req.signal.aborted) {
        onAbort();
      } else {
        req.signal.addEventListener("abort", onAbort);
      }
    },
    cancel() {
      if (pingInterval) clearInterval(pingInterval);
      if (cleanup) cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
