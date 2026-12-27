import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { QuizStatus } from '../common/enums/quiz-status.enum.js';
import { ClassesService } from '../classes/classes.service.js';
import { CreateQuizDto } from './dto/create-quiz.dto.js';
import { QuestionDto } from './dto/question.dto.js';
import { UpdateQuizDto } from './dto/update-quiz.dto.js';
import { Quiz } from './schemas/quiz.schema.js';
import type { QuizDocument } from './schemas/quiz.schema.js';
import { assertValidQuestion } from './utils/assert-valid-question.js';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { toLearnerView } from './utils/to-learner-view.js';

@Injectable()
export class QuizzesService {
  constructor(
    @InjectModel(Quiz.name) private readonly quizModel: Model<QuizDocument>,
    private readonly classesService: ClassesService,
  ) {}

  private assertDraft(quiz: QuizDocument) {
    if (quiz.status !== QuizStatus.DRAFT) {
      throw new ConflictException('Quiz is not in draft status');
    }
  }

  async findOneOwned(quizId: string, teacherId: string) {
    const quiz = await this.quizModel.findById(quizId).exec();

    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }

    await this.classesService.findOneOwned(quiz.class.toString(), teacherId);

    return quiz;
  }

  async create(teacherId: string, dto: CreateQuizDto) {
    await this.classesService.findOneOwned(dto.classId, teacherId);

    return this.quizModel.create({
      title: dto.title,
      description: dto.description,
      class: new Types.ObjectId(dto.classId),
      status: QuizStatus.DRAFT,
    });
  }

  async findAllByTeacher(teacherId: string, classId?: string) {
    if (classId) {
      await this.classesService.findOneOwned(classId, teacherId);

      return this.quizModel.find({ class: new Types.ObjectId(classId) }).exec();
    }

    const classes = await this.classesService.findAllByTeacher(teacherId);
    const classIds = classes.map((item) => item._id);

    return this.quizModel.find({ class: { $in: classIds } }).exec();
  }

  async update(quizId: string, teacherId: string, dto: UpdateQuizDto) {
    const quiz = await this.findOneOwned(quizId, teacherId);
    this.assertDraft(quiz);

    Object.assign(quiz, dto);

    return quiz.save();
  }

  async addQuestion(quizId: string, teacherId: string, dto: QuestionDto) {
    const quiz = await this.findOneOwned(quizId, teacherId);
    this.assertDraft(quiz);
    assertValidQuestion(dto);

    quiz.questions.push({ ...dto, choices: dto.choices ?? [] });

    return quiz.save();
  }

  async updateQuestion(
    quizId: string,
    questionId: string,
    teacherId: string,
    dto: QuestionDto,
  ) {
    const quiz = await this.findOneOwned(quizId, teacherId);
    this.assertDraft(quiz);
    assertValidQuestion(dto);

    const question = quiz.questions.id(questionId);

    if (!question) {
      throw new NotFoundException('Question not found');
    }

    question.set({
      type: dto.type,
      statement: dto.statement,
      points: dto.points,
      singleChoice: dto.singleChoice,
      choices: dto.choices ?? [],
      correctionGuidelines: dto.correctionGuidelines,
    });

    return quiz.save();
  }

  async removeQuestion(quizId: string, questionId: string, teacherId: string) {
    const quiz = await this.findOneOwned(quizId, teacherId);
    this.assertDraft(quiz);

    const question = quiz.questions.id(questionId);

    if (!question) {
      throw new NotFoundException('Question not found');
    }

    quiz.questions.pull(question._id);

    return quiz.save();
  }

  async publish(quizId: string, teacherId: string) {
    const quiz = await this.findOneOwned(quizId, teacherId);
    this.assertDraft(quiz);

    if (quiz.questions.length === 0) {
      throw new BadRequestException('Quiz needs at least one question');
    }

    quiz.status = QuizStatus.PUBLISHED;

    return quiz.save();
  }

  async close(quizId: string, teacherId: string) {
    const quiz = await this.findOneOwned(quizId, teacherId);

    if (quiz.status !== QuizStatus.PUBLISHED) {
      throw new ConflictException('Quiz is not published');
    }

    quiz.status = QuizStatus.CLOSED;

    return quiz.save();
  }

  async findById(quizId: string) {
    const quiz = await this.quizModel.findById(quizId).exec();

    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }

    return quiz;
  }

  async findPublishedForLearner(learnerId: string) {
    const classes = await this.classesService.findAllByMember(learnerId);
    const classIds = classes.map((item) => item._id);

    const quizzes = await this.quizModel
      .find({ class: { $in: classIds }, status: QuizStatus.PUBLISHED })
      .exec();

    return quizzes.map((quiz) => toLearnerView(quiz));
  }

  async findPublishedOneForLearner(quizId: string, learnerId: string) {
    const quiz = await this.findById(quizId);

    if (quiz.status !== QuizStatus.PUBLISHED) {
      throw new NotFoundException('Quiz not found');
    }

    const isMember = await this.classesService.isMember(
      quiz.class.toString(),
      learnerId,
    );

    if (!isMember) {
      throw new ForbiddenException('You are not a member of this class');
    }

    return toLearnerView(quiz);
  }
}
