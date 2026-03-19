import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CacheModule } from '@nestjs/cache-manager';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { APP_GUARD } from '@nestjs/core';

import databaseConfig from './config/database.config';
import jwtConfig from './config/jwt.config';
import kafkaConfig from './config/kafka.config';
import mailConfig from './config/mail.config';
import cacheConfig from './config/cache.config';

import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';
import { CategoryModule } from './modules/category/category.module';
import { SubCategoryModule } from './modules/sub-category/sub-category.module';
import { ProductModule } from './modules/product/product.module';
import { ReviewModule } from './modules/review/review.module';
import { KafkaModule } from './modules/kafka/kafka.module';
import { MailModule } from './modules/mail/mail.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, jwtConfig, kafkaConfig, mailConfig, cacheConfig],
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.NODE_ENV !== 'production' ? 'debug' : 'info',
        transport:
          process.env.NODE_ENV !== 'production'
            ? {
                target: 'pino-pretty',
                options: { colorize: true, singleLine: true },
              }
            : undefined,
        customProps: (req) => ({
          requestId: req.headers['x-request-id'],
        }),
        redact: ['req.headers.cookie', 'req.headers.authorization'],
      },
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => config.get('database') as object,
    }),
    CacheModule.registerAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: async (config: ConfigService) => {
        const { default: KeyvRedis } = await import('@keyv/redis');
        return {
          stores: [new KeyvRedis(config.get<string>('cache.url')!)],
          ttl: config.get<number>('cache.ttl'),
        };
      },
    }),
    ThrottlerModule.forRoot([
      { name: 'global', ttl: 60_000, limit: 100 }, // 100 req/min — padrão
      { name: 'auth', ttl: 60_000, limit: 5 }, // 5 req/min — sign-in, sign-up
      { name: 'recovery', ttl: 600_000, limit: 3 }, // 3 req/10min — recovery code
      { name: 'refresh', ttl: 60_000, limit: 10 }, // 10 req/min — token rotation
    ]),
    AuthModule,
    UserModule,
    CategoryModule,
    SubCategoryModule,
    ProductModule,
    ReviewModule,
    KafkaModule,
    MailModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(RequestIdMiddleware)
      .forRoutes({ path: '*path', method: RequestMethod.ALL });
  }
}
