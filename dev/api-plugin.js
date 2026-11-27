import { handleCheckRequest } from "../lib/api.js";
import { readBody, sendJson } from "../lib/http.js";

export function apiDevPlugin(env) {
  return {
    name: "hytale-api-dev",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || "/", "http://localhost");
        if (!url.pathname.startsWith("/api/")) return next();

        try {
          const body = req.method === "POST" ? await readBody(req) : undefined;
          const result = await handleCheckRequest({
            method: req.method,
            path: url.pathname,
            body,
            env,
          });
          sendJson(res, result.status, result.body);
        } catch {
          sendJson(res, 500, { error: "internal_error" });
        }
      });
    },
  };
}
