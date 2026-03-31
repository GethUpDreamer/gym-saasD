import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class PerformanceProgressQueryDto {
  @IsString()
  @MaxLength(64)
  metric: string;

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;
}

