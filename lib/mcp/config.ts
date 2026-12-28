import { parseFlag } from "@/lib/instance/config";
import { isLocalMode } from "@/lib/selfhost/local-mode";
import { MCP_PATH } from "./paths";

type Env = Record<string, string | undefined>;

/** The only permission an application can ask for: reading the user's figures. */
export const MCP_READ_SCOPE = "finance:read";
/** Keeps the application connected after the first hour (refresh token). */
export const MCP_OFFLINE_SCOPE = "offline_access";
export const MCP_SCOPES = [MCP_READ_SCOPE, MCP_OFFLINE_SCOPE];
/** Page the authorization server sends signed-out users to: it hands over to the normal login page. */
export const OAUTH_LOGIN_PATH = "/oauth/login";
/** Page where the user allows or refuses an application. */
export const OAUTH_CONSENT_PATH = "/oauth/consent";

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Address of the MCP endpoint, or null when this instance does not offer it: it needs `MCP_ENABLED=true`, a normal
 * sign-in (not the personal local mode) and an HTTPS address (plain HTTP only on this computer, for development).
 */
export function mcpResourceUrl(env: Env = process.env): string | null {
  if (parseFlag(env.MCP_ENABLED) !== true || isLocalMode(env) || !env.APP_URL) return null;
  const url = new URL(MCP_PATH, env.APP_URL);
  if (url.protocol !== "https:" && !LOOPBACK_HOSTS.has(url.hostname)) return null;
  return url.toString();
}

export function isMcpEnabled(env: Env = process.env): boolean {
  return mcpResourceUrl(env) !== null;
}

/** Parameters of an authorization request that survive the trip through the login page. */
const AUTHORIZE_PARAMS = ["response_type", "client_id", "redirect_uri", "scope", "state", "code_challenge", "code_challenge_method", "resource"];

/**
 * Login address that, once signed in with any method, starts the same authorization request again. The signature and
 * `prompt` are left out on purpose: the request is validated from scratch, and `prompt=login` would loop.
 */
export function loginPathForAuthorization(search: URLSearchParams): string {
  const request = new URLSearchParams();
  for (const name of AUTHORIZE_PARAMS) for (const value of search.getAll(name)) request.append(name, value);
  return `/login?${new URLSearchParams({ redirect: `/api/auth/oauth2/authorize?${request}` })}`;
}
