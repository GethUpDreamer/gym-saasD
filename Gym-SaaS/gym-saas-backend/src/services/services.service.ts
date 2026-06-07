import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { ServiceEntity } from './entities/service.entity';

@Injectable()
export class ServicesCatalogService {
  constructor(
    @InjectRepository(ServiceEntity)
    private readonly servicesRepo: Repository<ServiceEntity>,
  ) {}

  create(organizationId: string, dto: CreateServiceDto) {
    const row = this.servicesRepo.create({
      organizationId,
      name: dto.name.trim(),
      price: dto.price.toFixed(2),
      isActive: dto.isActive ?? true,
    });
    return this.servicesRepo.save(row);
  }

  findAll(organizationId: string, onlyActive?: boolean) {
    return this.servicesRepo.find({
      where: {
        organizationId,
        ...(onlyActive ? { isActive: true } : {}),
      },
      order: { name: 'ASC' },
    });
  }

  async update(organizationId: string, id: string, dto: UpdateServiceDto) {
    const row = await this.servicesRepo.findOne({ where: { id, organizationId } });
    if (!row) throw new NotFoundException(`Service ${id} not found`);
    if (dto.name !== undefined) row.name = dto.name.trim();
    if (dto.price !== undefined) row.price = dto.price.toFixed(2);
    if (dto.isActive !== undefined) row.isActive = dto.isActive;
    return this.servicesRepo.save(row);
  }

  async remove(organizationId: string, id: string): Promise<void> {
    const row = await this.servicesRepo.findOne({ where: { id, organizationId } });
    if (!row) throw new NotFoundException(`Service ${id} not found`);
    await this.servicesRepo.remove(row);
  }
}
