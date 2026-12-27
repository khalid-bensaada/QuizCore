import { Types } from 'mongoose';
import { QuestionType } from '../../common/enums/question-type.enum.js';
import { QuizStatus } from '../../common/enums/quiz-status.enum.js';

interface ChoiceSource {
  _id?: Types.ObjectId;
  text: string;
}

interface QuestionSource {
  _id?: Types.ObjectId;
  type: QuestionType;
  statement: string;
  points: number;
  singleChoice?: boolean;
  choices: ChoiceSource[];
}

interface QuizSource {
  _id: Types.ObjectId;
  title: string;
  description?: string;
  status: QuizStatus;
  class: Types.ObjectId;
  questions: QuestionSource[];
}

export function toLearnerView(quiz: QuizSource) {
  return {
    _id: quiz._id,
    title: quiz.title,
    description: quiz.description,
    status: quiz.status,
    class: quiz.class,
    questions: quiz.questions.map((question) => ({
      _id: question._id,
      type: question.type,
      statement: question.statement,
      points: question.points,
      singleChoice: question.singleChoice,
      choices: question.choices.map((choice) => ({
        _id: choice._id,
        text: choice.text,
      })),
    })),
  };
}
