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
import { ClassesService } from './classes.service.js';
import { CreateClassDto } from './dto/create-class.dto.js';
import { UpdateClassDto } from './dto/update-class.dto.js';

@ApiTags('Classes')
@ApiBearerAuth()
@Controller('classes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.TEACHER)
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a class with a generated code' })
  @ApiResponse({ status: 201, description: 'Class created' })
  @ApiResponse({ status: 400, description: 'Invalid data' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Teachers only' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateClassDto) {
    return this.classesService.create(user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List my classes' })
  @ApiResponse({ status: 200, description: 'Classes of the teacher' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Teachers only' })
  findAll(@CurrentUser() user: AuthUser) {
    return this.classesService.findAllByTeacher(user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one of my classes' })
  @ApiResponse({ status: 200, description: 'Class details' })
  @ApiResponse({ status: 400, description: 'Invalid id' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Not your class' })
  @ApiResponse({ status: 404, description: 'Class not found' })
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.classesService.findOneOwned(id, user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update the name or description of a class' })
  @ApiResponse({ status: 200, description: 'Class updated' })
  @ApiResponse({ status: 400, description: 'Invalid data or id' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Not your class' })
  @ApiResponse({ status: 404, description: 'Class not found' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateClassDto,
  ) {
    return this.classesService.update(id, user.userId, dto);
  }

  @Get(':id/members')
  @ApiOperation({ summary: 'List the members of a class' })
  @ApiResponse({ status: 200, description: 'Members with name and email' })
  @ApiResponse({ status: 400, description: 'Invalid id' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Not your class' })
  @ApiResponse({ status: 404, description: 'Class not found' })
  findMembers(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.classesService.findMembers(id, user.userId);
  }
}
