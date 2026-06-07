import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';

/**
 * TypeORM (via Nest) expects a global `crypto.randomUUID()` on Node.
 * In some Node 18 + CommonJS environments, `globalThis.crypto` is not defined.
 */
const globalCrypto = (globalThis as any).crypto;
if (!globalCrypto?.randomUUID) {
  (globalThis as any).crypto = { randomUUID };
}

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.get<string>('DATABASE_URL'),
        autoLoadEntities: true,
        synchronize:
          config.get<string>('TYPEORM_SYNCHRONIZE', 'false') === 'true',
        logging: config.get<string>('TYPEORM_LOGGING', 'false') === 'true',
      }),
    }),
  ],
})
export class DatabaseModule {}
