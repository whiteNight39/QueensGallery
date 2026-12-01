import { API_STAGE, API_URL } from "./config";
import type { ApiEnvelope } from "./types";

/**
 * A failed call. The API answers HTTP 200 even on failure, with responseCode other than "00" and a
 * responseMessage written for the buyer or the owner, so `message` can be shown as it is.
 * Codes from the API: 106 a field or business rule, 107 not signed in (or the temporary password is unchanged),
 * 86 wrong password, 25 not found, 117 already exists, 22 something went wrong.
 * Codes from here: NETWORK (no answer), TIMEOUT, HTTP_<status> (a non-200 answer), BAD_RESPONSE (not our JSON).
 */
export class ApiError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
  /** Signed out, or the session ended: 107 (and 115 from the template's JWT code, in case it comes back), or a bare 401. */
  get isAuth(): boolean {
    return this.code === "107" || this.code === "115" || this.code === "HTTP_401";
  }
  /** The request never got an answer we could read: worth trying again. */
  get isNetwork(): boolean {
    return this.code === "NETWORK" || this.code === "TIMEOUT";
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

/** A message safe to show for any thrown value. */
export const messageOf = (e: unknown, fallback = "Something went wrong. Please try again.") =>
  isApiError(e) ? e.message : fallback;

const NETWORK_MESSAGE = "We couldn't reach the shop. Check your connection and try again.";
const TIMEOUT_MESSAGE = "The shop is taking too long to answer. Check your connection and try again.";

export interface CallOptions {
  method?: "GET" | "POST";
  body?: unknown;
  query?: Record<string, string | undefined>;
  token?: string | null; // the owner's session token, sent as a Bearer header; never logged
  timeoutMs?: number;
  retries?: number; // GETs only: tries again after a network failure (not after an answer)
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** fetch with a timeout. Turns "no answer" into ApiError NETWORK or TIMEOUT. */
export async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } catch {
    if (ctrl.signal.aborted) throw new ApiError("TIMEOUT", TIMEOUT_MESSAGE);
    throw new ApiError("NETWORK", NETWORK_MESSAGE);
  } finally {
    clearTimeout(timer);
  }
}

/** One call to `{VITE_API_URL}/{stage}/{path}`. Resolves with `data` on "00"; throws ApiError otherwise. */
export async function call<T>(path: string, opts: CallOptions = {}): Promise<T> {
  const method = opts.method ?? (opts.body === undefined ? "GET" : "POST");
  const qs = Object.entries(opts.query ?? {})
    .filter((e): e is [string, string] => e[1] !== undefined && e[1] !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");
  const url = `${API_URL}/${API_STAGE}/${path.replace(/^\/+/, "")}${qs ? `?${qs}` : ""}`;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  const init: RequestInit = {
    method,
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    cache: "no-store",
    credentials: "omit", // the session is the Bearer header, never a cookie
  };

  let tries = method === "GET" ? (opts.retries ?? 1) : 0;
  for (;;) {
    let res: Response;
    try {
      res = await fetchWithTimeout(url, init, opts.timeoutMs ?? 15000);
    } catch (e) {
      if (tries > 0 && isApiError(e) && e.code === "NETWORK") {
        tries -= 1;
        await sleep(1200);
        continue;
      }
      throw e;
    }
    return read<T>(res);
  }
}

async function read<T>(res: Response): Promise<T> {
  let body: ApiEnvelope<T> | undefined;
  try {
    body = (await res.json()) as ApiEnvelope<T>;
  } catch {
    body = undefined;
  }
  if (res.status === 401) throw new ApiError("HTTP_401", "Please sign in again.");
  if (!res.ok) {
    // e.g. 404 "Invalid stage." from StageEnforcementFilter, a proxy's 502 while the API restarts.
    throw new ApiError(`HTTP_${res.status}`, res.status >= 500 ? "The shop is having a moment. Please try again shortly." : "Something went wrong. Please try again.");
  }
  if (!body || typeof body.responseCode !== "string") throw new ApiError("BAD_RESPONSE", "Something went wrong. Please try again.");
  if (body.responseCode !== "00") {
    throw new ApiError(body.responseCode, body.responseMessage?.trim() || "Something went wrong. Please try again.");
  }
  return body.data as T;
}
