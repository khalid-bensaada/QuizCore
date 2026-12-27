import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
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
import { CreateQuizDto } from './dto/create-quiz.dto.js';
import { ListQuizzesQueryDto } from './dto/list-quizzes-query.dto.js';
import { QuestionDto } from './dto/question.dto.js';
import { UpdateQuizDto } from './dto/update-quiz.dto.js';
import { QuizzesService } from './quizzes.service.js';

@ApiTags('Quizzes')
@ApiBearerAuth()
@Controller('quizzes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.TEACHER)
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a draft quiz in one of my classes' })
  @ApiResponse({ status: 201, description: 'Quiz created as DRAFT' })
  @ApiResponse({ status: 400, description: 'Invalid data' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Teachers only or not your class' })
  @ApiResponse({ status: 404, description: 'Class not found' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateQuizDto) {
    return this.quizzesService.create(user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List my quizzes, optionally by class' })
  @ApiResponse({ status: 200, description: 'Quizzes of the teacher' })
  @ApiResponse({ status: 400, description: 'Invalid classId' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Teachers only or not your class' })
  @ApiResponse({ status: 404, description: 'Class not found' })
  findAll(@CurrentUser() user: AuthUser, @Query() query: ListQuizzesQueryDto) {
    return this.quizzesService.findAllByTeacher(user.userId, query.classId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a quiz with its answers' })
  @ApiResponse({ status: 200, description: 'Quiz with questions and answers' })
  @ApiResponse({ status: 400, description: 'Invalid id' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Not your quiz' })
  @ApiResponse({ status: 404, description: 'Quiz not found' })
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.quizzesService.findOneOwned(id, user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update the title or description of a draft quiz' })
  @ApiResponse({ status: 200, description: 'Quiz updated' })
  @ApiResponse({ status: 400, description: 'Invalid data or id' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Not your quiz' })
  @ApiResponse({ status: 404, description: 'Quiz not found' })
  @ApiResponse({ status: 409, description: 'Quiz is not a draft' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateQuizDto,
  ) {
    return this.quizzesService.update(id, user.userId, dto);
  }

  @Post(':id/questions')
  @ApiOperation({ summary: 'Add a question to a draft quiz' })
  @ApiResponse({ status: 201, description: 'Question added' })
  @ApiResponse({ status: 400, description: 'Invalid question' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Not your quiz' })
  @ApiResponse({ status: 404, description: 'Quiz not found' })
  @ApiResponse({ status: 409, description: 'Quiz is not a draft' })
  addQuestion(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: QuestionDto,
  ) {
    return this.quizzesService.addQuestion(id, user.userId, dto);
  }

  @Put(':id/questions/:questionId')
  @ApiOperation({ summary: 'Replace a question of a draft quiz' })
  @ApiResponse({ status: 200, description: 'Question replaced' })
  @ApiResponse({ status: 400, description: 'Invalid question or id' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Not your quiz' })
  @ApiResponse({ status: 404, description: 'Quiz or question not found' })
  @ApiResponse({ status: 409, description: 'Quiz is not a draft' })
  updateQuestion(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
    @Param('questionId', ParseObjectIdPipe) questionId: string,
    @Body() dto: QuestionDto,
  ) {
    return this.quizzesService.updateQuestion(id, questionId, user.userId, dto);
  }

  @Delete(':id/questions/:questionId')
  @ApiOperation({ summary: 'Remove a question from a draft quiz' })
  @ApiResponse({ status: 200, description: 'Question removed' })
  @ApiResponse({ status: 400, description: 'Invalid id' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Not your quiz' })
  @ApiResponse({ status: 404, description: 'Quiz or question not found' })
  @ApiResponse({ status: 409, description: 'Quiz is not a draft' })
  removeQuestion(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
    @Param('questionId', ParseObjectIdPipe) questionId: string,
  ) {
    return this.quizzesService.removeQuestion(id, questionId, user.userId);
  }

  @Patch(':id/publish')
  @ApiOperation({ summary: 'Publish a draft quiz' })
  @ApiResponse({ status: 200, description: 'Quiz published' })
  @ApiResponse({
    status: 400,
    description: 'Quiz has no questions or invalid id',
  })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Not your quiz' })
  @ApiResponse({ status: 404, description: 'Quiz not found' })
  @ApiResponse({ status: 409, description: 'Quiz is not a draft' })
  publish(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.quizzesService.publish(id, user.userId);
  }

  @Patch(':id/close')
  @ApiOperation({ summary: 'Close a published quiz' })
  @ApiResponse({ status: 200, description: 'Quiz closed' })
  @ApiResponse({ status: 400, description: 'Invalid id' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Not your quiz' })
  @ApiResponse({ status: 404, description: 'Quiz not found' })
  @ApiResponse({ status: 409, description: 'Quiz is not published' })
  close(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.quizzesService.close(id, user.userId);
  }
}
