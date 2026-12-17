// Vercel serverless entry for the NestJS app (the long-running bootstrap lives in src/main.ts).
// Mirrors main.ts (helmet, filter, CORS, validation) minus Swagger UI (not served in production).
import 'reflect-metadata';
import helmet from 'helmet';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/app.module.js';
import { AllExceptionsFilter } from '../dist/common/http-exception.filter.js';
import { validateEnv } from '../dist/config/env.js';

let cached;
async function getApp() {
  if (!cached) {
    cached = (async () => {
      validateEnv();
      const app = await NestFactory.create(AppModule);
      app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } }));
      app.useGlobalFilters(new AllExceptionsFilter());
      app.enableCors({ origin: (process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(','), credentials: true });
      app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
      const server = app.getHttpAdapter().getInstance();
      server.set('trust proxy', 1); // per-client rate limiting behind Vercel's proxy
      await app.init();
      return server;
    })();
    cached.catch(() => { cached = undefined; });
  }
  return cached;
}

export default async function handler(req, res) {
  const server = await getApp();
  return server(req, res);
}
