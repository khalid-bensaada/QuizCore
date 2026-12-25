import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { QuizStatus } from '../../common/enums/quiz-status.enum.js';
import { Question, QuestionSchema } from './question.schema.js';

export type QuizDocument = HydratedDocument<Quiz>;

@Schema({ timestamps: true })
export class Quiz {
  @Prop({ type: String, required: true, trim: true })
  title: string;

  @Prop({ type: String, trim: true })
  description?: string;

  @Prop({
    type: String,
    enum: Object.values(QuizStatus),
    default: QuizStatus.DRAFT,
  })
  status: QuizStatus;

  @Prop({ type: Types.ObjectId, ref: 'Class', required: true })
  class: Types.ObjectId;

  @Prop({ type: [QuestionSchema], default: [] })
  questions: Types.DocumentArray<Question>;
}

export const QuizSchema = SchemaFactory.createForClass(Quiz);
