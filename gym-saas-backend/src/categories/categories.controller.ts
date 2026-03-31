import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SystemPortal } from '../auth/decorators/portal-access.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { SystemGuard } from '../auth/guards/system.guard';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { CategoriesService } from './categories.service';

@Controller()
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get('categories')
  listActive() {
    return this.categoriesService.findActive();
  }

  @Get('system/categories')
  @UseGuards(JwtAuthGuard, RolesGuard, SystemGuard)
  @SystemPortal()
  listSystem(@Query('includeInactive') includeInactive?: string) {
    const include = includeInactive !== 'false';
    return this.categoriesService.findAll(include);
  }

  @Post('system/categories')
  @UseGuards(JwtAuthGuard, RolesGuard, SystemGuard)
  @SystemPortal()
  create(@Body() dto: CreateCategoryDto) {
    return this.categoriesService.create(dto);
  }

  @Put('system/categories/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, SystemGuard)
  @SystemPortal()
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(id, dto);
  }

  @Delete('system/categories/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, SystemGuard)
  @SystemPortal()
  @HttpCode(HttpStatus.NO_CONTENT)
  async deactivate(@Param('id', ParseUUIDPipe) id: string) {
    await this.categoriesService.deactivate(id);
  }
}

