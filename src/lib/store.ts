import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { Redis } from "@upstash/redis";

export interface Store {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
  /** Sets the key only if it is absent. Returns whether it was set. */
  claim(key: string, seconds: number): Promise<boolean>;
  release(key: string): Promise<void>;
  increment(key: string, seconds: number): Promise<number>;
  hashAll<T>(key: string): Promise<Record<string, T>>;
  hashSet(key: string, field: string, value: unknown): Promise<void>;
  hashDelete(key: string, field: string): Promise<void>;
}

class RedisStore implements Store {
  constructor(private redis: Redis) {}
  get<T>(key: string) { return this.redis.get<T>(key); }
  async set(key: string, value: unknown) { await this.redis.set(key, value); }
  async claim(key: string, seconds: number) {
    return (await this.redis.set(key, 1, { nx: true, ex: seconds })) === "OK";
  }
  async release(key: string) { await this.redis.del(key); }
  async increment(key: string, seconds: number) {
    const [, count] = await this.redis.multi().set(key, 0, { nx: true, ex: seconds }).incr(key).exec<[unknown, number]>();
    return count;
  }
  async hashAll<T>(key: string) { return (await this.redis.hgetall<Record<string, T>>(key)) ?? {}; }
  async hashSet(key: string, field: string, value: unknown) { await this.redis.hset(key, { [field]: value }); }
  async hashDelete(key: string, field: string) { await this.redis.hdel(key, field); }
}

type Entry = { value: unknown; expires?: number };

/** Single-process JSON file, for local development only. */
export class FileStore implements Store {
  private queue: Promise<unknown> = Promise.resolve();
  constructor(private file: string) {}

  private async load(): Promise<Record<string, Entry>> {
    let raw: string;
    try {
      raw = await readFile(this.file, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
      throw error;
    }
    const data = JSON.parse(raw) as Record<string, Entry>;
    for (const key in data) if (data[key].expires && data[key].expires! < Date.now()) delete data[key];
    return data;
  }

  private change<T>(edit: (data: Record<string, Entry>) => T): Promise<T> {
    const run = this.queue.then(async () => {
      const data = await this.load();
      const result = edit(data);
      await mkdir(path.dirname(this.file), { recursive: true });
      await writeFile(this.file + ".tmp", JSON.stringify(data));
      await rename(this.file + ".tmp", this.file);
      return result;
    });
    this.queue = run.catch(() => {});
    return run;
  }

  async get<T>(key: string) { return ((await this.load())[key]?.value as T) ?? null; }
  async set(key: string, value: unknown) { await this.change((d) => { d[key] = { value }; }); }
  claim(key: string, seconds: number) {
    return this.change((d) => {
      if (d[key]) return false;
      d[key] = { value: 1, expires: Date.now() + seconds * 1000 };
      return true;
    });
  }
  async release(key: string) { await this.change((d) => { delete d[key]; }); }
  increment(key: string, seconds: number) {
    return this.change((d) => {
      d[key] ??= { value: 0, expires: Date.now() + seconds * 1000 };
      return (d[key].value = (d[key].value as number) + 1);
    });
  }
  async hashAll<T>(key: string) { return (await this.get<Record<string, T>>(key)) ?? {}; }
  async hashSet(key: string, field: string, value: unknown) {
    await this.change((d) => {
      d[key] ??= { value: {} };
      (d[key].value as Record<string, unknown>)[field] = value;
    });
  }
  async hashDelete(key: string, field: string) {
    await this.change((d) => { if (d[key]) delete (d[key].value as Record<string, unknown>)[field]; });
  }
}

let store: Store | undefined;

export function getStore(): Store {
  if (store) return store;
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) store = new RedisStore(new Redis({ url, token }));
  else if (process.env.VERCEL) throw new Error("Redis is not configured. Set KV_REST_API_URL and KV_REST_API_TOKEN.");
  else store = new FileStore(path.join(process.cwd(), ".data", "store.json"));
  return store;
}
