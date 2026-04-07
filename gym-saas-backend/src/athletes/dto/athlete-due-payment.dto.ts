export type AthleteDuePaymentStatusDto = 'EXPIRED' | 'EXPIRING_SOON';

export class AthleteDuePaymentDto {
  athleteId!: string;
  name!: string;
  phone!: string;
  subscriptionEndDate!: string;
  status!: AthleteDuePaymentStatusDto;
}
