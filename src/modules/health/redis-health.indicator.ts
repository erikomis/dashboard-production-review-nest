import { Injectable } from '@nestjs/common';
import { HealthIndicator, HealthIndicatorResult, HealthCheckError } from '@nestjs/terminus';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject } from '@nestjs/common';
import type { Cache } from 'cache-manager';

@Injectable()
export class RedisHealthIndicator extends HealthIndicator {
  constructor(@Inject(CACHE_MANAGER) private readonly cache: Cache) {
    super();
  }

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    try {
      const testKey = '__health_check__';
      await this.cache.set(testKey, 'ok', 5000);
      const value = await this.cache.get(testKey);
      const isHealthy = value === 'ok';
      await this.cache.del(testKey);
      const result = this.getStatus(key, isHealthy);
      if (!isHealthy) throw new HealthCheckError('Redis check failed', result);
      return result;
    } catch (error) {
      const result = this.getStatus(key, false);
      throw new HealthCheckError('Redis check failed', result);
    }
  }
}
