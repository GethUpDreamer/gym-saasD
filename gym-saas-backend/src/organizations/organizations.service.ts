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
    });
    return this.organizations.save(org);
  }

  async findAll(): Promise<Organization[]> {
    return this.organizations.find({
      relations: { category: true },
      order: { createdAt: 'DESC' },
    });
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
      if (dto.categoryId) {
        await this.ensureActiveCategory(dto.categoryId);
      }
      org.categoryId = dto.categoryId ?? null;
    }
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
