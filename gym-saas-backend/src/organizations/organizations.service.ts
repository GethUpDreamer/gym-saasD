import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CategoriesService } from '../categories/categories.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Organization } from './entities/organization.entity';
import {
  addUtcDays,
  utcTodayDateString,
} from '../dashboard/utils/dashboard-dates';
import { slugify } from './utils/slugify';

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization)
    private readonly organizations: Repository<Organization>,
    private readonly categoriesService: CategoriesService,
  ) {}

  async create(dto: CreateOrganizationDto): Promise<Organization> {
    const seed = dto.slug?.trim() || dto.name;
    const slugBase = slugify(seed) || 'organization';
    const slug = await this.generateUniqueSlug(slugBase);
    if (dto.categoryId) {
      await this.ensureActiveCategory(dto.categoryId);
    }
    const org = this.organizations.create({
      name: dto.name.trim(),
      slug,
      email: dto.email ? dto.email.trim().toLowerCase() : undefined,
      phone: dto.phone ? dto.phone.trim() : undefined,
      categoryId: dto.categoryId ?? null,
      subscriptionPlan: dto.subscriptionPlan?.trim() || 'Free',
      isActive: dto.isActive ?? true,
      subscriptionEndDate: dto.subscriptionEndDate?.trim()
        ? dto.subscriptionEndDate.trim().slice(0, 10)
        : null,
    });
    return this.organizations.save(org);
  }

  async findAll(opts?: {
    search?: string;
    status?: string;
  }): Promise<Organization[]> {
    const search = opts?.search?.trim();
    const status = opts?.status?.trim();

    if (!search && status !== 'expiring') {
      return this.organizations.find({
        relations: { category: true },
        order: { createdAt: 'DESC' },
      });
    }

    const qb = this.organizations
      .createQueryBuilder('org')
      .leftJoinAndSelect('org.category', 'category')
      .orderBy('org.createdAt', 'DESC');

    if (status === 'expiring') {
      const today = utcTodayDateString();
      const horizon = addUtcDays(today, 14);
      qb.andWhere('org.subscriptionEndDate IS NOT NULL').andWhere(
        'org.subscriptionEndDate <= :horizon',
        { horizon },
      );
    }

    if (search) {
      const term = `%${search.toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(org.name) LIKE :term OR LOWER(org.slug) LIKE :term OR LOWER(COALESCE(category.name, :empty)) LIKE :term)',
        { term, empty: '' },
      );
    }

    return qb.getMany();
  }

  async findOne(id: string): Promise<Organization> {
    const org = await this.organizations.findOne({
      where: { id },
      relations: { category: true },
    });
    if (!org) {
      throw new NotFoundException(`Organization ${id} not found`);
    }
    return org;
  }

  async update(id: string, dto: UpdateOrganizationDto): Promise<Organization> {
    const org = await this.findOne(id);
    if (dto.slug !== undefined && dto.slug !== org.slug) {
      const sanitizedSlug = slugify(dto.slug) || 'organization';
      const slugTaken = await this.organizations.exists({
        where: { slug: sanitizedSlug },
      });
      if (slugTaken) {
        throw new ConflictException(
          `Organization slug "${sanitizedSlug}" is already in use`,
        );
      }
      org.slug = sanitizedSlug;
    }
    if (dto.name !== undefined) {
      org.name = dto.name.trim();
    }
    if (dto.email !== undefined) {
      org.email = dto.email ? dto.email.trim().toLowerCase() : undefined;
    }
    if (dto.phone !== undefined) {
      org.phone = dto.phone ? dto.phone.trim() : undefined;
    }
    if (dto.categoryId !== undefined) {
      const cid = dto.categoryId;
      if (cid === null || cid === '') {
        org.categoryId = null;
      } else {
        await this.ensureActiveCategory(cid);
        org.categoryId = cid;
      }
    }
    if (dto.subscriptionPlan !== undefined) {
      org.subscriptionPlan = dto.subscriptionPlan?.trim() || 'Free';
    }
    if (dto.isActive !== undefined) {
      org.isActive = dto.isActive;
    }
    if (dto.subscriptionEndDate !== undefined) {
      org.subscriptionEndDate = dto.subscriptionEndDate?.trim() || null;
    }
    return this.organizations.save(org);
  }

  async updateStatus(id: string, isActive: boolean): Promise<Organization> {
    const org = await this.findOne(id);
    org.isActive = isActive;
    return this.organizations.save(org);
  }

  async remove(id: string): Promise<void> {
    const org = await this.findOne(id);
    await this.organizations.remove(org);
  }

  async checkSlugAvailability(rawSlug: string): Promise<{
    slug: string;
    available: boolean;
    suggestedSlug: string;
  }> {
    const slug = slugify(rawSlug) || 'organization';
    const exists = await this.organizations.exists({ where: { slug } });
    const suggestedSlug = exists ? await this.generateUniqueSlug(slug) : slug;
    return { slug, available: !exists, suggestedSlug };
  }

  private async generateUniqueSlug(base: string): Promise<string> {
    let candidate = base;
    let idx = 1;
    while (await this.organizations.exists({ where: { slug: candidate } })) {
      candidate = `${base}-${idx}`;
      idx += 1;
    }
    return candidate;
  }

  private async ensureActiveCategory(categoryId: string): Promise<void> {
    const category = await this.categoriesService.findOne(categoryId);
    if (!category.isActive) {
      throw new ConflictException(`Category ${categoryId} is inactive`);
    }
  }
}
