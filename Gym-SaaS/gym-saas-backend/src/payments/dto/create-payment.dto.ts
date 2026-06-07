import {
  IsDateString,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export class CreatePaymentDto {
  @IsUUID('4')
  athleteId: string;

  @IsInt()
  @Min(1)
  months: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  paidAmount: number;

  @IsOptional()
  @IsDateString()
  paymentDate?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  /** When set, overrides end of coverage (next payment / period end). Must be on or after startDate. */
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;

  @IsOptional()
  @IsObject()
  overridePrices?: Record<string, number>;
}
