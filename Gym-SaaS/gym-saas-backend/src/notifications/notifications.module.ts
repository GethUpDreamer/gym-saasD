import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MailerModule } from '@nestjs-modules/mailer';
import { NotificationService } from './notification.service';

@Global()
@Module({
  imports: [
    MailerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const host = config.get<string>('MAIL_HOST', 'localhost');
        const port = Number(config.get<string>('MAIL_PORT') ?? '587');
        const user = config.get<string>('MAIL_USER', '');
        const pass = config.get<string>('MAIL_PASS', '');
        const from = config.get<string>('MAIL_FROM', 'noreply@localhost');
        const secureEnv = config.get<string>('MAIL_SECURE') === 'true';
        const secure = secureEnv || port === 465;

        return {
          transport: {
            host,
            port,
            secure,
            auth:
              user || pass
                ? {
                    user,
                    pass,
                  }
                : undefined,
          },
          defaults: {
            from,
          },
        };
      },
    }),
  ],
  providers: [NotificationService],
  exports: [MailerModule, NotificationService],
})
export class NotificationsModule {}
