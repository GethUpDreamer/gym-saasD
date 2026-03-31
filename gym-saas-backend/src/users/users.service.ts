import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { NotificationService } from '../notifications/notification.service';
import { Athlete } from '../athletes/entities/athlete.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';
import { UserRole } from './enums/user-role.enum';

@Injectable()
export class UsersService {
  private readonly bcryptRounds: number;

  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Athlete)
    private readonly athletes: Repository<Athlete>,
    config: ConfigService,
    private readonly notifications: NotificationService,
  ) {
    const rounds = Number(config.get('BCRYPT_ROUNDS'));
    this.bcryptRounds =
      Number.isFinite(rounds) && rounds >= 4 ? rounds : 10;
  }

  async create(organizationId: string, dto: CreateUserDto): Promise<User> {
    const email = dto.email.trim().toLowerCase();
    const taken = await this.users.exists({
      where: { organizationId, email },
    });
    if (taken) {
      throw new ConflictException(
        `User with email "${email}" already exists in this organization`,
      );
    }
    const password = await bcrypt.hash(dto.password, this.bcryptRounds);
    let athleteId: string | null = null;
    if (dto.athleteId) {
      athleteId = await this.ensureAthleteInOrganization(
        organizationId,
        dto.athleteId,
      );
    }
    const user = this.users.create({
      organizationId,
      email,
      password,
      role: dto.role ?? UserRole.STAFF,
      isActive: dto.isActive ?? true,
      athleteId,
    });
    const saved = await this.users.save(user);
    void this.notifications.sendWelcomeEmail(saved);
    return saved;
  }

  async findAll(organizationId: string): Promise<User[]> {
    return this.users.find({
      where: { organizationId },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(organizationId: string, id: string): Promise<User> {
    const user = await this.users.findOne({ where: { id, organizationId } });
    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }
    return user;
  }

  async update(
    organizationId: string,
    id: string,
    dto: UpdateUserDto,
  ): Promise<User> {
    const user = await this.findOne(organizationId, id);
    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();
      if (email !== user.email) {
        const taken = await this.users.exists({
          where: { organizationId, email },
        });
        if (taken) {
          throw new ConflictException(
            `User with email "${email}" already exists in this organization`,
          );
        }
        user.email = email;
      }
    }
    if (dto.password !== undefined) {
      user.password = await bcrypt.hash(dto.password, this.bcryptRounds);
    }
    if (dto.role !== undefined) {
      user.role = dto.role;
    }
    if (dto.athleteId !== undefined) {
      user.athleteId = await this.ensureAthleteInOrganization(
        organizationId,
        dto.athleteId,
      );
    }
    if (dto.isActive !== undefined) {
      user.isActive = dto.isActive;
    }
    return this.users.save(user);
  }

  async remove(organizationId: string, id: string): Promise<void> {
    const user = await this.findOne(organizationId, id);
    await this.users.remove(user);
  }

  private async ensureAthleteInOrganization(
    organizationId: string,
    athleteId?: string | null,
  ): Promise<string | null> {
    if (!athleteId) return null;
    const exists = await this.athletes.exists({
      where: { id: athleteId, organizationId },
    });
    if (!exists) {
      throw new NotFoundException(`Athlete ${athleteId} not found`);
    }
    return athleteId;
  }
}
