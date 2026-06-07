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
import { SystemPortal } from '../auth/decorators/portal-access.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { SystemGuard } from '../auth/guards/system.guard';
import { DashboardService } from '../dashboard/dashboard.service';
import { CreateOrganizationDto } from '../organizations/dto/create-organization.dto';
import { UpdateOrganizationDto } from '../organizations/dto/update-organization.dto';
import { UpdateOrganizationStatusDto } from '../organizations/dto/update-organization-status.dto';
import { OrganizationsService } from '../organizations/organizations.service';

@Controller('system')
@UseGuards(JwtAuthGuard, RolesGuard, SystemGuard)
@SystemPortal()
export class SystemController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly organizationsService: OrganizationsService,
  ) {}

  @Get('dashboard/charts')
  getSystemCharts(@Query('range') range?: string) {
    const r =
      range === '7d' || range === '30d' || range === '12m' ? range : '30d';
    return this.dashboardService.getSystemCharts(r);
  }

  @Get('dashboard')
  getSystemDashboard() {
    return this.dashboardService.getSystemDashboard();
  }

  @Get('organizations/check-slug')
  checkSlug(@Query('slug') slug?: string) {
    return this.organizationsService.checkSlugAvailability(slug ?? '');
  }

  @Get('organizations')
  listOrganizations(
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.organizationsService.findAll({ search, status });
  }

  @Get('organizations/:id')
  getOrganization(@Param('id', ParseUUIDPipe) id: string) {
    return this.organizationsService.findOne(id);
  }

  @Patch('organizations/:id')
  updateOrganization(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrganizationDto,
  ) {
    return this.organizationsService.update(id, dto);
  }

  @Patch('organizations/:id/status')
  patchOrganizationStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrganizationStatusDto,
  ) {
    return this.organizationsService.updateStatus(id, dto.isActive);
  }

  @Post('organizations')
  createOrganization(@Body() dto: CreateOrganizationDto) {
    return this.organizationsService.create(dto);
  }

  @Delete('organizations/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteOrganization(@Param('id', ParseUUIDPipe) id: string) {
    await this.organizationsService.remove(id);
  }
}
