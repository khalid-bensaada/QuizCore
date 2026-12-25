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

@Controller('quizzes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.TEACHER)
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateQuizDto) {
    return this.quizzesService.create(user.userId, dto);
  }

  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: ListQuizzesQueryDto) {
    return this.quizzesService.findAllByTeacher(user.userId, query.classId);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.quizzesService.findOneOwned(id, user.userId);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateQuizDto,
  ) {
    return this.quizzesService.update(id, user.userId, dto);
  }

  @Post(':id/questions')
  addQuestion(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: QuestionDto,
  ) {
    return this.quizzesService.addQuestion(id, user.userId, dto);
  }

  @Put(':id/questions/:questionId')
  updateQuestion(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
    @Param('questionId', ParseObjectIdPipe) questionId: string,
    @Body() dto: QuestionDto,
  ) {
    return this.quizzesService.updateQuestion(id, questionId, user.userId, dto);
  }

  @Delete(':id/questions/:questionId')
  removeQuestion(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
    @Param('questionId', ParseObjectIdPipe) questionId: string,
  ) {
    return this.quizzesService.removeQuestion(id, questionId, user.userId);
  }

  @Patch(':id/publish')
  publish(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.quizzesService.publish(id, user.userId);
  }

  @Patch(':id/close')
  close(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.quizzesService.close(id, user.userId);
  }
}
