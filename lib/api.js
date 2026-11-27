// Shared, stateless Hytale name-check logic.
// Used by Vercel functions in api/ and by the Vite dev middleware.

const NAME_PATTERN = /^[A-Za-z0-9_]{3,16}$/;
const MAX_NAMES = 25;
const AVAILABILITY_URL = "https://accounts.hytale.com/api/account/username-reservations/availability";
const PUBLIC_CHECK_URL = "https://hytaletracker.org/api/names/check";
const REQUEST_TIMEOUT_MS = 6000;
const CONCURRENCY = 5;

export function normalizeName(value) {
  return String(value ?? "").trim().replace(/\s+/g, " ");
}

export function validateName(name) {
  if (!NAME_PATTERN.test(name)) {
    return { valid: false, message: "3–16 characters; A–Z, 0–9 and _ only" };
  }
  if (name.startsWith("_") || name.endsWith("_")) {
    return { valid: false, message: "_ cannot be the first or last character" };
  }
  return { valid: true };
}

export function scoreName(name) {
  const length = name.length;
  const lettersOnly = /^[A-Za-z]+$/.test(name);

  if (length <= 3) return { tier: "OG", points: 10 };
  if (length === 4) return { tier: "Semi OG", points: 7 };
  if (length <= 6 && lettersOnly) return { tier: "Rare", points: 4 };
  if (lettersOnly || /^[A-Za-z]+\d+$/.test(name)) return { tier: "Uncommon", points: 2 };
  return { tier: "Common", points: 0 };
}

function normalizeSessionCookie(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) return null;
  return trimmed.includes("=") ? trimmed : `ory_kratos_session=${trimmed}`;
}

export async function getSession(env) {
  const cookie = normalizeSessionCookie(env.HYTALE_SESSION_COOKIE);
  return cookie ? { cookie, source: "session" } : { cookie: null, source: "hytaletracker" };
}

export function getSource(env) {
  return normalizeSessionCookie(env.HYTALE_SESSION_COOKIE) ? "session" : "hytaletracker";
}

export function getMode() {
  return "live";
}

async function checkOfficialAvailability(name, session) {
  try {
    const response = await fetch(`${AVAILABILITY_URL}?username=${encodeURIComponent(name)}`, {
      headers: {
        cookie: session.cookie,
        accept: "application/json",
      },
      redirect: "manual",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    const contentType = response.headers.get("content-type") || "";
    const raw = await response.text();

    if (response.status === 429) return "rate_limited";
    if (
      response.status === 401 ||
      response.status === 403 ||
      (response.status >= 300 && response.status < 400)
    ) {
      return "unconfigured";
    }
    if (response.status === 400 || response.status === 404 || response.status === 409) {
      return "taken";
    }
    if (response.status !== 200 && response.status !== 204) return "error";

    // Hytale sometimes returns the SPA HTML for unauthenticated requests.
    if (!contentType.includes("json")) return "unconfigured";

    let data = null;
    try {
      data = JSON.parse(raw);
    } catch {
      return "error";
    }

    if (data && typeof data === "object") {
      const candidate =
        data.available ??
        data.isAvailable ??
        data.availableNow ??
        (data.reserved === undefined ? undefined : !data.reserved);

      if (typeof candidate === "boolean") return candidate ? "available" : "taken";
      if (typeof data.status === "string") {
        const status = data.status.toLowerCase();
        if (status === "available" || status === "taken" || status === "reserved") return status;
      }
    }

    return "available";
  } catch {
    return "error";
  }
}

async function checkPublicAvailability(name) {
  try {
    const response = await fetch(`${PUBLIC_CHECK_URL}?name=${encodeURIComponent(name)}`, {
      headers: {
        accept: "application/json",
        "user-agent": "hytale-namecheck/2.0",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status === 429) return "rate_limited";
    if (!response.ok) return "error";

    const data = await response.json().catch(() => null);
    if (!data || typeof data !== "object") return "error";

    if (typeof data.available === "boolean") {
      return data.available ? "available" : "taken";
    }
    if (typeof data.isAvailable === "boolean") {
      return data.isAvailable ? "available" : "taken";
    }
    if (typeof data.status === "string") {
      const status = data.status.toLowerCase();
      if (status === "available" || status === "taken" || status === "reserved") return status;
    }

    return "error";
  } catch {
    return "error";
  }
}

async function mapWithConcurrency(items, limit, mapper) {
  const output = new Array(items.length);
  let cursor = 0;

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (cursor < items.length) {
        const index = cursor;
        cursor += 1;
        output[index] = await mapper(items[index]);
      }
    }),
  );

  return output;
}

function resultFor(name, status, score, validation, checkedAt) {
  return {
    name,
    status,
    valid: validation.valid,
    message: validation.message,
    tier: score.tier,
    points: score.points,
    checkedAt,
  };
}

export async function handleCheckRequest({ method, path, body, env }) {
  const source = getSource(env);

  if (path === "/api/status" && method === "GET") {
    return {
      status: 200,
      body: {
        mode: getMode(),
        source,
        storage: "none",
        checkedAt: new Date().toISOString(),
      },
    };
  }

  if (path !== "/api/check" || method !== "POST") {
    return { status: 404, body: { error: "not_found" } };
  }

  let input = body;
  if (typeof input === "string") {
    try {
      input = JSON.parse(input);
    } catch {
      return { status: 400, body: { error: "invalid_json" } };
    }
  }

  const names = Array.isArray(input?.names)
    ? [...new Set(input.names.map(normalizeName).filter(Boolean))].slice(0, MAX_NAMES)
    : [];

  if (!names.length) {
    return { status: 400, body: { error: "names_required" } };
  }
  if (Array.isArray(input?.names) && input.names.length > MAX_NAMES) {
    return { status: 400, body: { error: "too_many_names", max: MAX_NAMES } };
  }

  const session = await getSession(env);
  const checkedAt = new Date().toISOString();
  const lookups = names.map((name) => ({ name, validation: validateName(name), score: scoreName(name) }));
  const validIndexes = lookups.map((entry, index) => (entry.validation.valid ? index : -1)).filter((index) => index >= 0);

  const statuses = await mapWithConcurrency(validIndexes, CONCURRENCY, (index) => {
    const name = lookups[index].name;
    return session.cookie
      ? checkOfficialAvailability(name, session)
      : checkPublicAvailability(name);
  });

  validIndexes.forEach((index, statusIndex) => {
    lookups[index].status = statuses[statusIndex];
  });

  const results = lookups.map((entry) =>
    resultFor(entry.name, entry.status ?? "invalid", entry.score, entry.validation, checkedAt),
  );

  return {
    status: 200,
    body: {
      mode: getMode(),
      source,
      results,
      checkedAt,
    },
  };
}
