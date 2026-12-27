import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '../common/enums/role.enum.js';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { AttemptsService } from './attempts.service.js';
import { GradeAnswerDto } from './dto/grade-answer.dto.js';
import { ListAttemptsQueryDto } from './dto/list-attempts-query.dto.js';

@Controller('teacher/attempts')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.TEACHER)
export class TeacherAttemptsController {
  constructor(private readonly attemptsService: AttemptsService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: ListAttemptsQueryDto) {
    return this.attemptsService.findForTeacher(user.userId, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.attemptsService.findOneForTeacher(id, user.userId);
  }

  @Patch(':attemptId/answers/:questionId')
  gradeAnswer(
    @CurrentUser() user: AuthUser,
    @Param('attemptId', ParseObjectIdPipe) attemptId: string,
    @Param('questionId', ParseObjectIdPipe) questionId: string,
    @Body() dto: GradeAnswerDto,
  ) {
    return this.attemptsService.gradeAnswer(
      attemptId,
      questionId,
      user.userId,
      dto,
    );
  }
}
