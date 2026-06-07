import { IsDateString } from 'class-validator';

export class UpdatePaymentNextDateDto {
  @IsDateString()
  endDate!: string;
}
