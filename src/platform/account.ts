import type { Progress } from "../game/types";
import { CLOUD } from "./config";
import { loadJson, removeKey, saveJson } from "./storage";

/**
 * Optional cloud save through Supabase's REST endpoints (Auth + PostgREST), with no SDK.
 * Setup and the `progress` table are described in docs/cloud-save.md.
 */

export interface Session {
  accessToken: string;
  refreshToken: string;
  /** Epoch ms when the access token expires. */
  expiresAt: number;
  userId: string;
  email: string;
}

const SESSION_KEY = "polymath.session";

export class AccountError extends Error {}

/** Works with both the newer "publishable" keys and legacy "anon" keys: the key goes in `apikey`, a user token (if any) in Authorization. */
function headers(token?: string): Record<string, string> {
  const h: Record<string, string> = { apikey: CLOUD.anonKey, "Content-Type": "application/json" };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as Record<string, unknown>;
    const msg = body.msg ?? body.error_description ?? body.message ?? body.error;
    if (typeof msg === "string" && msg) return msg;
  } catch {
    /* not JSON */
  }
  return `Request failed (${res.status})`;
}

/** Message of the error thrown when the server can't be reached at all. */
export const OFFLINE = "Can't reach the server. Check your connection and try again.";

async function request(path: string, init: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${CLOUD.url}${path}`, init);
  } catch {
    throw new AccountError(OFFLINE);
  }
  if (!res.ok) throw new AccountError(await readError(res));
  return res;
}

function toSession(body: Record<string, unknown>): Session | null {
  const user = body.user as { id?: string; email?: string } | undefined;
  if (typeof body.access_token !== "string" || typeof body.refresh_token !== "string" || !user?.id) return null;
  const expiresIn = typeof body.expires_in === "number" ? body.expires_in : 3600;
  return {
    accessToken: body.access_token,
    refreshToken: body.refresh_token,
    expiresAt: Date.now() + expiresIn * 1000,
    userId: user.id,
    email: user.email ?? "",
  };
}

/** Creates an account. Returns a session, or null when the project requires email confirmation first. */
export async function signUp(email: string, password: string): Promise<Session | null> {
  const res = await request("/auth/v1/signup", { method: "POST", headers: headers(), body: JSON.stringify({ email, password }) });
  const session = toSession((await res.json()) as Record<string, unknown>);
  if (session) await saveJson(SESSION_KEY, session);
  return session;
}

export async function signIn(email: string, password: string): Promise<Session> {
  const res = await request("/auth/v1/token?grant_type=password", { method: "POST", headers: headers(), body: JSON.stringify({ email, password }) });
  const session = toSession((await res.json()) as Record<string, unknown>);
  if (!session) throw new AccountError("Sign-in failed. Please try again.");
  await saveJson(SESSION_KEY, session);
  return session;
}

export async function signOut(session: Session | null): Promise<void> {
  await removeKey(SESSION_KEY);
  if (!session) return;
  try {
    await fetch(`${CLOUD.url}/auth/v1/logout`, { method: "POST", headers: headers(session.accessToken) });
  } catch {
    /* the local session is gone either way */
  }
}

/** The stored session, refreshed if it expires within a minute. Null if signed out or the refresh token was revoked. */
export async function currentSession(): Promise<Session | null> {
  const stored = await loadJson<Session>(SESSION_KEY);
  if (!stored?.refreshToken) return null;
  if (stored.expiresAt - Date.now() > 60_000) return stored;
  try {
    const res = await request("/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ refresh_token: stored.refreshToken }),
    });
    const fresh = toSession((await res.json()) as Record<string, unknown>);
    if (!fresh) return null;
    await saveJson(SESSION_KEY, fresh);
    return fresh;
  } catch (e) {
    // Offline: keep the session and try again later. Rejected token: sign out locally.
    if (e instanceof AccountError && /reach the server/.test(e.message)) return stored;
    await removeKey(SESSION_KEY);
    return null;
  }
}

export async function pullProgress(session: Session): Promise<unknown | null> {
  const res = await request(`/rest/v1/progress?select=data&user_id=eq.${encodeURIComponent(session.userId)}`, {
    method: "GET",
    headers: headers(session.accessToken),
  });
  const rows = (await res.json()) as { data: unknown }[];
  return rows[0]?.data ?? null;
}

export async function pushProgress(session: Session, progress: Progress): Promise<void> {
  await request("/rest/v1/progress?on_conflict=user_id", {
    method: "POST",
    headers: { ...headers(session.accessToken), Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ user_id: session.userId, data: progress, updated_at: new Date().toISOString() }),
  });
}

/**
 * Permanently deletes the signed-in account and its saved progress (the `delete_my_account`
 * database function in docs/cloud-save.md), then clears the local session.
 */
export async function deleteAccount(session: Session): Promise<void> {
  await request("/rest/v1/rpc/delete_my_account", { method: "POST", headers: headers(session.accessToken), body: "{}" });
  await removeKey(SESSION_KEY);
}

/** Calls a database function. Signed-in calls refresh the session first; `anonymous` calls send only the public key. */
export async function rpc<T>(name: string, args: Record<string, unknown> = {}, opts: { anonymous?: boolean } = {}): Promise<T> {
  let token: string | undefined;
  if (!opts.anonymous) {
    const s = await currentSession();
    if (!s) throw new AccountError("not_signed_in");
    token = s.accessToken;
  }
  const res = await request(`/rest/v1/rpc/${name}`, { method: "POST", headers: headers(token), body: JSON.stringify(args) });
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}
