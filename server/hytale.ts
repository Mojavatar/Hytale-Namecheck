// server/hytale.ts
import fetch from 'node-fetch';
import { CookieJar } from 'tough-cookie';
import fetchCookie from 'fetch-cookie';
import { Ratelimit } from "@upstash/ratelimit";
import Redis from "ioredis";
import { createIoRedisAdapter } from "./redis";

const cookieJar = new CookieJar();
const fetchWithCookies = fetchCookie(fetch as any, cookieJar);

const HYTALE_EMAIL = process.env.HYTALE_EMAIL;
const HYTALE_PASSWORD = process.env.HYTALE_PASSWORD;
const REDIS_URL = process.env.REDIS_URL;

// Redis cache setup (from Elysia version)
let redis: Redis | null = null;
let ratelimit: Ratelimit | null = null;
const CACHE_PREFIX = "hytale:username:";
const AVAILABLE_TTL = 60; // 1 minute for available names

if (REDIS_URL) {
  try {
    redis = new Redis(REDIS_URL);
    ratelimit = new Ratelimit({
      redis: createIoRedisAdapter(redis),
      limiter: Ratelimit.slidingWindow(30, "60 s"),
      prefix: "hytale:ratelimit",
    });
    console.log("[HytaleAPI] Redis connected for caching and rate limiting");
  } catch (e) {
    console.warn("[HytaleAPI] Failed to connect to Redis, caching disabled", e);
  }
}

async function getCachedAvailability(username: string): Promise<boolean | null> {
  if (!redis) return null;
  const cached = await redis.get(`${CACHE_PREFIX}${username.toLowerCase()}`);
  if (cached === null) return null;
  return cached === "1";
}

async function setCachedAvailability(username: string, available: boolean): Promise<void> {
  if (!redis) return;
  const key = `${CACHE_PREFIX}${username.toLowerCase()}`;
  if (available) {
    await redis.set(key, "1", "EX", AVAILABLE_TTL);
  } else {
    await redis.set(key, "0"); // Taken names cached forever
  }
}

export function hasCredentials(): boolean {
  return !!(HYTALE_EMAIL && HYTALE_PASSWORD);
}

let sessionExpiry: number | null = null;

async function login(): Promise<void> {
  if (!hasCredentials()) throw new Error("Missing credentials");
  
  console.log("[HytaleAPI] Initializing login flow...");
  
  const initResponse = await fetchWithCookies(
    "https://backend.accounts.hytale.com/self-service/login/browser",
    { redirect: "manual" }
  );

  const location = initResponse.headers.get("location");
  const flowMatch = location?.match(/flow=([a-f0-9-]+)/);
  if (!flowMatch) {
    throw new Error("Could not extract flow ID");
  }
  const flowId = flowMatch[1];

  const cookies = await cookieJar.getCookies("https://backend.accounts.hytale.com");
  const csrfCookie = cookies.find(c => c.key.startsWith("csrf_token"));
  if (!csrfCookie) {
    throw new Error("Could not find CSRF token cookie");
  }

  const params = new URLSearchParams({
    csrf_token: csrfCookie.value,
    identifier: HYTALE_EMAIL!,
    password: HYTALE_PASSWORD!,
    method: "password",
  });

  const loginResponse = await fetchWithCookies(
    `https://backend.accounts.hytale.com/self-service/login?flow=${flowId}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params,
      redirect: "manual",
    }
  );

  const redirectLocation = loginResponse.headers.get("location");
  if (loginResponse.status !== 303 || !redirectLocation?.includes("/settings")) {
    const body = await loginResponse.text();
    throw new Error(`Login failed: ${loginResponse.status} - ${body.slice(0, 200)}`);
  }

  await fetchWithCookies(redirectLocation, { redirect: "follow" });
  
  sessionExpiry = Date.now() + (60 * 60 * 1000);
  console.log("[HytaleAPI] Login successful!");
}

async function ensureLoggedIn(): Promise<void> {
  if (sessionExpiry && Date.now() < sessionExpiry) return;
  await login();
}

export type AvailabilityStatus = "available" | "taken" | "reserved" | "error" | "rate_limited";

// Better mock logic
function mockCheck(name: string): AvailabilityStatus {
  const cleanName = name.toLowerCase().trim();
  
  const reservedNames = [
    "admin", "mod", "hytale", "staff", "simon", "rezzus", "noxy",
    "minecraft", "mojang", "hypixel", "steve", "alex", "notch",
    "twitter", "discord", "facebook", "instagram", "youtube"
  ];
  
  if (reservedNames.includes(cleanName)) {
    return "reserved";
  }
  
  // More realistic: short names are usually taken
  const length = cleanName.length;
  if (length <= 3) return "taken";
  if (length <= 5) return Math.random() < 0.9 ? "taken" : "available";
  if (length <= 8) return Math.random() < 0.7 ? "taken" : "available";
  return Math.random() < 0.4 ? "taken" : "available";
}

/**
 * Main function with caching (like Elysia version)
 */
export async function checkUsername(username: string, ip: string = "unknown"): Promise<AvailabilityStatus> {
  // 1. Check cache first (if Redis is available)
  if (redis) {
    const cached = await getCachedAvailability(username);
    if (cached !== null) {
      console.log(`[HytaleAPI] Cache hit for "${username}": ${cached ? "available" : "taken"}`);
      return cached ? "available" : "taken";
    }
  }

  // 2. Rate limiting
  if (ratelimit) {
    const { success } = await ratelimit.limit(ip);
    if (!success) {
      console.warn(`[HytaleAPI] Rate limit exceeded for IP ${ip}`);
      return "rate_limited";
    }
  }

  // 3. Credential check
  if (!hasCredentials()) {
    console.log(`[HytaleAPI] Using mock check for "${username}"`);
    const mockResult = mockCheck(username);
    
    // Cache mock results too (optional)
    if (redis && mockResult === "available" || mockResult === "taken") {
      await setCachedAvailability(username, mockResult === "available");
    }
    
    return mockResult;
  }

  // 4. Real API check
  try {
    await ensureLoggedIn();
    
    console.log(`[HytaleAPI] Checking real API for "${username}"`);
    const response = await fetchWithCookies(
      `https://accounts.hytale.com/api/account/username-reservations/availability?username=${encodeURIComponent(username)}`
    );

    console.log(`[HytaleAPI] API response for "${username}": ${response.status}`);
    
    let result: AvailabilityStatus;
    if (response.status === 200) {
      result = "available";
    } else if (response.status === 400) {
      result = "taken";
    } else if (response.status === 429) {
      console.warn("[HytaleAPI] API Rate limited!");
      result = "rate_limited";
    } else {
      result = "error";
    }

    // Cache the result (only if success)
    if (redis && (result === "available" || result === "taken")) {
      await setCachedAvailability(username, result === "available");
    }

    return result;
  } catch (error) {
    console.error("[HytaleAPI] Error checking username:", error);
    return "error";
  }
}

// Optional: Add a status endpoint helper
export async function getSessionStatus() {
  const loggedIn = sessionExpiry && Date.now() < sessionExpiry;
  const hoursLeft = loggedIn ? (sessionExpiry! - Date.now()) / 1000 / 60 / 60 : null;
  
  return {
    loggedIn,
    expiresAt: sessionExpiry ? new Date(sessionExpiry).toISOString() : null,
    hoursLeft: hoursLeft ? Number(hoursLeft.toFixed(2)) : null,
    redisConnected: !!redis,
  };
}