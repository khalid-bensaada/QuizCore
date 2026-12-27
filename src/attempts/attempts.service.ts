import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AttemptStatus } from '../common/enums/attempt-status.enum.js';
import { QuestionType } from '../common/enums/question-type.enum.js';
import { QuizStatus } from '../common/enums/quiz-status.enum.js';
import { ClassesService } from '../classes/classes.service.js';
import { GradingService } from '../grading/grading.service.js';
import { QuizzesService } from '../quizzes/quizzes.service.js';
import type { QuizDocument } from '../quizzes/schemas/quiz.schema.js';
import { AnswerDto, SubmitAttemptDto } from './dto/submit-attempt.dto.js';
import { Attempt } from './schemas/attempt.schema.js';
import type { AttemptDocument } from './schemas/attempt.schema.js';
import type { Answer } from './schemas/answer.schema.js';

type QuizQuestion = QuizDocument['questions'][number];

interface ChoiceWithId {
  _id: Types.ObjectId;
  isCorrect: boolean;
}

@Injectable()
export class AttemptsService {
  constructor(
    @InjectModel(Attempt.name)
    private readonly attemptModel: Model<AttemptDocument>,
    private readonly quizzesService: QuizzesService,
    private readonly classesService: ClassesService,
    private readonly gradingService: GradingService,
  ) {}

  async submit(learnerId: string, dto: SubmitAttemptDto) {
    const quiz = await this.quizzesService.findById(dto.quizId);

    if (quiz.status === QuizStatus.DRAFT) {
      throw new NotFoundException('Quiz not found');
    }

    if (quiz.status === QuizStatus.CLOSED) {
      throw new ConflictException('Quiz is closed');
    }

    const isMember = await this.classesService.isMember(
      quiz.class.toString(),
      learnerId,
    );

    if (!isMember) {
      throw new ForbiddenException('You are not a member of this class');
    }

    const learnerObjectId = new Types.ObjectId(learnerId);

    const existing = await this.attemptModel.exists({
      quiz: quiz._id,
      learner: learnerObjectId,
    });

    if (existing) {
      throw new ConflictException('Attempt already submitted');
    }

    const answers = this.buildAnswers(quiz, dto.answers);

    const maxScore = quiz.questions.reduce(
      (sum, question) => sum + question.points,
      0,
    );

    const hasExplain = quiz.questions.some(
      (question) => question.type === QuestionType.EXPLAIN,
    );

    const base = {
      quiz: quiz._id,
      learner: learnerObjectId,
      answers,
      maxScore,
      submittedAt: new Date(),
    };

    try {
      const attempt = hasExplain
        ? await this.attemptModel.create({
            ...base,
            status: AttemptStatus.PENDING_CORRECTION,
          })
        : await this.attemptModel.create({
            ...base,
            status: AttemptStatus.GRADED,
            ...this.gradingService.computeFinal(answers, maxScore),
          });

      return {
        attemptId: attempt._id,
        status: attempt.status,
        submittedAt: attempt.submittedAt,
      };
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('Attempt already submitted');
      }
      throw error;
    }
  }

  private buildAnswers(quiz: QuizDocument, submitted: AnswerDto[]): Answer[] {
    const byQuestion = new Map<string, AnswerDto>();

    for (const answer of submitted) {
      if (byQuestion.has(answer.questionId)) {
        throw new BadRequestException('Duplicate answer for a question');
      }
      byQuestion.set(answer.questionId, answer);
    }

    if (byQuestion.size !== quiz.questions.length) {
      throw new BadRequestException(
        'Every question must be answered exactly once',
      );
    }

    return quiz.questions.map((question) => {
      const answer = byQuestion.get(question._id.toString());

      if (!answer) {
        throw new BadRequestException(
          'Every question must be answered exactly once',
        );
      }

      return this.buildAnswer(question, answer);
    });
  }

  private buildAnswer(question: QuizQuestion, answer: AnswerDto): Answer {
    if (question.type === QuestionType.EXPLAIN) {
      const text = answer.textAnswer?.trim();

      if (!text) {
        throw new BadRequestException('Text answer is required');
      }

      if (answer.selectedChoiceIds && answer.selectedChoiceIds.length > 0) {
        throw new BadRequestException('Text questions do not accept choices');
      }

      return {
        question: question._id,
        selectedChoices: [],
        textAnswer: text,
      };
    }

    const selected = answer.selectedChoiceIds ?? [];

    if (selected.length === 0) {
      throw new BadRequestException('Select at least one choice');
    }

    if (question.singleChoice && selected.length !== 1) {
      throw new BadRequestException('Select exactly one choice');
    }

    if (new Set(selected).size !== selected.length) {
      throw new BadRequestException('Duplicate choices are not allowed');
    }

    const choices = question.choices as unknown as ChoiceWithId[];
    const validIds = new Set(choices.map((choice) => choice._id.toString()));

    if (selected.some((id) => !validIds.has(id))) {
      throw new BadRequestException('Invalid choice for this question');
    }

    return {
      question: question._id,
      selectedChoices: selected.map((id) => new Types.ObjectId(id)),
      pointsAwarded: this.gradingService.gradeMcq(
        { points: question.points, choices },
        selected,
      ),
    };
  }
}
