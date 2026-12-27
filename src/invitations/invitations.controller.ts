import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '../common/enums/role.enum.js';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { CreateInvitationDto } from './dto/create-invitation.dto.js';
import { InvitationsService } from './invitations.service.js';

@ApiTags('Invitations')
@ApiBearerAuth()
@Controller('invitations')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Post()
  @Roles(Role.TEACHER)
  @ApiOperation({ summary: 'Invite a learner to one of my classes' })
  @ApiResponse({ status: 201, description: 'Invitation created as PENDING' })
  @ApiResponse({
    status: 400,
    description: 'Invalid data or user is not a learner',
  })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Teachers only or not your class' })
  @ApiResponse({ status: 404, description: 'Class or user not found' })
  @ApiResponse({
    status: 409,
    description: 'Already a member or already invited',
  })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateInvitationDto) {
    return this.invitationsService.create(user.userId, dto);
  }

  @Get('sent')
  @Roles(Role.TEACHER)
  @ApiOperation({ summary: 'List invitations sent for my classes' })
  @ApiResponse({ status: 200, description: 'Invitations with their status' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Teachers only' })
  findSent(@CurrentUser() user: AuthUser) {
    return this.invitationsService.findSentByTeacher(user.userId);
  }

  @Get('me')
  @Roles(Role.LEARNER)
  @ApiOperation({ summary: 'List my invitations' })
  @ApiResponse({ status: 200, description: 'Invitations of the learner' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Learners only' })
  findMine(@CurrentUser() user: AuthUser) {
    return this.invitationsService.findMine(user.userId);
  }

  @Patch(':id/accept')
  @Roles(Role.LEARNER)
  @ApiOperation({ summary: 'Accept an invitation' })
  @ApiResponse({ status: 200, description: 'Invitation accepted' })
  @ApiResponse({ status: 400, description: 'Invalid id' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({
    status: 403,
    description: 'Learners only or not your invitation',
  })
  @ApiResponse({ status: 404, description: 'Invitation not found' })
  @ApiResponse({ status: 409, description: 'Invitation already answered' })
  accept(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.invitationsService.accept(id, user.userId);
  }

  @Patch(':id/decline')
  @Roles(Role.LEARNER)
  @ApiOperation({ summary: 'Decline an invitation' })
  @ApiResponse({ status: 200, description: 'Invitation declined' })
  @ApiResponse({ status: 400, description: 'Invalid id' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({
    status: 403,
    description: 'Learners only or not your invitation',
  })
  @ApiResponse({ status: 404, description: 'Invitation not found' })
  @ApiResponse({ status: 409, description: 'Invitation already answered' })
  decline(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.invitationsService.decline(id, user.userId);
  }
}
