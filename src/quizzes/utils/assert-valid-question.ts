import { BadRequestException } from '@nestjs/common';
import { QuestionType } from '../../common/enums/question-type.enum.js';
import { QuestionDto } from '../dto/question.dto.js';

export function assertValidQuestion(dto: QuestionDto): void {
  const choices = dto.choices ?? [];

  if (dto.type === QuestionType.EXPLAIN) {
    if (choices.length > 0) {
      throw new BadRequestException('EXPLAIN questions must not have choices');
    }
    return;
  }

  if (choices.length < 2) {
    throw new BadRequestException('MCQ questions need at least 2 choices');
  }

  const texts = choices.map((choice) => choice.text.trim().toLowerCase());

  if (texts.some((text) => text.length === 0)) {
    throw new BadRequestException('Choice text must not be empty');
  }

  if (new Set(texts).size !== texts.length) {
    throw new BadRequestException('Choices must be unique');
  }

  const correctCount = choices.filter((choice) => choice.isCorrect).length;

  if (correctCount === 0) {
    throw new BadRequestException('At least one choice must be correct');
  }

  if (dto.singleChoice && correctCount !== 1) {
    throw new BadRequestException(
      'Single choice questions need exactly one correct choice',
    );
  }
}
