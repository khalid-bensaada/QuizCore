import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema()
export class Choice {
  @Prop({ type: String, required: true, trim: true })
  text: string;

  @Prop({ type: Boolean, default: false })
  isCorrect: boolean;
}

export const ChoiceSchema = SchemaFactory.createForClass(Choice);
