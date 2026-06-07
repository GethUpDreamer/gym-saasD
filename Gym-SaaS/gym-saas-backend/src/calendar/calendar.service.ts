import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../users/enums/user-role.enum';
import { PermissionKeys } from '../rbac/constants/permission-keys';
import { PermissionsService } from '../rbac/permissions.service';
import { CreateCalendarEventDto } from './dto/create-calendar-event.dto';
import { UpdateCalendarEventDto } from './dto/update-calendar-event.dto';
import { CalendarEventRow } from './calendar.types';
import { CalendarEvent } from './entities/calendar-event.entity';

@Injectable()
export class CalendarService {
  constructor(
    @InjectRepository(CalendarEvent)
    private readonly events: Repository<CalendarEvent>,
    private readonly permissionsService: PermissionsService,
  ) {}

  private async canViewAllOrgCalendars(user: User): Promise<boolean> {
    if (user.role === UserRole.ADMIN) return true;
    return this.permissionsService.userHasAllPermissions(user, [
      PermissionKeys.CALENDAR_VIEW_ALL,
    ]);
  }

  private async canManageEvent(user: User, event: CalendarEvent): Promise<boolean> {
    if (await this.canViewAllOrgCalendars(user)) return true;
    return event.createdByUserId === user.id;
  }

  async findAllForUser(user: User): Promise<CalendarEventRow[]> {
    const viewAll = await this.canViewAllOrgCalendars(user);
    const qb = this.events
      .createQueryBuilder('e')
      .leftJoin('users', 'creator', 'creator.id = e.createdByUserId')
      .addSelect('creator.email', 'creatorEmail')
      .where('e.organizationId = :oid', { oid: user.organizationId })
      .orderBy('e.startsAt', 'ASC');
    if (!viewAll) {
      qb.andWhere('e.createdByUserId = :uid', { uid: user.id });
    }
    const { entities, raw } = await qb.getRawAndEntities();
    return entities.map((ent, i) => ({
      ...ent,
      creatorEmail: (raw[i] as { creatorEmail?: string })?.creatorEmail ?? null,
    }));
  }

  async findOneForUser(user: User, id: string): Promise<CalendarEventRow> {
    const viewAll = await this.canViewAllOrgCalendars(user);
    const qb = this.events
      .createQueryBuilder('e')
      .leftJoin('users', 'creator', 'creator.id = e.createdByUserId')
      .addSelect('creator.email', 'creatorEmail')
      .where('e.id = :id', { id })
      .andWhere('e.organizationId = :oid', { oid: user.organizationId });
    if (!viewAll) {
      qb.andWhere('e.createdByUserId = :uid', { uid: user.id });
    }
    const { entities, raw } = await qb.getRawAndEntities();
    const event = entities[0];
    if (!event) {
      throw new NotFoundException(`Calendar event ${id} not found`);
    }
    return {
      ...event,
      creatorEmail: (raw[0] as { creatorEmail?: string })?.creatorEmail ?? null,
    };
  }

  async create(
    organizationId: string,
    userId: string,
    dto: CreateCalendarEventDto,
  ): Promise<CalendarEvent> {
    const row = this.events.create({
      organizationId,
      title: dto.title.trim(),
      description: dto.description?.trim() ?? null,
      startsAt: new Date(dto.startsAt),
      endsAt: new Date(dto.endsAt),
      createdByUserId: userId,
    });
    return this.events.save(row);
  }

  async update(
    user: User,
    id: string,
    dto: UpdateCalendarEventDto,
  ): Promise<CalendarEvent> {
    const event = await this.events.findOne({
      where: { id, organizationId: user.organizationId },
    });
    if (!event) {
      throw new NotFoundException(`Calendar event ${id} not found`);
    }
    if (!(await this.canManageEvent(user, event))) {
      throw new ForbiddenException('You can only edit your own events');
    }
    if (dto.title !== undefined) event.title = dto.title.trim();
    if (dto.description !== undefined) {
      event.description = dto.description?.trim() ?? null;
    }
    if (dto.startsAt !== undefined) event.startsAt = new Date(dto.startsAt);
    if (dto.endsAt !== undefined) event.endsAt = new Date(dto.endsAt);
    return this.events.save(event);
  }

  async remove(user: User, id: string): Promise<void> {
    const event = await this.events.findOne({
      where: { id, organizationId: user.organizationId },
    });
    if (!event) {
      throw new NotFoundException(`Calendar event ${id} not found`);
    }
    if (!(await this.canManageEvent(user, event))) {
      throw new ForbiddenException('You can only delete your own events');
    }
    await this.events.remove(event);
  }
}
