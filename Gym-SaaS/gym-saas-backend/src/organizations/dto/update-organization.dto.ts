import { OmitType, PartialType } from '@nestjs/mapped-types';
import { IsOptional, IsUUID, ValidateIf } from 'class-validator';
import { CreateOrganizationDto } from './create-organization.dto';

export class UpdateOrganizationDto extends PartialType(
  OmitType(CreateOrganizationDto, ['categoryId'] as const),
) {
  @IsOptional()
  @ValidateIf((_, v) => v != null && v !== '')
  @IsUUID()
  categoryId?: string | null;
}
