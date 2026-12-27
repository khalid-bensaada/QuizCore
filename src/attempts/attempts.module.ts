import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ClassesModule } from '../classes/classes.module.js';
import { GradingModule } from '../grading/grading.module.js';
import { QuizzesModule } from '../quizzes/quizzes.module.js';
import { AttemptsController } from './attempts.controller.js';
import { AttemptsService } from './attempts.service.js';
import { Attempt, AttemptSchema } from './schemas/attempt.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Attempt.name, schema: AttemptSchema }]),
    QuizzesModule,
    ClassesModule,
    GradingModule,
  ],
  controllers: [AttemptsController],
  providers: [AttemptsService],
})
export class AttemptsModule {}
