import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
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
import { SubmitAttemptDto } from './dto/submit-attempt.dto.js';

@ApiTags('Attempts')
@ApiBearerAuth()
@Controller('attempts')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.LEARNER)
export class AttemptsController {
  constructor(private readonly attemptsService: AttemptsService) {}

  @Get('me')
  @ApiOperation({ summary: 'List my graded results' })
  @ApiResponse({ status: 200, description: 'Graded attempts only' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Learners only' })
  findMyResults(@CurrentUser() user: AuthUser) {
    return this.attemptsService.findMyResults(user.userId);
  }

  @Get('me/:id')
  @ApiOperation({ summary: 'Get the details of one of my graded results' })
  @ApiResponse({ status: 200, description: 'Result with answers and comments' })
  @ApiResponse({ status: 400, description: 'Invalid id' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({
    status: 403,
    description: 'Learners only or not your attempt',
  })
  @ApiResponse({ status: 404, description: 'Attempt not found' })
  @ApiResponse({ status: 409, description: 'Waiting for correction' })
  findMyResult(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.attemptsService.findMyResult(id, user.userId);
  }

  @Post()
  @ApiOperation({ summary: 'Submit my single attempt for a published quiz' })
  @ApiResponse({
    status: 201,
    description: 'Returns attemptId, status and submittedAt',
  })
  @ApiResponse({ status: 400, description: 'Incomplete or invalid answers' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({
    status: 403,
    description: 'Learners only or not a member of the class',
  })
  @ApiResponse({ status: 404, description: 'Quiz not found' })
  @ApiResponse({
    status: 409,
    description: 'Quiz closed or attempt already submitted',
  })
  submit(@CurrentUser() user: AuthUser, @Body() dto: SubmitAttemptDto) {
    return this.attemptsService.submit(user.userId, dto);
  }
}
