import { registerAs } from '@nestjs/config';

export default registerAs('cache', () => ({
  url: process.env.REDIS_URL ?? 'redis://localhost:6379',
  ttl: parseInt(process.env.CACHE_TTL ?? '300000', 10), // 5 minutes in ms
}));
