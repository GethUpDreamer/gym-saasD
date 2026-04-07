import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { OrganizationPortal } from '../auth/decorators/portal-access.decorator';
import { CreateAthleteDto } from '../athletes/dto/create-athlete.dto';
import { UpdateAthleteDto } from '../athletes/dto/update-athlete.dto';
import { AthletesService } from '../athletes/athletes.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrganizationGuard } from '../auth/guards/organization.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { User } from '../users/entities/user.entity';

@Controller('org/athletes')
@UseGuards(JwtAuthGuard, RolesGuard, OrganizationGuard)
@OrganizationPortal()
export class OrganizationAthletesController {
  constructor(private readonly athletesService: AthletesService) {}

  @Post()
  create(@CurrentUser() user: User, @Body() dto: CreateAthleteDto) {
    return this.athletesService.create(user.organizationId, dto);
  }

  @Get()
  findAll(@CurrentUser() user: User, @Query('filter') filter?: string) {
    const f = filter === 'active' ? 'active' : 'all';
    return this.athletesService.findAll(user.organizationId, { filter: f });
  }

  @Get('due-payments')
  findDuePayments(@CurrentUser() user: User) {
    return this.athletesService.findDuePayments(user.organizationId);
  }

  @Get(':id')
  findOne(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.athletesService.findOne(user.organizationId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAthleteDto,
  ) {
    return this.athletesService.update(user.organizationId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.athletesService.remove(user.organizationId, id);
  }
}
