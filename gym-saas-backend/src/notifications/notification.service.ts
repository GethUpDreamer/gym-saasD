import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';
import { Athlete } from '../athletes/entities/athlete.entity';
import { Payment } from '../payments/entities/payment.entity';
import { Subscription } from '../subscriptions/entities/subscription.entity';
import { User } from '../users/entities/user.entity';
import { PaymentStatus } from '../payments/enums/payment-status.enum';

/**
 * Outbound email. Swap internals for a queue (BullMQ) or add SMS/WhatsApp channels later.
 */
@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private readonly mailer: MailerService,
    private readonly config: ConfigService,
  ) {}

  async sendWelcomeEmail(user: User): Promise<void> {
    if (!this.isEnabled()) {
      return;
    }
    const subject = 'Welcome to your gym dashboard';
    const html = this.welcomeHtml(user);
    await this.sendSafe(user.email, subject, html);
  }

  async sendSubscriptionCreated(
    athlete: Athlete,
    subscription: Subscription,
  ): Promise<void> {
    if (!this.isEnabled() || !athlete.email) {
      return;
    }
    const planName = subscription.plan?.name ?? 'your plan';
    const subject = 'Your membership subscription is active';
    const html = this.subscriptionCreatedHtml(
      athlete,
      planName,
      subscription.startDate,
      subscription.endDate,
    );
    await this.sendSafe(athlete.email, subject, html);
  }

  async sendSubscriptionExpiring(athlete: Athlete): Promise<void> {
    if (!this.isEnabled() || !athlete.email) {
      return;
    }
    const subject = 'Your membership is ending soon';
    const html = this.subscriptionExpiringHtml(athlete);
    await this.sendSafe(athlete.email, subject, html);
  }

  async sendPaymentConfirmation(
    athlete: Athlete,
    payment: Payment,
  ): Promise<void> {
    if (!this.isEnabled() || !athlete.email) {
      return;
    }
    if (payment.status !== PaymentStatus.PAID) {
      return;
    }
    const subject = 'Payment received — thank you';
    const html = this.paymentConfirmationHtml(athlete, payment);
    await this.sendSafe(athlete.email, subject, html);
  }

  private isEnabled(): boolean {
    return this.config.get<string>('MAIL_ENABLED', 'true') !== 'false';
  }

  private async sendSafe(
    to: string,
    subject: string,
    html: string,
  ): Promise<void> {
    try {
      await this.mailer.sendMail({ to, subject, html });
    } catch (err) {
      this.logger.error(
        `Failed to send email to ${to}: ${(err as Error).message}`,
        (err as Error).stack,
      );
    }
  }

  private welcomeHtml(user: User): string {
    const email = this.escapeHtml(user.email);
    const role = this.escapeHtml(user.role);
    return `
<!DOCTYPE html>
<html><body style="font-family:system-ui,sans-serif;line-height:1.5;color:#111">
  <h1>Welcome</h1>
  <p>Your staff account is ready.</p>
  <p><strong>Email:</strong> ${email}<br/>
  <strong>Role:</strong> ${role}</p>
  <p>You can sign in with the credentials provided by your administrator.</p>
</body></html>`;
  }

  private subscriptionCreatedHtml(
    athlete: Athlete,
    planName: string,
    startDate: string,
    endDate: string,
  ): string {
    const name = this.escapeHtml(
      `${athlete.firstName} ${athlete.lastName}`.trim(),
    );
    const plan = this.escapeHtml(planName);
    return `
<!DOCTYPE html>
<html><body style="font-family:system-ui,sans-serif;line-height:1.5;color:#111">
  <h1>Subscription active</h1>
  <p>Hi ${name},</p>
  <p>Your <strong>${plan}</strong> membership is now active.</p>
  <p><strong>Start:</strong> ${this.escapeHtml(startDate)}<br/>
  <strong>Valid through:</strong> ${this.escapeHtml(endDate)}</p>
  <p>See you at the gym.</p>
</body></html>`;
  }

  private subscriptionExpiringHtml(athlete: Athlete): string {
    const name = this.escapeHtml(
      `${athlete.firstName} ${athlete.lastName}`.trim(),
    );
    return `
<!DOCTYPE html>
<html><body style="font-family:system-ui,sans-serif;line-height:1.5;color:#111">
  <h1>Membership reminder</h1>
  <p>Hi ${name},</p>
  <p>Your current membership period is ending soon. Renew at the front desk or online to keep uninterrupted access.</p>
  <p>If you already renewed, you can ignore this message.</p>
</body></html>`;
  }

  private paymentConfirmationHtml(athlete: Athlete, payment: Payment): string {
    const name = this.escapeHtml(
      `${athlete.firstName} ${athlete.lastName}`.trim(),
    );
    const amount = this.formatMoney(payment.amountCents);
    const date = this.escapeHtml(payment.paymentDate);
    const method = this.escapeHtml(payment.method);
    return `
<!DOCTYPE html>
<html><body style="font-family:system-ui,sans-serif;line-height:1.5;color:#111">
  <h1>Payment received</h1>
  <p>Hi ${name},</p>
  <p>We received your payment of <strong>${amount}</strong> on <strong>${date}</strong> via <strong>${method}</strong>.</p>
  <p>Thank you for your payment.</p>
</body></html>`;
  }

  private formatMoney(amountCents: number): string {
    const n = (amountCents / 100).toFixed(2);
    return `$${n}`;
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
