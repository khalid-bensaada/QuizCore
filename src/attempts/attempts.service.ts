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
import { GradeAnswerDto } from './dto/grade-answer.dto.js';
import { ListAttemptsQueryDto } from './dto/list-attempts-query.dto.js';
import { AnswerDto, SubmitAttemptDto } from './dto/submit-attempt.dto.js';
import { Attempt } from './schemas/attempt.schema.js';
import type { AttemptDocument } from './schemas/attempt.schema.js';
import type { Answer } from './schemas/answer.schema.js';

type QuizQuestion = QuizDocument['questions'][number];

interface ChoiceWithId {
  _id: Types.ObjectId;
  isCorrect: boolean;
}

interface ChoiceView {
  _id: Types.ObjectId;
  text: string;
}

interface PopulatedQuiz {
  _id: Types.ObjectId;
  title: string;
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

  async findForTeacher(teacherId: string, filters: ListAttemptsQueryDto) {
    const quizzes = await this.quizzesService.findAllByTeacher(teacherId);
    let quizIds = quizzes.map((quiz) => quiz._id);

    if (filters.quizId) {
      const owned = quizIds.some((id) => id.toString() === filters.quizId);

      if (!owned) {
        throw new ForbiddenException('You do not own this quiz');
      }

      quizIds = [new Types.ObjectId(filters.quizId)];
    }

    return this.attemptModel
      .find({
        quiz: { $in: quizIds },
        ...(filters.status ? { status: filters.status } : {}),
      })
      .sort({ submittedAt: -1 })
      .populate('learner', 'name email')
      .populate('quiz', 'title')
      .exec();
  }

  async findOneForTeacher(attemptId: string, teacherId: string) {
    const attempt = await this.findAttemptOrThrow(attemptId);

    await this.quizzesService.findOneOwned(attempt.quiz.toString(), teacherId);

    return attempt.populate([
      { path: 'learner', select: 'name email' },
      { path: 'quiz', select: 'title' },
    ]);
  }

  async gradeAnswer(
    attemptId: string,
    questionId: string,
    teacherId: string,
    dto: GradeAnswerDto,
  ) {
    const attempt = await this.findAttemptOrThrow(attemptId);

    const quiz = await this.quizzesService.findOneOwned(
      attempt.quiz.toString(),
      teacherId,
    );

    if (attempt.status !== AttemptStatus.PENDING_CORRECTION) {
      throw new ConflictException('Correction is already finished');
    }

    const question = quiz.questions.id(questionId);

    if (!question) {
      throw new NotFoundException('Question not found');
    }

    if (question.type !== QuestionType.EXPLAIN) {
      throw new BadRequestException('Only EXPLAIN questions can be graded');
    }

    if (dto.points > question.points) {
      throw new BadRequestException('Points exceed the question maximum');
    }

    const answer = attempt.answers.find(
      (item) => item.question.toString() === questionId,
    );

    if (!answer) {
      throw new NotFoundException('Answer not found');
    }

    answer.pointsAwarded = dto.points;
    answer.teacherComment = dto.comment;
    attempt.markModified('answers');

    const allGraded = attempt.answers.every(
      (item) => typeof item.pointsAwarded === 'number',
    );

    if (allGraded) {
      const { totalScore, percentage } = this.gradingService.computeFinal(
        attempt.answers,
        attempt.maxScore,
      );

      attempt.totalScore = totalScore;
      attempt.percentage = percentage;
      attempt.status = AttemptStatus.GRADED;
    }

    return attempt.save();
  }

  async findMyResults(learnerId: string) {
    const attempts = await this.attemptModel
      .find({
        learner: new Types.ObjectId(learnerId),
        status: AttemptStatus.GRADED,
      })
      .sort({ submittedAt: -1 })
      .populate('quiz', 'title')
      .exec();

    return attempts.map((attempt) => {
      const quiz = attempt.quiz as unknown as PopulatedQuiz;

      return {
        attemptId: attempt._id,
        quizId: quiz._id,
        quizTitle: quiz.title,
        totalScore: attempt.totalScore,
        maxScore: attempt.maxScore,
        percentage: attempt.percentage,
        submittedAt: attempt.submittedAt,
      };
    });
  }

  async findMyResult(attemptId: string, learnerId: string) {
    const attempt = await this.findAttemptOrThrow(attemptId);

    if (attempt.learner.toString() !== learnerId) {
      throw new ForbiddenException('This attempt is not yours');
    }

    if (attempt.status !== AttemptStatus.GRADED) {
      throw new ConflictException('Waiting for correction');
    }

    const quiz = await this.quizzesService.findById(attempt.quiz.toString());

    const answers = attempt.answers.map((answer) => {
      const question = quiz.questions.id(answer.question);
      const choices = (question?.choices ?? []) as unknown as ChoiceView[];
      const selectedIds = answer.selectedChoices.map((id) => id.toString());

      return {
        questionId: answer.question,
        type: question?.type,
        statement: question?.statement,
        maxPoints: question?.points,
        pointsAwarded: answer.pointsAwarded,
        teacherComment: answer.teacherComment,
        textAnswer: answer.textAnswer,
        selectedChoices: choices
          .filter((choice) => selectedIds.includes(choice._id.toString()))
          .map((choice) => choice.text),
      };
    });

    return {
      attemptId: attempt._id,
      quizId: quiz._id,
      quizTitle: quiz.title,
      status: attempt.status,
      totalScore: attempt.totalScore,
      maxScore: attempt.maxScore,
      percentage: attempt.percentage,
      submittedAt: attempt.submittedAt,
      answers,
    };
  }

  private async findAttemptOrThrow(attemptId: string) {
    const attempt = await this.attemptModel.findById(attemptId).exec();

    if (!attempt) {
      throw new NotFoundException('Attempt not found');
    }

    return attempt;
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
