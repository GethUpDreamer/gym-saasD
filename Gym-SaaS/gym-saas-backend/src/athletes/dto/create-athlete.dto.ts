import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { AthleteLevel } from '../enums/athlete-level.enum';
import { AthleteStatus } from '../enums/athlete-status.enum';
import { Gender } from '../enums/gender.enum';

export class CreateAthleteDto {
  @IsString()
  @MaxLength(120)
  firstName: string;

  @IsString()
  @MaxLength(120)
  lastName: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(320)
  email?: string;

  @IsString()
  @MaxLength(32)
  phone: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  profileImage?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  emergencyContactName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  emergencyContactPhone?: string;

  @IsDateString()
  dateOfBirth: string;

  @IsEnum(Gender)
  gender: Gender;

  @IsEnum(AthleteStatus)
  @IsOptional()
  status?: AthleteStatus;

  @IsDateString()
  joinDate: string;

  @IsEnum(AthleteLevel)
  level: AthleteLevel;

  @IsString()
  @MaxLength(64)
  category: string;

  @IsOptional()
  @IsString()
  @MaxLength(8000)
  medicalNotes?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  heightCm?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  weightKg?: number;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  goal?: string;

  @IsOptional()
  @IsString()
  @MaxLength(8000)
  notes?: string;

  @IsOptional()
  @IsString()
  @MaxLength(8000)
  injuries?: string;

  @IsOptional()
  @IsString()
  @MaxLength(8000)
  medicalConditions?: string;
}
