const store = new Map();
let redisClient = null;
let redisConnectPromise = null;

async function getRedisClient() {
  if (!process.env.REDIS_URL) {
    return null;
  }

  if (redisClient?.isOpen) {
    return redisClient;
  }

  if (!redisConnectPromise) {
    const { createClient } = require('redis');
    redisClient = createClient({ url: process.env.REDIS_URL });
    redisClient.on('error', (error) => {
      console.warn('[cache] Redis unavailable, using in-memory cache:', error.message);
    });
    redisConnectPromise = redisClient.connect().catch(() => null);
  }

  await redisConnectPromise;
  return redisClient?.isOpen ? redisClient : null;
}

async function get(key) {
  const redis = await getRedisClient();

  if (redis) {
    const value = await redis.get(key);
    return value ? JSON.parse(value) : null;
  }

  const item = store.get(key);

  if (!item) {
    return null;
  }

  if (item.expiresAt <= Date.now()) {
    store.delete(key);
    return null;
  }

  return item.value;
}

async function set(key, value, ttlSeconds = 60) {
  const redis = await getRedisClient();

  if (redis) {
    await redis.set(key, JSON.stringify(value), { EX: ttlSeconds });
    return;
  }

  store.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

async function delByPrefix(prefix) {
  const redis = await getRedisClient();

  if (redis) {
    const keys = await redis.keys(`${prefix}*`);
    if (keys.length > 0) {
      await redis.del(keys);
    }
    return;
  }

  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}

module.exports = {
  get,
  set,
  delByPrefix,
};
