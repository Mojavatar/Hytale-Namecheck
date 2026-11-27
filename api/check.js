import { handleCheckRequest } from "../lib/api.js";
import { readBody, sendJson } from "../lib/http.js";

export default async function handler(req, res) {
  try {
    const url = new URL(req.url || "/", "http://localhost");
    const body = req.method === "POST" ? await readBody(req) : undefined;
    const result = await handleCheckRequest({
      method: req.method,
      path: url.pathname,
      body,
      env: process.env,
    });
    sendJson(res, result.status, result.body);
  } catch {
    sendJson(res, 500, { error: "internal_error" });
  }
}
