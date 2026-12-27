import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { Role } from '../common/enums/role.enum.js';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { AttemptsService } from './attempts.service.js';
import { SubmitAttemptDto } from './dto/submit-attempt.dto.js';

@Controller('attempts')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.LEARNER)
export class AttemptsController {
  constructor(private readonly attemptsService: AttemptsService) {}

  @Get('me')
  findMyResults(@CurrentUser() user: AuthUser) {
    return this.attemptsService.findMyResults(user.userId);
  }

  @Get('me/:id')
  findMyResult(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.attemptsService.findMyResult(id, user.userId);
  }

  @Post()
  submit(@CurrentUser() user: AuthUser, @Body() dto: SubmitAttemptDto) {
    return this.attemptsService.submit(user.userId, dto);
  }
}
