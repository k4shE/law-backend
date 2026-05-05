import 'reflect-metadata';
import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { join } from 'path';
import { mkdirSync } from 'fs';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Static file serving for uploaded attachments. Files written via multer
  // land in /uploads on disk; this exposes them at /uploads/<filename>.
  const uploadsDir = join(process.cwd(), 'uploads');
  mkdirSync(uploadsDir, { recursive: true });
  app.useStaticAssets(uploadsDir, { prefix: '/uploads/' });

  // Global prefix
  app.setGlobalPrefix('api');

  // CORS — allow Next.js frontend. In dev, accept any localhost / private-LAN
  // origin so the same backend can serve a phone or laptop on the same Wi-Fi.
  // In production set ALLOWED_ORIGINS to a comma-separated list of exact URLs.
  const explicit = (process.env.ALLOWED_ORIGINS ?? process.env.FRONTEND_URL ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  // RFC1918 / loopback host check.
  const isPrivateHost = (host: string) =>
    host === 'localhost' ||
    /^127\./.test(host) ||
    host === '::1' ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host);
  app.enableCors({
    credentials: true,
    origin(origin, cb) {
      // No origin (curl, server-to-server, swagger UI) — allow.
      if (!origin) return cb(null, true);
      if (explicit.includes(origin)) return cb(null, true);
      try {
        const u = new URL(origin);
        if (isPrivateHost(u.hostname)) return cb(null, true);
      } catch {
        /* fall through */
      }
      cb(new Error(`CORS: origin not allowed (${origin})`));
    },
  });

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
    }),
  );

  // Swagger
  const config = new DocumentBuilder()
    .setTitle('Хяналт шалгалтын мэдээллийн сан API')
    .setDescription(
      'Хууль зүй, дотоод хэргийн салбарын дотоод хяналт шалгалтын бүртгэлийн систем\n\n' +
      '**Нэвтрэх:** `POST /api/auth/login` дуудаж `access_token`-ийг авна. ' +
      'Authorize товч дарж зөвхөн токенийг (Bearer угтваргүй) оруулна уу.'
    )
    .setVersion('1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'POST /api/auth/login-аас авсан access_token-ийг энд оруулна уу (Bearer угтваргүй)' },
      'access-token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(process.env.PORT) || 8000;
  // Bind to all interfaces so other devices on the LAN can hit the dev server.
  await app.listen(port, '0.0.0.0');
  console.log(`\n🚀 Server running on http://localhost:${port}/api`);
  console.log(`   (LAN access: http://<your-ip>:${port}/api)`);
  console.log(`📖 Swagger docs: http://localhost:${port}/api/docs\n`);
}

bootstrap();
