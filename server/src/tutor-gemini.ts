/* AI Tutor Gemini caller, strengthened 2026-12-28 (free tier still cannot
   promise 100% uptime):
   - HTTP 503 (high demand): one auto-retry of the same model after a
     short backoff, then the next fallback model.
   - Timeout / network failure: move to the next fallback model after a
     short backoff (retrying a hung model would just burn the budget).
   - HTTP 429 (quota): never retry the same model in a tight loop; try
     the next fallback model, which may have separate quota.
   - Fallback models verified available 2026-12-28.
   - Total wait capped ~22s. The key travels in a header, never the URL.
   Throws on total failure so the caller answers with the offline tutor
   (offline answers do not burn the daily quota). */

export const GEMINI_FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-flash-lite-latest",
];

export interface AskGeminiOptions {
  fetchFn?: typeof fetch;
  sleepFn?: (ms: number) => Promise<void>;
  deadlineMs?: number;
  perAttemptMs?: number;
}

export async function askGeminiText(
  prompt: string,
  opts: AskGeminiOptions = {},
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");
  const primary = (process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite")
    .replace(/[^a-zA-Z0-9._-]/g, "");
  const models = [...new Set([primary, ...GEMINI_FALLBACK_MODELS])];
  const fetchFn = opts.fetchFn ?? fetch;
  const sleep = opts.sleepFn
    ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const perAttemptMs = opts.perAttemptMs ?? 7000;
  const deadline = Date.now() + (opts.deadlineMs ?? 22000);
  let lastError: Error = new Error("Gemini unavailable");
  for (const model of models) {
    // attempt 0 = first try, attempt 1 = the single 503 auto-retry.
    for (let attempt = 0; attempt < 2; attempt++) {
      const remainingMs = deadline - Date.now();
      if (remainingMs < 1200) throw lastError;
      try {
        const res = await fetchFn(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
            }),
            signal: AbortSignal.timeout(Math.min(perAttemptMs, remainingMs)),
          },
        );
        if (!res.ok) {
          console.error(`tutor gemini model ${model} HTTP ${res.status} (attempt ${attempt + 1})`);
          lastError = new Error(`Gemini HTTP ${res.status}`);
          if (res.status === 503 && attempt === 0) {
            await sleep(700); // short backoff, then retry same model once
            continue;
          }
          break; // 429 / other errors: next fallback model, no tight retry
        }
        const body = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const text = (body.candidates?.[0]?.content?.parts ?? [])
          .map((part) => part.text ?? "")
          .join("")
          .trim();
        if (!text) { lastError = new Error("Gemini returned no text"); break; }
        return text.slice(0, 4000);
      } catch (err) {
        lastError = err instanceof Error ? err : new Error("Gemini request failed");
        console.error(`tutor gemini model ${model} failed: ${lastError.name}`);
        // Timeout/network: short backoff, then retry via next fallback model.
        if (deadline - Date.now() > 2000) await sleep(500);
        break;
      }
    }
  }
  throw lastError;
}
