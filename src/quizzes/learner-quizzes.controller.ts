import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { Role } from '../common/enums/role.enum.js';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { QuizzesService } from './quizzes.service.js';

@Controller('learner/quizzes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.LEARNER)
export class LearnerQuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.quizzesService.findPublishedForLearner(user.userId);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.quizzesService.findPublishedOneForLearner(id, user.userId);
  }
}
