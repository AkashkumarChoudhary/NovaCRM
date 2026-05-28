import { env } from '../config/env';

export interface TokenStore {
  add(jti: string, ttlSeconds: number): Promise<void>;
  revoke(jti: string): Promise<void>;
  isRevoked(jti: string): Promise<boolean>;
}

// In-memory implementation (default, no Redis required).
class MemoryTokenStore implements TokenStore {
  private active = new Map<string, number>(); // jti -> expiry epoch ms
  async add(jti: string, ttlSeconds: number) { this.active.set(jti, Date.now() + ttlSeconds * 1000); }
  async revoke(jti: string) { this.active.delete(jti); }
  async isRevoked(jti: string) {
    const exp = this.active.get(jti);
    if (!exp) return true;            // unknown or already revoked
    if (exp < Date.now()) { this.active.delete(jti); return true; }
    return false;
  }
}

// Redis implementation — used only if REDIS_URL is set and ioredis loads.
class RedisTokenStore implements TokenStore {
  private redis: any;
  constructor(url: string) {
    // require lazily so a missing optional dep never crashes memory-mode
    const Redis = require('ioredis');
    this.redis = new Redis(url);
  }
  private key(jti: string) { return `refresh:${jti}`; }
  async add(jti: string, ttlSeconds: number) { await this.redis.set(this.key(jti), '1', 'EX', ttlSeconds); }
  async revoke(jti: string) { await this.redis.del(this.key(jti)); }
  async isRevoked(jti: string) { return (await this.redis.exists(this.key(jti))) === 0; }
}

function build(): TokenStore {
  if (env.REDIS_URL) {
    try { return new RedisTokenStore(env.REDIS_URL); }
    catch { console.warn('[tokenStore] Redis unavailable, falling back to memory'); }
  }
  return new MemoryTokenStore();
}

export const tokenStore: TokenStore = build();
