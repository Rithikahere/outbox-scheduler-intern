import IORedis from 'ioredis';

// Replace the string below with your actual Upstash Redis URL
export const redisConnection = new IORedis("rediss://default:gQAAAAAAAk_zAAIgcDFlODJkZjQ4NDAwY2Q0MzdhYTZhMjU1ZWU0MTM3ODRmZg@allowing-tuna-151539.upstash.io:6379", {
    maxRetriesPerRequest: null
});