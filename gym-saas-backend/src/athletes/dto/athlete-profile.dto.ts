import { PartialType } from '@nestjs/mapped-types';
import { CreateAthleteDto } from './create-athlete.dto';

/**
 * DTO for updating the full athlete profile (personal + fitness + medical).
 * Designed for the profile screen (PUT /athletes/:id).
 */
export class UpdateAthleteProfileDto extends PartialType(CreateAthleteDto) {}

