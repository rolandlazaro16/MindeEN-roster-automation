import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { AppModule } from './app.module';
import { validateProductionEnv } from './config/config.validation';
import { MraConfigService } from './config/mra-config.service';

async function bootstrap() {
  validateProductionEnv();

  const app = await NestFactory.create(AppModule);
  const config = app.get(MraConfigService);

  app.useWebSocketAdapter(new IoAdapter(app));
  app.enableCors({
    origin: config.webOrigin,
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );
  app.setGlobalPrefix('api');
  await app.listen(config.port);
  console.log(`MRA API running on port ${config.port} (${config.nodeEnv})`);
}
bootstrap();
