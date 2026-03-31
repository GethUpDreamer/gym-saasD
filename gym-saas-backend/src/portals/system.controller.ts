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
  Query,
  UseGuards,
} from '@nestjs/common';
import { SystemPortal } from '../auth/decorators/portal-access.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { SystemGuard } from '../auth/guards/system.guard';
import { DashboardService } from '../dashboard/dashboard.service';
import { CreateOrganizationDto } from '../organizations/dto/create-organization.dto';
import { OrganizationsService } from '../organizations/organizations.service';

@Controller('system')
@UseGuards(JwtAuthGuard, RolesGuard, SystemGuard)
@SystemPortal()
export class SystemController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly organizationsService: OrganizationsService,
  ) {}

  @Get('dashboard')
  getSystemDashboard() {
    return this.dashboardService.getSystemDashboard();
  }

  @Get('organizations')
  listOrganizations() {
    return this.organizationsService.findAll();
  }

  @Get('organizations/check-slug')
  checkSlug(@Query('slug') slug?: string) {
    return this.organizationsService.checkSlugAvailability(slug ?? '');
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

