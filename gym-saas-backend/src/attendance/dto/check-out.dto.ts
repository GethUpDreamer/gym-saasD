import { IsDateString, IsOptional } from 'class-validator';

export class CheckOutDto {
  /** Defaults to server time if omitted. */
  @IsOptional()
  @IsDateString()
  checkOutTime?: string;
}
