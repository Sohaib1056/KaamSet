/**
 * Calls the KaamSet API. Requests go to /api/v1 on this site, and Next forwards them
 * to the API server (next.config.ts), so the sign-in cookie stays first-party.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

type Options = { method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"; body?: unknown };

export async function api<T = void>(path: string, { method = "GET", body }: Options = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Could not reach KaamSet. Check your internet and try again.");
  }
  return read<T>(res);
}

async function read<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => null)) as { error?: { code: string; message: string; fields?: Record<string, string> } } | null;
  if (!res.ok) {
    const e = data?.error;
    throw new ApiError(res.status, e?.code ?? "ERROR", e?.message ?? "Something went wrong. Please try again.", e?.fields);
  }
  return data as T;
}

/** A file stored by POST /files: put its `key` on the profile, a service or the portfolio. */
export type Upload = { key: string; url: string; kind: "photo" | "video" };

/** Uploads one photo or video for the signed-in vendor. */
export async function uploadFile(file: File): Promise<Upload> {
  return sendForm<Upload>("/files", [["file", file]]);
}

/** Sends a multipart form (files and text fields) to the API. */
export async function sendForm<T>(path: string, fields: [string, File | string][]): Promise<T> {
  const form = new FormData();
  for (const [name, value] of fields) form.append(name, value);
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, { method: "POST", credentials: "same-origin", body: form });
  } catch {
    throw new ApiError(0, "NETWORK", "Could not reach KaamSet. Check your internet and try again.");
  }
  return read<T>(res);
}

/** The signed-in account, as the API returns it. */
/** `photo`: a vendor's profile photo, sent by /auth/me only. */
export type ApiUser = { id: string; email: string; phone: string | null; name: string; role: "customer" | "vendor" | "admin"; photo?: string | null };
