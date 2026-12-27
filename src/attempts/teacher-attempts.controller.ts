import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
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
import { AttemptsService } from './attempts.service.js';
import { GradeAnswerDto } from './dto/grade-answer.dto.js';
import { ListAttemptsQueryDto } from './dto/list-attempts-query.dto.js';

@ApiTags('Teacher Attempts')
@ApiBearerAuth()
@Controller('teacher/attempts')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.TEACHER)
export class TeacherAttemptsController {
  constructor(private readonly attemptsService: AttemptsService) {}

  @Get()
  @ApiOperation({ summary: 'List attempts of my quizzes' })
  @ApiResponse({ status: 200, description: 'Attempts with learner and quiz' })
  @ApiResponse({ status: 400, description: 'Invalid filter' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Teachers only or not your quiz' })
  findAll(@CurrentUser() user: AuthUser, @Query() query: ListAttemptsQueryDto) {
    return this.attemptsService.findForTeacher(user.userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one attempt of my quizzes' })
  @ApiResponse({ status: 200, description: 'Attempt details' })
  @ApiResponse({ status: 400, description: 'Invalid id' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Not your quiz' })
  @ApiResponse({ status: 404, description: 'Attempt not found' })
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.attemptsService.findOneForTeacher(id, user.userId);
  }

  @Patch(':attemptId/answers/:questionId')
  @ApiOperation({ summary: 'Grade an EXPLAIN answer' })
  @ApiResponse({
    status: 200,
    description: 'Answer graded, attempt completed when all graded',
  })
  @ApiResponse({
    status: 400,
    description: 'Not an EXPLAIN question, points too high or invalid data',
  })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Not your quiz' })
  @ApiResponse({
    status: 404,
    description: 'Attempt, question or answer not found',
  })
  @ApiResponse({ status: 409, description: 'Correction is already finished' })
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
