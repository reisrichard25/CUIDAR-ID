import { groupProfiles, temporary } from "./temporary";
import { profilesAPI } from "./profiles";
/** Cloudflare Worker entry point for the vinext-starter template. */
import handler from "vinext/server/app-router-entry";

import { groupSession, type GroupEnv } from "./group";

interface Env extends GroupEnv {
  ASSETS: Fetcher;
  TEMP: KVNamespace;
  DB?: D1Database;
  CUIDAR_ADMIN_EMAIL?: string;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/grupo/sessao") return groupSession(request, env);
    if (url.pathname === "/api/grupo/fichas" || url.pathname.startsWith("/api/grupo/fichas/")) return groupProfiles(request, env.TEMP, env);
    if (url.pathname === "/api/temporarias") return temporary(request, env.TEMP, env);
    if (url.pathname.startsWith("/api/")) return profilesAPI(request, env.DB, env.CUIDAR_ADMIN_EMAIL);

    const response = await handler.fetch(request, env, ctx);
    if (!url.pathname.startsWith("/temporaria/")) return response;
    const privateResponse = new Response(response.body, response);
    privateResponse.headers.set("Cache-Control", "private, no-store");
    privateResponse.headers.set("Referrer-Policy", "no-referrer");
    privateResponse.headers.set("X-Robots-Tag", "noindex, nofollow");
    return privateResponse;
  },
};

export default worker;
