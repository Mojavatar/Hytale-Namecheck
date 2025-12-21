// server/storage.ts
import { CheckModel, InsertCheck, type Check as CheckType } from '@shared/schema';
import { Types } from 'mongoose';

export interface IStorage {
  createCheck(check: InsertCheck): Promise<CheckType>;
  getRecentChecks(limit?: number): Promise<CheckType[]>;
  getCheck(id: string): Promise<CheckType | null>;
}

// In-memory storage - use this since MongoDB isn't available
class InMemoryStorage implements IStorage {
  private checks: Map<string, CheckType> = new Map();
  
  async createCheck(check: InsertCheck): Promise<CheckType> {
    const id = new Types.ObjectId().toString();
    const now = new Date();
    
    const newCheck: CheckType = {
      _id: id,
      id: id, // Add id alias for compatibility
      query: check.query,
      results: check.results,
      createdAt: now,
      updatedAt: now,
    } as CheckType;
    
    this.checks.set(id, newCheck);
    console.log(`[Storage] Created check ${id} in memory`);
    
    // Keep only last 50 checks in memory
    if (this.checks.size > 50) {
      const oldestKey = Array.from(this.checks.keys())[0];
      this.checks.delete(oldestKey);
    }
    
    return newCheck;
  }

  async getRecentChecks(limit = 10): Promise<CheckType[]> {
    const allChecks = Array.from(this.checks.values());
    return allChecks
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }

  async getCheck(id: string): Promise<CheckType | null> {
    return this.checks.get(id) || null;
  }
}

// Use ONLY in-memory storage for now
export const storage = new InMemoryStorage();
console.log('[Storage] Using in-memory storage');