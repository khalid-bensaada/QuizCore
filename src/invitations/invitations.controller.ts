import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Role } from '../common/enums/role.enum.js';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { CreateInvitationDto } from './dto/create-invitation.dto.js';
import { InvitationsService } from './invitations.service.js';

@Controller('invitations')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Post()
  @Roles(Role.TEACHER)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateInvitationDto) {
    return this.invitationsService.create(user.userId, dto);
  }

  @Get('sent')
  @Roles(Role.TEACHER)
  findSent(@CurrentUser() user: AuthUser) {
    return this.invitationsService.findSentByTeacher(user.userId);
  }

  @Get('me')
  @Roles(Role.LEARNER)
  findMine(@CurrentUser() user: AuthUser) {
    return this.invitationsService.findMine(user.userId);
  }

  @Patch(':id/accept')
  @Roles(Role.LEARNER)
  accept(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.invitationsService.accept(id, user.userId);
  }

  @Patch(':id/decline')
  @Roles(Role.LEARNER)
  decline(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.invitationsService.decline(id, user.userId);
  }
}
