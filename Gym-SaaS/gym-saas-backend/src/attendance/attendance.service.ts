import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Athlete } from '../athletes/entities/athlete.entity';
import { utcTodayDateString } from '../common/utils/subscription-dates';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { CheckInDto } from './dto/check-in.dto';
import { CheckOutDto } from './dto/check-out.dto';
import { Attendance } from './entities/attendance.entity';

@Injectable()
export class AttendanceService {
  constructor(
    @InjectRepository(Attendance)
    private readonly attendance: Repository<Attendance>,
    @InjectRepository(Athlete)
    private readonly athletes: Repository<Athlete>,
    private readonly subscriptionsService: SubscriptionsService,
  ) {}

  async checkIn(organizationId: string, dto: CheckInDto): Promise<Attendance> {
    const active = await this.subscriptionsService.findActiveForAthlete(
      organizationId,
      dto.athleteId,
    );
    if (!active) {
      throw new ForbiddenException(
        'Check-in requires an active subscription for this member',
      );
    }

    const date = utcTodayDateString();
    const already = await this.attendance.exists({
      where: {
        organizationId,
        athlete: { id: dto.athleteId },
        date,
      },
    });
    if (already) {
      throw new ConflictException(
        'This member already has a check-in recorded for today',
      );
    }

    const checkInTime = new Date();
    const row = this.attendance.create({
      organizationId,
      athlete: { id: dto.athleteId },
      checkInTime,
      checkOutTime: null,
      date,
    });
    return this.attendance.save(row);
  }

  async checkOut(
    organizationId: string,
    id: string,
    dto: CheckOutDto,
  ): Promise<Attendance> {
    const record = await this.attendance.findOne({
      where: { id, organizationId },
      relations: ['athlete'],
    });
    if (!record) {
      throw new NotFoundException(`Attendance ${id} not found`);
    }
    if (record.checkOutTime) {
      throw new ConflictException('This visit is already checked out');
    }

    const checkOutTime = dto.checkOutTime
      ? new Date(dto.checkOutTime)
      : new Date();
    if (checkOutTime < record.checkInTime) {
      throw new ConflictException('Check-out time cannot be before check-in');
    }

    record.checkOutTime = checkOutTime;
    return this.attendance.save(record);
  }

  async findToday(organizationId: string): Promise<Attendance[]> {
    const date = utcTodayDateString();
    return this.attendance.find({
      where: { organizationId, date },
      relations: ['athlete'],
      order: { checkInTime: 'DESC' },
    });
  }

  async findHistoryForAthlete(
    organizationId: string,
    athleteId: string,
    from?: string,
    to?: string,
  ): Promise<Attendance[]> {
    const ok = await this.athletes.exists({
      where: { id: athleteId, organizationId },
    });
    if (!ok) {
      throw new NotFoundException(`Athlete ${athleteId} not found`);
    }

    const qb = this.attendance
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.athlete', 'athlete')
      .where('a.organizationId = :organizationId', { organizationId })
      .andWhere('a.athleteId = :athleteId', { athleteId })
      .orderBy('a.date', 'DESC')
      .addOrderBy('a.checkInTime', 'DESC');

    if (from && to) {
      qb.andWhere('a.date BETWEEN :from AND :to', { from, to });
    } else if (from) {
      qb.andWhere('a.date >= :from', { from });
    } else if (to) {
      qb.andWhere('a.date <= :to', { to });
    }

    return qb.getMany();
  }

  async findOne(organizationId: string, id: string): Promise<Attendance> {
    const row = await this.attendance.findOne({
      where: { id, organizationId },
      relations: ['athlete'],
    });
    if (!row) {
      throw new NotFoundException(`Attendance ${id} not found`);
    }
    return row;
  }
}
