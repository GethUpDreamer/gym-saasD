import {
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
  IsNotEmpty,
  IsNumber,
} from 'class-validator';

export class CreatePerformanceRecordDto {
  @IsUUID('4')
  athleteId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  metric: string;

  /**
   * Accept either number or string.
   * Examples:
   * - numeric: 80, 12.5
   * - string: "PR", "N/A", "Technique-A"
   */
  @ValidateIf((o) => typeof o.value === 'number')
  @IsNumber()
  @ValidateIf((o) => typeof o.value === 'string')
  @IsString()
  @MaxLength(255)
  @IsNotEmpty()
  value: number | string;

  @IsOptional()
  @IsDateString()
  date?: string;

  @IsOptional()
  @IsString()
  @MaxLength(8000)
  notes?: string;
}

