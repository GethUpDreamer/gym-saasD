import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { utcTodayDateString } from '../common/utils/subscription-dates';
import { Athlete } from '../athletes/entities/athlete.entity';
import { CreateBadgeDto } from './dto/create-badge.dto';
import { AssignBadgeDto } from './dto/assign-badge.dto';
import { UpdateBadgeDto } from './dto/update-badge.dto';
import { CreatePerformanceRecordDto } from './dto/create-performance-record.dto';
import { PerformanceHistoryQueryDto } from './dto/performance-history-query.dto';
import { PerformanceProgressQueryDto } from './dto/performance-progress-query.dto';
import { Badge } from './entities/badge.entity';
import { AthleteBadge } from './entities/athlete-badge.entity';
import { PerformanceRecord } from './entities/performance-record.entity';

@Injectable()
export class BadgesPerformanceService {
  constructor(
    @InjectRepository(Badge)
    private readonly badges: Repository<Badge>,
    @InjectRepository(AthleteBadge)
    private readonly athleteBadges: Repository<AthleteBadge>,
    @InjectRepository(PerformanceRecord)
    private readonly performanceRecords: Repository<PerformanceRecord>,
    @InjectRepository(Athlete)
    private readonly athletes: Repository<Athlete>,
  ) {}

  // Badges
  async createBadge(
    organizationId: string,
    dto: CreateBadgeDto,
  ): Promise<Badge> {
    const badge = this.badges.create({
      organizationId,
      name: dto.name.trim(),
      description: dto.description.trim(),
      level: dto.level,
    });
    return this.badges.save(badge);
  }

  async listBadges(organizationId: string): Promise<Badge[]> {
    return this.badges.find({
      where: { organizationId },
      order: { createdAt: 'DESC' },
    });
  }

  async getBadge(organizationId: string, id: string): Promise<Badge> {
    const badge = await this.badges.findOne({
      where: { id, organizationId },
    });
    if (!badge) {
      throw new NotFoundException(`Badge ${id} not found`);
    }
    return badge;
  }

  async updateBadge(
    organizationId: string,
    id: string,
    dto: UpdateBadgeDto,
  ): Promise<Badge> {
    const badge = await this.getBadge(organizationId, id);
    if (dto.name !== undefined) badge.name = dto.name.trim();
    if (dto.description !== undefined)
      badge.description = dto.description.trim();
    if (dto.level !== undefined) badge.level = dto.level;
    return this.badges.save(badge);
  }

  async deleteBadge(organizationId: string, id: string): Promise<void> {
    await this.getBadge(organizationId, id);

    const inUse = await this.athleteBadges
      .createQueryBuilder('ab')
      .where('ab.organizationId = :organizationId', { organizationId })
      .andWhere('ab.badgeId = :badgeId', { badgeId: id })
      .getCount();

    if (inUse > 0) {
      throw new ConflictException(
        'Cannot delete badge because it is assigned to athletes',
      );
    }

    await this.badges.delete({ id, organizationId });
  }

  // Assign badge
  async assignBadge(organizationId: string, dto: AssignBadgeDto) {
    await this.ensureAthleteInOrg(organizationId, dto.athleteId);
    await this.ensureBadgeInOrg(organizationId, dto.badgeId);

    const exists = await this.athleteBadges
      .createQueryBuilder('ab')
      .where('ab.organizationId = :organizationId', { organizationId })
      .andWhere('ab.athleteId = :athleteId', { athleteId: dto.athleteId })
      .andWhere('ab.badgeId = :badgeId', { badgeId: dto.badgeId })
      .getCount();

    if (exists > 0) {
      throw new ConflictException('Badge already assigned to this athlete');
    }

    const assignedAt = dto.assignedAt ? new Date(dto.assignedAt) : new Date();

    const row = this.athleteBadges.create({
      organizationId,
      assignedAt,
      athlete: { id: dto.athleteId } as Athlete,
      badge: { id: dto.badgeId } as Badge,
    });

    const saved = await this.athleteBadges.save(row);
    return this.athleteBadges.findOne({
      where: { id: saved.id, organizationId },
      relations: ['badge', 'athlete'],
    });
  }

  async getAthleteBadges(
    organizationId: string,
    athleteId: string,
  ): Promise<AthleteBadge[]> {
    await this.ensureAthleteInOrg(organizationId, athleteId);

    return this.athleteBadges
      .createQueryBuilder('ab')
      .leftJoinAndSelect('ab.badge', 'badge')
      .where('ab.organizationId = :organizationId', { organizationId })
      .andWhere('ab.athleteId = :athleteId', { athleteId })
      .orderBy('ab.assignedAt', 'DESC')
      .getMany();
  }

  // Performance
  async createPerformanceRecord(
    organizationId: string,
    dto: CreatePerformanceRecordDto,
  ): Promise<PerformanceRecord> {
    await this.ensureAthleteInOrg(organizationId, dto.athleteId);

    const date = dto.date ?? utcTodayDateString();
    const metric = dto.metric.trim();

    if (dto.value === undefined) {
      throw new BadRequestException('value is required');
    }

    const valueNumber = typeof dto.value === 'number' ? dto.value : null;
    const valueText = typeof dto.value === 'string' ? dto.value.trim() : null;

    if (valueNumber === null && valueText === null) {
      throw new BadRequestException('value must be a number or string');
    }

    const record = this.performanceRecords.create({
      organizationId,
      athlete: { id: dto.athleteId } as Athlete,
      metric,
      valueNumber,
      valueText,
      date,
      notes: dto.notes?.trim() ?? null,
    });

    return this.performanceRecords.save(record);
  }

  async getPerformanceHistory(
    organizationId: string,
    athleteId: string,
    query: PerformanceHistoryQueryDto,
  ): Promise<PerformanceRecord[]> {
    await this.ensureAthleteInOrg(organizationId, athleteId);

    const qb = this.performanceRecords
      .createQueryBuilder('pr')
      .where('pr.organizationId = :organizationId', { organizationId })
      .andWhere('pr.athleteId = :athleteId', { athleteId });

    if (query.metric) {
      qb.andWhere('pr.metric = :metric', { metric: query.metric.trim() });
    }
    if (query.from && query.to) {
      qb.andWhere('pr.date BETWEEN :from AND :to', {
        from: query.from,
        to: query.to,
      });
    } else if (query.from) {
      qb.andWhere('pr.date >= :from', { from: query.from });
    } else if (query.to) {
      qb.andWhere('pr.date <= :to', { to: query.to });
    }

    return qb
      .orderBy('pr.date', 'DESC')
      .addOrderBy('pr.createdAt', 'DESC')
      .getMany();
  }

  async getProgressOverTime(
    organizationId: string,
    athleteId: string,
    query: PerformanceProgressQueryDto,
  ) {
    await this.ensureAthleteInOrg(organizationId, athleteId);

    const history = await this.getPerformanceHistory(
      organizationId,
      athleteId,
      {
        metric: query.metric,
        from: query.from,
        to: query.to,
      },
    );

    // getPerformanceHistory returns DESC; reverse for progress chart (ASC).
    const points = history
      .slice()
      .reverse()
      .map((h) => ({
        date: h.date,
        valueNumber: h.valueNumber,
        valueText: h.valueText,
        notes: h.notes,
      }));

    const numericPoints = points.filter((p) => p.valueNumber !== null);
    const first = numericPoints[0];
    const last = numericPoints[numericPoints.length - 1];

    const numericSummary =
      first && last
        ? {
            firstDate: first.date,
            lastDate: last.date,
            firstValue: first.valueNumber,
            lastValue: last.valueNumber,
            change:
              (last.valueNumber as number) - (first.valueNumber as number),
          }
        : null;

    return {
      metric: query.metric,
      range: { from: query.from, to: query.to },
      points,
      numericSummary,
    };
  }

  private async ensureAthleteInOrg(
    organizationId: string,
    athleteId: string,
  ): Promise<void> {
    const ok = await this.athletes.exists({
      where: { id: athleteId, organizationId },
    });
    if (!ok) {
      throw new NotFoundException(`Athlete ${athleteId} not found`);
    }
  }

  private async ensureBadgeInOrg(
    organizationId: string,
    badgeId: string,
  ): Promise<void> {
    const ok = await this.badges.exists({
      where: { id: badgeId, organizationId },
    });
    if (!ok) {
      throw new NotFoundException(`Badge ${badgeId} not found`);
    }
  }
}
