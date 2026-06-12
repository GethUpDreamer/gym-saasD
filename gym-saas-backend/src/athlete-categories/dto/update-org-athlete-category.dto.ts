import { PartialType } from '@nestjs/mapped-types';
import { CreateOrgAthleteCategoryDto } from './create-org-athlete-category.dto';

export class UpdateOrgAthleteCategoryDto extends PartialType(
  CreateOrgAthleteCategoryDto,
) {}
