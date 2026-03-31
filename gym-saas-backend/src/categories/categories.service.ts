import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category } from './entities/category.entity';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
  ) {}

  async create(dto: CreateCategoryDto): Promise<Category> {
    const name = dto.name.trim();
    const exists = await this.categories.exists({ where: { name } });
    if (exists) {
      throw new ConflictException(`Category "${name}" already exists`);
    }
    const category = this.categories.create({
      name,
      description: dto.description?.trim() || null,
      isActive: dto.isActive ?? true,
    });
    return this.categories.save(category);
  }

  async findAll(includeInactive = true): Promise<Category[]> {
    return this.categories.find({
      where: includeInactive ? {} : { isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findActive(): Promise<Category[]> {
    return this.findAll(false);
  }

  async findOne(id: string): Promise<Category> {
    const category = await this.categories.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException(`Category ${id} not found`);
    }
    return category;
  }

  async update(id: string, dto: UpdateCategoryDto): Promise<Category> {
    const category = await this.findOne(id);
    if (dto.name !== undefined) {
      const name = dto.name.trim();
      if (name !== category.name) {
        const exists = await this.categories.exists({ where: { name } });
        if (exists) {
          throw new ConflictException(`Category "${name}" already exists`);
        }
        category.name = name;
      }
    }
    if (dto.description !== undefined) {
      category.description = dto.description?.trim() || null;
    }
    if (dto.isActive !== undefined) {
      category.isActive = dto.isActive;
    }
    return this.categories.save(category);
  }

  async deactivate(id: string): Promise<void> {
    const category = await this.findOne(id);
    if (!category.isActive) return;
    category.isActive = false;
    await this.categories.save(category);
  }
}

