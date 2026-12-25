import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { QuestionType } from '../../common/enums/question-type.enum.js';
import { Choice, ChoiceSchema } from './choice.schema.js';

@Schema()
export class Question {
  @Prop({ type: String, enum: Object.values(QuestionType), required: true })
  type: QuestionType;

  @Prop({ type: String, required: true, trim: true })
  statement: string;

  @Prop({ type: Number, required: true, min: 0 })
  points: number;

  @Prop({ type: Boolean })
  singleChoice?: boolean;

  @Prop({ type: [ChoiceSchema], default: [] })
  choices: Choice[];

  @Prop({ type: String, trim: true })
  correctionGuidelines?: string;
}

export const QuestionSchema = SchemaFactory.createForClass(Question);
