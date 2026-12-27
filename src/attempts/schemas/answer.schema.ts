import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema()
export class Answer {
  @Prop({ type: Types.ObjectId, required: true })
  question: Types.ObjectId;

  @Prop({ type: [Types.ObjectId], default: [] })
  selectedChoices: Types.ObjectId[];

  @Prop({ type: String })
  textAnswer?: string;

  @Prop({ type: Number })
  pointsAwarded?: number;

  @Prop({ type: String })
  teacherComment?: string;
}

export const AnswerSchema = SchemaFactory.createForClass(Answer);
