import { IsDateString, IsOptional } from 'class-validator';

export class AttendanceHistoryQueryDto {
  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;
}
