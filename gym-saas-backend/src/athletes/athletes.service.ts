import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Subscription } from '../subscriptions/entities/subscription.entity';
import { SubscriptionStatus } from '../subscriptions/enums/subscription-status.enum';
import {
  addUtcDays,
  utcTodayDateString,
} from '../dashboard/utils/dashboard-dates';
import type { AthleteDuePaymentDto } from './dto/athlete-due-payment.dto';
import { CreateAthleteDto } from './dto/create-athlete.dto';
import { UpdateAthleteDto } from './dto/update-athlete.dto';
import { Athlete } from './entities/athlete.entity';
import { AthleteStatus } from './enums/athlete-status.enum';

@Injectable()
export class AthletesService {
  constructor(
    @InjectRepository(Athlete)
    private readonly athletes: Repository<Athlete>,
    @InjectRepository(Subscription)
    private readonly subscriptions: Repository<Subscription>,
  ) {}

  async create(
    organizationId: string,
    dto: CreateAthleteDto,
  ): Promise<Athlete> {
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

  async findAll(
    organizationId: string,
    opts?: { filter?: 'all' | 'active' },
  ): Promise<Athlete[]> {
    const where =
      opts?.filter === 'active'
        ? { organizationId, status: AthleteStatus.ACTIVE }
        : { organizationId };
    return this.athletes.find({
      where,
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Athletes whose next payment / period end is in the past (overdue) or within the
   * next 5 UTC calendar days (due soon). Uses the latest payment row's endDate
   * when present (same as "next payment date" in the product); otherwise falls back to the
   * latest subscription's endDate.
   */
  async findDuePayments(
    organizationId: string,
  ): Promise<AthleteDuePaymentDto[]> {
    const today = utcTodayDateString();
    const soon = addUtcDays(today, 5);

    const rows = await this.subscriptions.manager.query<
      {
        athleteId: string;
        firstName: string;
        lastName: string;
        phone: string;
        paymentEnd: string | Date | null;
        subEnd: string | Date | null;
      }[]
    >(
      `
      WITH latest_payment AS (
        SELECT DISTINCT ON (p."athleteId")
          p."athleteId" AS aid,
          p."endDate" AS end_date
        FROM payments p
        WHERE p."organizationId" = $1
        ORDER BY p."athleteId", p."paymentDate" DESC NULLS LAST, p."createdAt" DESC
      ),
      latest_sub AS (
        SELECT DISTINCT ON (s."athleteId")
          s."athleteId" AS aid,
          s."endDate" AS end_date
        FROM subscriptions s
        WHERE s."organizationId" = $1
          AND s.status IN ($2, $3)
        ORDER BY s."athleteId", s."createdAt" DESC
      )
      SELECT
        a.id AS "athleteId",
        a."firstName" AS "firstName",
        a."lastName" AS "lastName",
        a.phone AS phone,
        lp.end_date AS "paymentEnd",
        ls.end_date AS "subEnd"
      FROM athletes a
      LEFT JOIN latest_payment lp ON lp.aid = a.id
      LEFT JOIN latest_sub ls ON ls.aid = a.id
      WHERE a."organizationId" = $1
        AND COALESCE(lp.end_date, ls.end_date) IS NOT NULL
    `,
      [organizationId, SubscriptionStatus.ACTIVE, SubscriptionStatus.EXPIRED],
    );

    const toYmd = (v: string | Date | null | undefined): string | null => {
      if (v == null) return null;
      if (typeof v === 'string') return v.slice(0, 10);
      return (v as Date).toISOString().slice(0, 10);
    };

    const out: AthleteDuePaymentDto[] = [];
    for (const r of rows) {
      const end = toYmd(r.paymentEnd) ?? toYmd(r.subEnd);
      if (!end) continue;

      const isExpired = end < today;
      const isExpiringSoon = !isExpired && end >= today && end <= soon;

      if (!isExpired && !isExpiringSoon) {
        continue;
      }

      out.push({
        athleteId: r.athleteId,
        name: `${r.firstName} ${r.lastName}`.trim(),
        phone: r.phone,
        subscriptionEndDate: end,
        status: isExpired ? 'EXPIRED' : 'EXPIRING_SOON',
      });
    }

    out.sort((a, b) => {
      const rank = (s: string) => (s === 'EXPIRED' ? 0 : 1);
      const d = rank(a.status) - rank(b.status);
      if (d !== 0) return d;
      return a.subscriptionEndDate.localeCompare(b.subscriptionEndDate);
    });

    return out;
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
        dto.address === null || dto.address === '' ? null : dto.address.trim();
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
        dto.goal === null || dto.goal === '' ? null : dto.goal.trim();
    }
    if (dto.notes !== undefined) {
      athlete.notes =
        dto.notes === null || dto.notes === '' ? null : dto.notes.trim();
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
