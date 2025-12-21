// server/routes.ts
import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { NameResult, Check as CheckType } from "@shared/schema";
import { checkUsername, getCachedAvailability } from "./hytale";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  function calculateOgStatus(name: string): { 
    isOg: boolean; 
    reason?: string; 
    ogType: "OG" | "Semi OG" | "Uncommon" | "Common";
    points: number;
  } {
    const cleanName = name.trim();
    const length = cleanName.length;
    
    if (length <= 4) {
      return { 
        isOg: true, 
        reason: "Ultra Rare (2-4 chars)", 
        ogType: "OG",
        points: 10 
      };
    }
    
    if (length <= 6 && /^[a-zA-Z]+$/.test(cleanName)) {
      return { 
        isOg: false, 
        reason: "Semi Rare (5-6 chars)", 
        ogType: "Semi OG",
        points: 5 
      };
    }

    if (/^[a-zA-Z]+$/.test(cleanName)) {
      return { 
        isOg: false, 
        reason: "Clean Name", 
        ogType: "Uncommon",
        points: 2 
      };
    }

    return { 
      isOg: false, 
      reason: "Common Name", 
      ogType: "Common",
      points: 0 
    };
  }

  // Single Check Endpoint
  app.get("/api/check/:username", async (req, res) => {
    const { username } = req.params;
    const ip = req.ip || "unknown";

    try {
      // Check cache first (using the imported function)
      const cachedResult = await getCachedAvailability?.(username);
      const isCached = cachedResult !== null;
      
      // Get status (will use cache if available)
      const status = await checkUsername(username, ip);
      const { isOg, ogType, points } = calculateOgStatus(username);

      if (status === "rate_limited") {
        return res.status(429).json({ error: "rate_limited", retryAfter: 60 });
      }

      res.json({
        username,
        available: status === "available",
        status,
        ogType,
        points,
        cached: isCached
      });
    } catch (e) {
      console.error("Error in single check:", e);
      res.status(500).json({ error: "internal_error" });
    }
  });

  // Test endpoint to verify API is working
  app.get("/api/test", (req, res) => {
    res.json({ 
      message: "API is working",
      timestamp: new Date().toISOString(),
      endpoints: {
        singleCheck: "GET /api/check/:username",
        batchCheck: "POST /api/checks",
        getCheck: "GET /api/checks/:id",
        history: "GET /api/history",
        apiStatus: "GET /api/status"
      }
    });
  });

  // API status endpoint (using the new getSessionStatus from hytale.ts)
  app.get("/api/status", async (req, res) => {
    try {
      // Import dynamically to avoid circular dependencies
      const { getSessionStatus } = await import("./hytale");
      const status = await getSessionStatus?.();
      
      res.json({
        api: "Hytale Name Checker",
        version: "1.0.0",
        hytaleApi: status || { 
          loggedIn: false, 
          message: "Session status not available" 
        },
        storage: "in-memory", // or "mongodb" if connected
        caching: status?.redisConnected ? "enabled" : "disabled",
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.json({
        api: "Hytale Name Checker",
        version: "1.0.0",
        hytaleApi: { loggedIn: false, error: "Status check failed" },
        storage: "in-memory",
        caching: "disabled",
        timestamp: new Date().toISOString()
      });
    }
  });

  app.post(api.checks.create.path, async (req, res) => {
    try {
      const { names } = api.checks.create.input.parse(req.body);
      const ip = req.ip || "unknown";
      
      const results: NameResult[] = await Promise.all(names.map(async (name) => {
        const { isOg, reason, ogType, points } = calculateOgStatus(name);
        const status = await checkUsername(name, ip); 
        
        // Map rate_limited to error for batch to avoid crashing everything
        const finalStatus = status === "rate_limited" ? "error" : status;

        return {
          name,
          status: finalStatus,
          isOg,
          ogReason: reason,
          ogType,
          points,
          checkedAt: new Date().toISOString()
        };
      }));

      const check = await storage.createCheck({
        query: names.join(", "),
        results: results as any,
      });

      // MongoDB returns _id instead of id
      res.json({ id: check._id.toString(), results });
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      } else {
        console.error("Error in batch check:", err);
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.get(api.checks.history.path, async (req, res) => {
    const history = await storage.getRecentChecks();
    // Convert MongoDB documents to API response format
    const formattedHistory = history.map((check: CheckType) => ({
      id: check._id.toString(),
      query: check.query,
      results: check.results,
      createdAt: check.createdAt,
      updatedAt: check.updatedAt
    }));
    res.json(formattedHistory);
  });
  
  app.get("/api/checks/:id", async (req, res) => {
    const { id } = req.params;
    
    // First check if it's a shortened ID (like 6947)
    if (id.length < 24) {
      // Try to find a check where the ID starts with this prefix
      const allChecks = await storage.getRecentChecks(100); // Get more checks
      const foundCheck = allChecks.find((check: CheckType) => 
        check._id.toString().startsWith(id)
      );
      
      if (foundCheck) {
        // Check expiration
        const now = new Date();
        const created = new Date(foundCheck.createdAt);
        const diff = now.getTime() - created.getTime();
        const hours = diff / (1000 * 60 * 60);

        if (hours > 24) {
          return res.status(410).json({ 
            message: "This search result has expired (valid for 24h)" 
          });
        }

        const formattedCheck = {
          id: foundCheck._id.toString(),
          query: foundCheck.query,
          results: foundCheck.results,
          createdAt: foundCheck.createdAt,
          updatedAt: foundCheck.updatedAt
        };
        
        return res.json(formattedCheck);
      }
      
      return res.status(400).json({ 
        message: "Invalid ID format. ID must be 24 characters or a valid prefix." 
      });
    }
    
    // Validate full 24-character ID format
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({ 
        message: "Invalid ID format. Must be 24-character hex string." 
      });
    }

    const check = await storage.getCheck(id);
    if (!check) return res.status(404).json({ message: "Result not found or expired" });

    const now = new Date();
    const created = new Date(check.createdAt);
    const diff = now.getTime() - created.getTime();
    const hours = diff / (1000 * 60 * 60);

    if (hours > 24) {
      return res.status(410).json({ message: "This search result has expired (valid for 24h)" });
    }

    // Format the response to match expected API format
    const formattedCheck = {
      id: check._id.toString(),
      query: check.query,
      results: check.results,
      createdAt: check.createdAt,
      updatedAt: check.updatedAt
    };
    
    res.json(formattedCheck);
  });

  return httpServer;
}