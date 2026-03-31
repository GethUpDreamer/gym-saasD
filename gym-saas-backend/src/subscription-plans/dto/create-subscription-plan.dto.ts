import {
  IsInt,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateSubscriptionPlanDto {
  @IsString()
  @MaxLength(128)
  name: string;

  @IsInt()
  @Min(1)
  durationInDays: number;

  /** Price in minor units (e.g. cents). */
  @IsInt()
  @Min(0)
  priceCents: number;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;
}
