import { NextResponse } from "next/server";
import type { ApiError } from "./types";

const SARVAM_BASE_URL = (
  process.env.SARVAM_API_BASE_URL?.trim() || "https://api.sarvam.ai"
).replace(/\/$/, "");

export type SarvamResult<T> =
  | { ok: true; data: T; status: number }
  | { ok: false; status: number; error: ApiError };

export function getSarvamApiKey(): string | null {
  const key = process.env.SARVAM_API_KEY?.trim();
  return key ? key : null;
}

export function sarvamHeaders(apiKey: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
    // Sarvam's V2 reference lists both auth headers; Bearer keeps the call OpenAI-compatible.
    "api-subscription-key": apiKey,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractError(data: unknown): ApiError {
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const record = data as Record<string, unknown>;
    const nested = record.error;

    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      const error = nested as Record<string, unknown>;
      return {
        error:
          typeof error.message === "string" ? error.message : "Sarvam request failed.",
        code: typeof error.code === "string" ? error.code : "upstream_error",
        ...(typeof error.request_id === "string" ? { requestId: error.request_id } : {}),
      };
    }

    if (typeof record.message === "string") {
      return {
        error: record.message,
        code: typeof record.code === "string" ? record.code : "upstream_error",
        ...(typeof record.request_id === "string" ? { requestId: record.request_id } : {}),
      };
    }
  }

  return { error: "Sarvam request failed.", code: "upstream_error" };
}

export async function sarvamJson<T>(
  path: string,
  body: unknown,
  options: { apiKey: string; timeoutMs?: number; retries?: number },
): Promise<SarvamResult<T>> {
  const { apiKey, timeoutMs = 30_000, retries = 0 } = options;
  let lastError: ApiError = { error: "Sarvam request failed.", code: "upstream_error" };

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(`${SARVAM_BASE_URL}${path}`, {
        method: "POST",
        headers: sarvamHeaders(apiKey),
        body: JSON.stringify(body),
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      });

      let data: unknown = null;
      try {
        data = await response.json();
      } catch {
        // Non-JSON upstream body; fall through to the status check.
      }

      if (response.ok) {
        return { ok: true, data: data as T, status: response.status };
      }

      lastError = extractError(data);

      if (
        (response.status === 429 || response.status === 502 || response.status === 503) &&
        attempt < retries
      ) {
        await sleep(350 * (attempt + 1));
        continue;
      }

      return { ok: false, status: response.status, error: lastError };
    } catch (caught) {
      lastError = {
        error: caught instanceof Error ? caught.message : "Sarvam request failed.",
        code: "upstream_unreachable",
      };

      if (attempt < retries) {
        await sleep(350 * (attempt + 1));
        continue;
      }

      return { ok: false, status: 502, error: lastError };
    }
  }

  return { ok: false, status: 502, error: lastError };
}

export function jsonError(
  message: string,
  status: number,
  code: string,
  requestId?: string,
) {
  return NextResponse.json(
    { error: message, code, ...(requestId ? { requestId } : {}) },
    { status },
  );
}

export function clientStatusForUpstream(status: number): number {
  if (status === 429) return 429;
  if (status === 503) return 503;
  return 502;
}

export function upstreamMessage(status: number, service: string): string {
  if (status === 401 || status === 403) {
    return `The mirror's Sarvam key was rejected while calling ${service}. Check SARVAM_API_KEY in .env.local.`;
  }
  if (status === 402) {
    return "The Sarvam account behind this mirror is out of credits.";
  }
  if (status === 429) {
    return "The mirror is getting too many thoughts at once. Give it a moment and try again.";
  }
  if (status === 503) {
    return `${service} is briefly overloaded. Try again in a moment.`;
  }
  return `${service} couldn't respond just now. Try again in a moment.`;
}
