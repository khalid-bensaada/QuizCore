import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { AttemptStatus } from '../../common/enums/attempt-status.enum.js';
import { Answer, AnswerSchema } from './answer.schema.js';

export type AttemptDocument = HydratedDocument<Attempt>;

@Schema({ timestamps: true })
export class Attempt {
  @Prop({ type: Types.ObjectId, ref: 'Quiz', required: true })
  quiz: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  learner: Types.ObjectId;

  @Prop({ type: [AnswerSchema], default: [] })
  answers: Answer[];

  @Prop({
    type: String,
    enum: Object.values(AttemptStatus),
    required: true,
  })
  status: AttemptStatus;

  @Prop({ type: Number })
  totalScore?: number;

  @Prop({ type: Number, required: true })
  maxScore: number;

  @Prop({ type: Number })
  percentage?: number;

  @Prop({ type: Date, required: true })
  submittedAt: Date;
}

export const AttemptSchema = SchemaFactory.createForClass(Attempt);

AttemptSchema.index({ quiz: 1, learner: 1 }, { unique: true });
