import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { Organization } from '../organizations/entities/organization.entity';
import { Role } from '../rbac/entities/role.entity';
import { RbacService } from '../rbac/rbac.service';
import { User } from './entities/user.entity';
import { UserRole } from './enums/user-role.enum';

@Injectable()
export class SystemUsersSeedService implements OnModuleInit {
  private readonly logger = new Logger(SystemUsersSeedService.name);
  private readonly bcryptRounds: number;

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Organization)
    private readonly organizations: Repository<Organization>,
    @InjectRepository(Role)
    private readonly roles: Repository<Role>,
    private readonly rbac: RbacService,
  ) {
    const rounds = Number(this.config.get('BCRYPT_ROUNDS'));
    this.bcryptRounds = Number.isFinite(rounds) && rounds >= 4 ? rounds : 10;
  }

  async onModuleInit(): Promise<void> {
    const enabled = this.config.get<string>('SYSTEM_USERS_SEED_ON_BOOT', 'true');
    if (enabled === 'false') {
      return;
    }
    try {
      await this.seed();
    } catch (e) {
      this.logger.warn(
        `System users seed skipped or failed: ${
          e instanceof Error ? e.message : e
        }`,
      );
    }
  }

  private async seed(): Promise<void> {
    const seedOrgId =
      this.config.get<string>('SEED_ORG_ID') ??
      '779e1a88-1027-4ac0-bb29-61ce602ea823';
    const slug =
      this.config.get<string>('SEED_ORG_SLUG', 'default-gym').trim() ||
      'default-gym';
    const orgName =
      this.config.get<string>('SEED_ORG_NAME', 'Default Gym').trim() ||
      'Default Gym';
    const orgEmail =
      this.config.get<string>('SEED_ORG_EMAIL', 'info@default-gym.com') ??
      'info@default-gym.com';
    const orgPhone =
      this.config.get<string>('SEED_ORG_PHONE', '+20123456789') ??
      '+20123456789';

    const org = await this.ensureDefaultOrganization({
      seedOrgId,
      slug,
      orgName,
      orgEmail,
      orgPhone,
    });

    const superAdminEmail = (
      this.config.get<string>('SEED_SUPER_ADMIN_EMAIL', 'superadmin@saas.com') ??
      'superadmin@saas.com'
    )
      .trim()
      .toLowerCase();
    const superAdminPassword =
      this.config.get<string>('SEED_SUPER_ADMIN_PASSWORD', 'Admin1234!') ??
      'Admin1234!';

    const orgAdminEmail = (
      this.config.get<string>('SEED_ORG_ADMIN_EMAIL', 'admin@default-gym.local') ??
      'admin@default-gym.local'
    )
      .trim()
      .toLowerCase();
    const orgAdminPassword =
      this.config.get<string>('SEED_ORG_ADMIN_PASSWORD', 'Admin1234!') ??
      'Admin1234!';

    await this.upsertSystemUser(org.id, {
      email: superAdminEmail,
      password: superAdminPassword,
      name: 'System Super Admin',
      role: UserRole.SUPER_ADMIN,
    });

    const orgAdmin = await this.upsertSystemUser(org.id, {
      email: orgAdminEmail,
      password: orgAdminPassword,
      name: 'Default organization admin',
      role: UserRole.ADMIN,
    });

    const adminRbac = await this.roles.findOne({ where: { name: 'ADMIN' } });
    if (adminRbac) {
      await this.rbac.setUserRoles(org.id, orgAdmin.id, [adminRbac.id]);
    }

    this.logger.log(
      `System users seeded for org "${org.slug}" (${org.id}): super admin ${superAdminEmail}, org admin ${orgAdminEmail}`,
    );
  }

  private async ensureDefaultOrganization(opts: {
    seedOrgId: string;
    slug: string;
    orgName: string;
    orgEmail: string;
    orgPhone: string;
  }): Promise<Organization> {
    const existing = await this.organizations.findOne({
      where: { slug: opts.slug },
    });
    if (existing) {
      return existing;
    }
    try {
      await this.organizations.insert({
        id: opts.seedOrgId,
        name: opts.orgName,
        slug: opts.slug,
        email: opts.orgEmail,
        phone: opts.orgPhone,
        subscriptionPlan: 'Free',
        isActive: true,
        categoryId: null,
        subscriptionEndDate: null,
      });
    } catch {
      // slug or id race with another writer
    }
    const after = await this.organizations.findOne({
      where: { slug: opts.slug },
    });
    if (!after) {
      throw new Error(
        `Could not create or load seed organization with slug "${opts.slug}"`,
      );
    }
    return after;
  }

  private async upsertSystemUser(
    organizationId: string,
    spec: { email: string; password: string; name: string; role: UserRole },
  ): Promise<User> {
    const password = await bcrypt.hash(spec.password, this.bcryptRounds);
    let user = await this.users.findOne({
      where: { organizationId, email: spec.email },
    });
    if (!user) {
      user = this.users.create({
        organizationId,
        email: spec.email,
        password,
        name: spec.name,
        role: spec.role,
        isActive: true,
        athleteId: null,
      });
      return this.users.save(user);
    }
    user.password = password;
    user.name = spec.name;
    user.role = spec.role;
    user.isActive = true;
    return this.users.save(user);
  }
}
