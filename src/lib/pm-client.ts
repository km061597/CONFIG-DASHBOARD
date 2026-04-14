const PM_URL = "http://localhost:6969/api/v1/tasks/create";
const TIMEOUT_MS = 2000;

export async function postTask(
  payload: unknown,
): Promise<{ ok: boolean; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(PM_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, error: `headless-pm responded ${res.status}` };
    }
    return { ok: true };
  } catch (e) {
    const err = e as NodeJS.ErrnoException & { name?: string };
    if (err.name === "AbortError") {
      return { ok: false, error: "headless-pm request timed out" };
    }
    if (
      err.code === "ECONNREFUSED" ||
      /ECONNREFUSED|fetch failed/i.test(err.message ?? "")
    ) {
      return { ok: false, error: "headless-pm not running" };
    }
    return { ok: false, error: err.message ?? "unknown error" };
  } finally {
    clearTimeout(timer);
  }
}
