// shared/routes.ts
import { z } from 'zod';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

// Input validation for the check endpoint
const checkInputSchema = z.object({
  names: z.array(z.string().min(1).max(20)).min(1).max(100), // Limit batch size
});

// Single check response schema
const singleCheckResponseSchema = z.object({
  username: z.string(),
  available: z.boolean(),
  status: z.enum(["available", "taken", "reserved", "error", "rate_limited"]),
  ogType: z.enum(["OG", "Semi OG", "Uncommon", "Common"]),
  points: z.number(),
  cached: z.boolean(),
});

// Common result schema for reuse
const nameResultSchema = z.object({
  name: z.string(),
  status: z.enum(["available", "taken", "reserved", "error", "rate_limited"]),
  isOg: z.boolean(),
  ogReason: z.string().optional(),
  ogType: z.enum(["OG", "Semi OG", "Uncommon", "Common"]),
  points: z.number(),
  checkedAt: z.string(),
});

// Common check schema for reuse
const checkSchema = z.object({
  _id: z.string(), // MongoDB uses _id as string
  id: z.string(), // Also provide id alias for compatibility
  query: z.string(),
  results: z.array(nameResultSchema),
  createdAt: z.string().or(z.date()),
  updatedAt: z.string().or(z.date()).optional(),
});

// API status schema
const apiStatusSchema = z.object({
  api: z.string(),
  version: z.string(),
  hytaleApi: z.object({
    loggedIn: z.boolean(),
    expiresAt: z.string().nullable(),
    hoursLeft: z.number().nullable(),
    redisConnected: z.boolean().optional(),
    message: z.string().optional(),
    error: z.string().optional(),
  }),
  storage: z.enum(["in-memory", "mongodb"]),
  caching: z.enum(["enabled", "disabled"]),
  timestamp: z.string(),
});

export const api = {
  // Single check endpoint (new)
  singleCheck: {
    method: 'GET' as const,
    path: '/api/check/:username',
    responses: {
      200: singleCheckResponseSchema,
      429: z.object({
        error: z.literal("rate_limited"),
        retryAfter: z.number(),
      }),
      500: errorSchemas.internal,
    },
  },
  
  checks: {
    create: {
      method: 'POST' as const,
      path: '/api/checks',
      input: checkInputSchema,
      responses: {
        200: z.object({
          id: z.string(), // Changed from number to string for MongoDB ObjectId
          results: z.array(nameResultSchema.omit({ ogReason: true })),
        }),
        400: errorSchemas.validation,
        429: z.object({
          error: z.literal("rate_limited"),
          retryAfter: z.number(),
        }),
        500: errorSchemas.internal,
      },
    },
    history: {
      method: 'GET' as const,
      path: '/api/history',
      responses: {
        200: z.array(checkSchema),
      },
    },
  },
  
  // New endpoints
  test: {
    method: 'GET' as const,
    path: '/api/test',
    responses: {
      200: z.object({
        message: z.string(),
        timestamp: z.string(),
        endpoints: z.object({
          singleCheck: z.string(),
          batchCheck: z.string(),
          getCheck: z.string(),
          history: z.string(),
          apiStatus: z.string(),
        }),
      }),
    },
  },
  
  status: {
    method: 'GET' as const,
    path: '/api/status',
    responses: {
      200: apiStatusSchema,
    },
  },
  
  getCheck: {
    method: 'GET' as const,
    path: '/api/checks/:id',
    responses: {
      200: checkSchema,
      400: errorSchemas.validation,
      404: z.object({ message: z.string() }),
      410: z.object({ message: z.string() }),
      500: errorSchemas.internal,
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type CheckInput = z.infer<typeof api.checks.create.input>;
export type CheckResponse = z.infer<typeof api.checks.create.responses[200]>;
export type NameResultSchema = z.infer<typeof nameResultSchema>;
export type CheckSchema = z.infer<typeof checkSchema>;
export type SingleCheckResponse = z.infer<typeof api.singleCheck.responses[200]>;
export type ApiStatusResponse = z.infer<typeof api.status.responses[200]>;
export type TestResponse = z.infer<typeof api.test.responses[200]>;