import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import appConfig from './app.config';
import { MraConfigService } from './mra-config.service';

@Global()
@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, load: [appConfig] })],
  providers: [MraConfigService],
  exports: [MraConfigService],
})
export class MraConfigModule {}
