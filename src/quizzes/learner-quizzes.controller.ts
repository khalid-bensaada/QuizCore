import { Controller, Get, Param, UseGuards } from '@nestjs/common';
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
import { QuizzesService } from './quizzes.service.js';

@ApiTags('Learner Quizzes')
@ApiBearerAuth()
@Controller('learner/quizzes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.LEARNER)
export class LearnerQuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @Get()
  @ApiOperation({
    summary: 'List published quizzes of my classes, without answers',
  })
  @ApiResponse({ status: 200, description: 'Published quizzes' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Learners only' })
  findAll(@CurrentUser() user: AuthUser) {
    return this.quizzesService.findPublishedForLearner(user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a published quiz without answers' })
  @ApiResponse({ status: 200, description: 'Quiz without correct answers' })
  @ApiResponse({ status: 400, description: 'Invalid id' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({
    status: 403,
    description: 'Learners only or not a member of the class',
  })
  @ApiResponse({ status: 404, description: 'Quiz not found or not published' })
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.quizzesService.findPublishedOneForLearner(id, user.userId);
  }
}
