import { NestFactory, Reflector } from '@nestjs/core';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  // 1. Pino structured logger
  app.useLogger(app.get(Logger));

  // 2. Global prefix
  app.setGlobalPrefix('api/v1');

  // 3. Helmet — HTTP security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // 4. Gzip compression
  app.use(compression());

  // 5. cookie-parser — before guards read cookies
  app.use(cookieParser());

  // 6. CORS — credentials required for HttpOnly cookies
  const allowedOrigins = (
    process.env.FRONTEND_URLS ?? 'http://localhost:5173,http://localhost:5174'
  )
    .split(',')
    .map((o) => o.trim());

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked: ${origin}`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  // 7. Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // 8. Global serializer — respects @Exclude() on entities
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  // 9. Global exception filter
  app.useGlobalFilters(new HttpExceptionFilter());

  // 10. Swagger — only in non-production
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Dashboard API')
      .setDescription(
        'API para gerenciamento de produtos, categorias e avaliações',
      )
      .setVersion('1.0')
      .addCookieAuth('access_token')
      .addTag('auth', 'Autenticação e gerenciamento de sessão')
      .addTag('user', 'Perfil do usuário autenticado')
      .addTag('health', 'Health check da aplicação')
      .addTag('category', 'Categorias de produtos')
      .addTag('sub-category', 'Sub-categorias de produtos')
      .addTag('production', 'Produtos')
      .addTag('review', 'Avaliações de produtos (inclui SSE)')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
      },
    });
  }

  await app.listen(process.env.PORT ?? 3000);
}

bootstrap();
