import { Injectable } from '@nestjs/common';

interface GradableChoice {
  _id: { toString(): string };
  isCorrect: boolean;
}

interface GradableQuestion {
  points: number;
  choices: GradableChoice[];
}

interface ScoredAnswer {
  pointsAwarded?: number;
}

@Injectable()
export class GradingService {
  gradeMcq(question: GradableQuestion, selectedIds: string[]): number {
    const correctIds = new Set(
      question.choices
        .filter((choice) => choice.isCorrect)
        .map((choice) => choice._id.toString()),
    );
    const selected = new Set(selectedIds);

    if (selected.size !== correctIds.size) {
      return 0;
    }

    for (const id of selected) {
      if (!correctIds.has(id)) {
        return 0;
      }
    }

    return question.points;
  }

  computeFinal(answers: ScoredAnswer[], maxScore: number) {
    const totalScore = answers.reduce(
      (sum, answer) => sum + (answer.pointsAwarded ?? 0),
      0,
    );

    const percentage =
      maxScore > 0 ? Math.round((totalScore / maxScore) * 10000) / 100 : 0;

    return { totalScore, percentage };
  }
}
