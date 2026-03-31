import { IsDateString, IsOptional, IsUUID } from 'class-validator';

export class AssignBadgeDto {
  @IsUUID('4')
  athleteId: string;

  @IsUUID('4')
  badgeId: string;

  @IsOptional()
  @IsDateString()
  assignedAt?: string;
}

