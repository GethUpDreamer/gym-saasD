import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateOrgAthleteCategoryDto } from './dto/create-org-athlete-category.dto';
import { UpdateOrgAthleteCategoryDto } from './dto/update-org-athlete-category.dto';
import { OrgAthleteCategoryEntity } from './entities/org-athlete-category.entity';

@Injectable()
export class AthleteCategoriesService {
  constructor(
    @InjectRepository(OrgAthleteCategoryEntity)
    private readonly repo: Repository<OrgAthleteCategoryEntity>,
  ) {}

  async create(
    organizationId: string,
    dto: CreateOrgAthleteCategoryDto,
  ): Promise<OrgAthleteCategoryEntity> {
    const name = dto.name.trim();
    const exists = await this.repo.exists({
      where: { organizationId, name },
    });
    if (exists) {
      throw new ConflictException(`Category "${name}" already exists`);
    }
    const row = this.repo.create({
      organizationId,
      name,
      isActive: dto.isActive ?? true,
    });
    return this.repo.save(row);
  }

  findAll(organizationId: string, onlyActive?: boolean) {
    return this.repo.find({
      where: {
        organizationId,
        ...(onlyActive ? { isActive: true } : {}),
      },
      order: { name: 'ASC' },
    });
  }

  async update(
    organizationId: string,
    id: string,
    dto: UpdateOrgAthleteCategoryDto,
  ): Promise<OrgAthleteCategoryEntity> {
    const row = await this.repo.findOne({ where: { id, organizationId } });
    if (!row) throw new NotFoundException(`Category ${id} not found`);
    if (dto.name !== undefined) {
      const name = dto.name.trim();
      if (name !== row.name) {
        const taken = await this.repo.exists({
          where: { organizationId, name },
        });
        if (taken) {
          throw new ConflictException(`Category "${name}" already exists`);
        }
        row.name = name;
      }
    }
    if (dto.isActive !== undefined) row.isActive = dto.isActive;
    return this.repo.save(row);
  }

  async remove(organizationId: string, id: string): Promise<void> {
    const row = await this.repo.findOne({ where: { id, organizationId } });
    if (!row) throw new NotFoundException(`Category ${id} not found`);
    await this.repo.remove(row);
  }
}
