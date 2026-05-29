export interface Presence {
  connect(userId: string, socketId: string): Promise<void>;
  /** returns true if this disconnect made the user fully offline */
  disconnect(userId: string, socketId: string): Promise<boolean>;
  isOnline(userId: string): Promise<boolean>;
  onlineUsers(): Promise<string[]>;
}

class MemoryPresence implements Presence {
  private map = new Map<string, Set<string>>();
  async connect(userId: string, socketId: string) {
    const set = this.map.get(userId) ?? new Set();
    set.add(socketId);
    this.map.set(userId, set);
  }
  async disconnect(userId: string, socketId: string) {
    const set = this.map.get(userId);
    if (!set) return false;
    set.delete(socketId);
    if (set.size === 0) { this.map.delete(userId); return true; }
    return false;
  }
  async isOnline(userId: string) { return this.map.has(userId); }
  async onlineUsers() { return [...this.map.keys()]; }
}

// A Redis-backed presence would use INCR/DECR on a per-user counter keyed by
// `presence:<userId>` and a SET of online users; swap here when REDIS_URL is set.
export const presence: Presence = new MemoryPresence();
