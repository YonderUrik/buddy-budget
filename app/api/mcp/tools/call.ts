import "server-only";
import { NextRequest } from "next/server";
import type { AuthUser } from "@/lib/db/schema/auth";
import { isCountryPathAvailable, resolveProfile } from "@/lib/localization/config";
import { runAsMcpUser } from "@/lib/mcp/acting-user";
import type { RouteCall, ToolResult } from "./define";

/** Fields the interface needs and an application does not. */
const OMITTED_FIELDS = new Set(["userId", "logoPath"]);

function withoutOmitted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutOmitted);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !OMITTED_FIELDS.has(key)).map(([key, inner]) => [key, withoutOmitted(inner)]));
}

/** What to say when a route refuses without a message of its own. */
function fallbackMessage(status: number): string {
  if (status === 404) return "Not found, or it does not belong to the user.";
  if (status === 409) return "Refused: it conflicts with the current state.";
  if (status === 429) return "Too many requests: try again later.";
  return status >= 500 ? "BuddyBudget could not complete this operation." : "Request refused.";
}

/**
 * Runs one of the app's own route handlers as `user`, in process: a tool gets exactly the validation, ownership checks
 * and side effects of the screens. `proxy.ts` does not run here, so its country rule is applied first (the account
 * gates are in the MCP route).
 */
export async function callRoute(user: AuthUser, { handler, method, path, params = {}, query = {}, body }: RouteCall): Promise<ToolResult> {
  if (!isCountryPathAvailable(resolveProfile(user).productCountry, path)) return { ok: false, status: 403, error: "This feature is not available in the user's country." };
  const origin = new URL(process.env.APP_URL!).origin;
  const url = new URL(path, origin);
  for (const [key, value] of Object.entries(query)) if (value !== undefined) url.searchParams.set(key, String(value));
  const request = new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json", Origin: origin },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const response = await runAsMcpUser(user, () => handler(request, { params: Promise.resolve(params) }));
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Not JSON: only the status counts.
  }
  if (response.ok) return { ok: true, data: data === null ? { done: true } : withoutOmitted(data) };
  const { error, code, status: state } = (data ?? {}) as { error?: unknown; code?: unknown; status?: unknown };
  const message = typeof error === "string" ? error : fallbackMessage(response.status);
  const detail = [code, state].find((value) => typeof value === "string");
  return { ok: false, status: response.status, error: detail ? `${message} (${detail})` : message };
}
