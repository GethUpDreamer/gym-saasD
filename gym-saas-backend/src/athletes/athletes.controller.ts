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
  Put,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../users/enums/user-role.enum';
import { AthletesService } from './athletes.service';
import { CreateAthleteDto } from './dto/create-athlete.dto';
import { UpdateAthleteDto } from './dto/update-athlete.dto';
import { UpdateAthleteProfileDto } from './dto/athlete-profile.dto';

@Controller('athletes')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AthletesController {
  constructor(private readonly athletesService: AthletesService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.COACH)
  create(@CurrentUser() user: User, @Body() dto: CreateAthleteDto) {
    return this.athletesService.create(user.organizationId, dto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  findAll(@CurrentUser() user: User) {
    return this.athletesService.findAll(user.organizationId);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  findOne(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.athletesService.findOne(user.organizationId, id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.COACH)
  update(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAthleteDto,
  ) {
    return this.athletesService.update(user.organizationId, id, dto);
  }

  /**
   * Full profile update (personal + fitness + medical).
   * Designed for the athlete profile screen.
   */
  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.COACH)
  updateProfile(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAthleteProfileDto,
  ) {
    return this.athletesService.update(user.organizationId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.ADMIN, UserRole.COACH)
  async remove(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.athletesService.remove(user.organizationId, id);
  }
}
