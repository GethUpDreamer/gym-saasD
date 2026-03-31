import { IsOptional, IsUUID } from 'class-validator';

export class ListSubscriptionsQueryDto {
  @IsOptional()
  @IsUUID('4')
  athleteId?: string;
}
