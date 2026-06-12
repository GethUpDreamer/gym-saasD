export type AthleteDuePaymentStatusDto = 'EXPIRED' | 'EXPIRING_SOON';

export class AthleteDuePaymentDto {
  athleteId!: string;
  name!: string;
  phone!: string;
  /** Next period end / next payment date (UTC YYYY-MM-DD), from latest payment when set. */
  subscriptionEndDate!: string;
  /** EXPIRED: date before today; EXPIRING_SOON: within next 5 UTC days inclusive. */
  status!: AthleteDuePaymentStatusDto;
}
