import './instrument.js'; // first, so Sentry sees the whole app
import { ConsoleLogger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { setupApp } from './setup.js';

async function bootstrap() {
  const production = process.env.NODE_ENV === 'production';
  const app = await NestFactory.create(AppModule, {
    logger: new ConsoleLogger({ json: production, redact: ['password', 'authorization', 'code'] }),
  });
  const config = setupApp(app);

  if (!production) {
    const doc = new DocumentBuilder().setTitle('KaamSet API').setVersion('1.0').addBearerAuth().build();
    SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, doc));
  }

  await app.listen(config.get('PORT', { infer: true }));
}

await bootstrap();
