type CacheEntry<T> = {
    data: T;
    timestamp: number;
};

class SimpleTTLCache {
    private store = new Map<string, CacheEntry<any>>();

    get<T>(key: string, ttlMs: number): T | null {
        const entry = this.store.get(key);
        if (!entry) return null;
        if (Date.now() - entry.timestamp >= ttlMs) {
            this.store.delete(key);
            return null;
        }
        return entry.data as T;
    }

    set<T>(key: string, data: T): void {
        this.store.set(key, { data, timestamp: Date.now() });
    }

    invalidate(prefix: string): void {
        for (const key of this.store.keys()) {
            if (key.startsWith(prefix)) {
                this.store.delete(key);
            }
        }
    }
}

const globalForCache = global as unknown as { __sharkServerCache?: SimpleTTLCache };
export const serverCache = globalForCache.__sharkServerCache || new SimpleTTLCache();
globalForCache.__sharkServerCache = serverCache;
