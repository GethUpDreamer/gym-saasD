import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { Organization } from '../organizations/entities/organization.entity';
import { User } from '../users/entities/user.entity';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Organization)
    private readonly organizations: Repository<Organization>,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: LoginDto): Promise<{ accessToken: string; user: User }> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.users
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email })
      .andWhere('user.organizationId = :organizationId', {
        organizationId: dto.organizationId,
      })
      .getOne();

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const match = await bcrypt.compare(dto.password, user.password);
    if (!match) {
      throw new UnauthorizedException('Invalid email or password');
    }

    delete (user as { password?: string }).password;

    const payload: JwtPayload = {
      sub: user.id,
      organizationId: user.organizationId,
      email: user.email,
      role: user.role,
      athleteId: user.athleteId,
    };
    const accessToken = await this.jwt.signAsync(payload);
    return { accessToken, user };
  }

  async getDevCredentials(): Promise<{ organizationId: string; organizationName: string; email: string; role: string }[]> {
    const [allUsers, allOrgs] = await Promise.all([
      this.users.find({ select: ['organizationId', 'email', 'role', 'isActive'] }),
      this.organizations.find({ select: ['id', 'name'] }),
    ]);
    const orgMap = new Map(allOrgs.map(o => [o.id, o.name]));
    return allUsers
      .filter(u => u.isActive)
      .map(u => ({
        organizationId: u.organizationId,
        organizationName: orgMap.get(u.organizationId) ?? 'Unknown',
        email: u.email,
        role: u.role,
      }));
  }
}
