import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateAthleteDto } from './dto/create-athlete.dto';
import { UpdateAthleteDto } from './dto/update-athlete.dto';
import { Athlete } from './entities/athlete.entity';
import { AthleteStatus } from './enums/athlete-status.enum';

@Injectable()
export class AthletesService {
  constructor(
    @InjectRepository(Athlete)
    private readonly athletes: Repository<Athlete>,
  ) {}

  async create(organizationId: string, dto: CreateAthleteDto): Promise<Athlete> {
    const athlete = this.athletes.create({
      organizationId,
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      email: dto.email?.trim().toLowerCase() ?? null,
      phone: dto.phone.trim(),
      profileImage: dto.profileImage?.trim() ?? null,
      address: dto.address?.trim() ?? null,
      emergencyContactName: dto.emergencyContactName?.trim() ?? null,
      emergencyContactPhone: dto.emergencyContactPhone?.trim() ?? null,
      dateOfBirth: dto.dateOfBirth,
      gender: dto.gender,
      status: dto.status ?? AthleteStatus.ACTIVE,
      joinDate: dto.joinDate,
      level: dto.level,
      category: dto.category.trim(),
      medicalNotes: dto.medicalNotes?.trim() ?? null,
      heightCm:
        dto.heightCm === undefined || dto.heightCm === null
          ? null
          : String(dto.heightCm),
      weightKg:
        dto.weightKg === undefined || dto.weightKg === null
          ? null
          : String(dto.weightKg),
      goal: dto.goal?.trim() ?? null,
      notes: dto.notes?.trim() ?? null,
      injuries: dto.injuries?.trim() ?? null,
      medicalConditions: dto.medicalConditions?.trim() ?? null,
    });
    return this.athletes.save(athlete);
  }

  async findAll(organizationId: string): Promise<Athlete[]> {
    return this.athletes.find({
      where: { organizationId },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(organizationId: string, id: string): Promise<Athlete> {
    const athlete = await this.athletes.findOne({
      where: { id, organizationId },
    });
    if (!athlete) {
      throw new NotFoundException(`Athlete ${id} not found`);
    }
    return athlete;
  }

  async update(
    organizationId: string,
    id: string,
    dto: UpdateAthleteDto,
  ): Promise<Athlete> {
    const athlete = await this.findOne(organizationId, id);
    if (dto.firstName !== undefined) {
      athlete.firstName = dto.firstName.trim();
    }
    if (dto.lastName !== undefined) {
      athlete.lastName = dto.lastName.trim();
    }
    if (dto.email !== undefined) {
      athlete.email =
        dto.email === null || dto.email === ''
          ? null
          : dto.email.trim().toLowerCase();
    }
    if (dto.phone !== undefined) {
      athlete.phone = dto.phone.trim();
    }
    if (dto.profileImage !== undefined) {
      athlete.profileImage =
        dto.profileImage === null || dto.profileImage === ''
          ? null
          : dto.profileImage.trim();
    }
    if (dto.address !== undefined) {
      athlete.address =
        dto.address === null || dto.address === ''
          ? null
          : dto.address.trim();
    }
    if (dto.emergencyContactName !== undefined) {
      athlete.emergencyContactName =
        dto.emergencyContactName === null || dto.emergencyContactName === ''
          ? null
          : dto.emergencyContactName.trim();
    }
    if (dto.emergencyContactPhone !== undefined) {
      athlete.emergencyContactPhone =
        dto.emergencyContactPhone === null || dto.emergencyContactPhone === ''
          ? null
          : dto.emergencyContactPhone.trim();
    }
    if (dto.dateOfBirth !== undefined) {
      athlete.dateOfBirth = dto.dateOfBirth;
    }
    if (dto.gender !== undefined) {
      athlete.gender = dto.gender;
    }
    if (dto.status !== undefined) {
      athlete.status = dto.status;
    }
    if (dto.joinDate !== undefined) {
      athlete.joinDate = dto.joinDate;
    }
    if (dto.level !== undefined) {
      athlete.level = dto.level;
    }
    if (dto.category !== undefined) {
      athlete.category = dto.category.trim();
    }
    if (dto.medicalNotes !== undefined) {
      athlete.medicalNotes =
        dto.medicalNotes === null || dto.medicalNotes === ''
          ? null
          : dto.medicalNotes.trim();
    }
    if (dto.heightCm !== undefined) {
      athlete.heightCm =
        dto.heightCm === null || dto.heightCm === undefined
          ? null
          : String(dto.heightCm);
    }
    if (dto.weightKg !== undefined) {
      athlete.weightKg =
        dto.weightKg === null || dto.weightKg === undefined
          ? null
          : String(dto.weightKg);
    }
    if (dto.goal !== undefined) {
      athlete.goal =
        dto.goal === null || dto.goal === ''
          ? null
          : dto.goal.trim();
    }
    if (dto.notes !== undefined) {
      athlete.notes =
        dto.notes === null || dto.notes === ''
          ? null
          : dto.notes.trim();
    }
    if (dto.injuries !== undefined) {
      athlete.injuries =
        dto.injuries === null || dto.injuries === ''
          ? null
          : dto.injuries.trim();
    }
    if (dto.medicalConditions !== undefined) {
      athlete.medicalConditions =
        dto.medicalConditions === null || dto.medicalConditions === ''
          ? null
          : dto.medicalConditions.trim();
    }
    return this.athletes.save(athlete);
  }

  async remove(organizationId: string, id: string): Promise<void> {
    const athlete = await this.findOne(organizationId, id);
    await this.athletes.remove(athlete);
  }
}
