import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import {
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../common/decorators/public.decorator';
import { RedisHealthIndicator } from './redis-health.indicator';

@ApiTags('health')
@SkipThrottle()  // Monitoramento externo não deve ser bloqueado
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
    private readonly redis: RedisHealthIndicator,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  @Public()
  @Get()
  @HealthCheck()
  @ApiOperation({ summary: 'Verificar saúde da aplicação (Postgres + Redis)' })
  check() {
    return this.health.check([
      () => this.db.pingCheck('postgres', { connection: this.dataSource }),
      () => this.redis.isHealthy('redis'),
    ]);
  }
}
