import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { AuthService } from './auth/auth.service.js';
import { ClassesService } from './classes/classes.service.js';
import { QuestionType } from './common/enums/question-type.enum.js';
import { Role } from './common/enums/role.enum.js';
import { InvitationsService } from './invitations/invitations.service.js';
import { QuizzesService } from './quizzes/quizzes.service.js';
import { UsersService } from './users/users.service.js';

const PASSWORD = 'Password123!';
const TEACHER_EMAIL = 'teacher@quizcore.dev';
const LEARNER_A_EMAIL = 'learner.a@quizcore.dev';
const LEARNER_B_EMAIL = 'learner.b@quizcore.dev';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  try {
    const authService = app.get(AuthService);
    const usersService = app.get(UsersService);
    const classesService = app.get(ClassesService);
    const invitationsService = app.get(InvitationsService);
    const quizzesService = app.get(QuizzesService);

    const existing = await usersService.findByEmail(TEACHER_EMAIL);

    if (existing) {
      console.log('Already initialized');
      return;
    }

    const teacher = await authService.register({
      name: 'Demo Teacher',
      email: TEACHER_EMAIL,
      password: PASSWORD,
      role: Role.TEACHER,
    });

    const learnerA = await authService.register({
      name: 'Learner A',
      email: LEARNER_A_EMAIL,
      password: PASSWORD,
      role: Role.LEARNER,
    });

    const learnerB = await authService.register({
      name: 'Learner B',
      email: LEARNER_B_EMAIL,
      password: PASSWORD,
      role: Role.LEARNER,
    });

    const teacherId = teacher._id.toString();
    const learnerAId = learnerA._id.toString();

    const demoClass = await classesService.create(teacherId, {
      name: 'Demo Class',
      description: 'Class created by the seed script',
    });
    const classId = demoClass._id.toString();

    const invitationA = await invitationsService.create(teacherId, {
      classId,
      email: LEARNER_A_EMAIL,
    });

    await invitationsService.create(teacherId, {
      classId,
      email: LEARNER_B_EMAIL,
    });

    await invitationsService.accept(invitationA._id.toString(), learnerAId);

    const quiz = await quizzesService.create(teacherId, {
      classId,
      title: 'Demo Mixed Quiz',
      description: 'One single choice, one multiple choice and one explain',
    });
    const quizId = quiz._id.toString();

    await quizzesService.addQuestion(quizId, teacherId, {
      type: QuestionType.MCQ,
      statement: 'What is 2 + 2?',
      points: 2,
      singleChoice: true,
      choices: [
        { text: '3', isCorrect: false },
        { text: '4', isCorrect: true },
        { text: '5', isCorrect: false },
      ],
    });

    await quizzesService.addQuestion(quizId, teacherId, {
      type: QuestionType.MCQ,
      statement: 'Which numbers are even?',
      points: 3,
      singleChoice: false,
      choices: [
        { text: '1', isCorrect: false },
        { text: '2', isCorrect: true },
        { text: '3', isCorrect: false },
        { text: '4', isCorrect: true },
      ],
    });

    await quizzesService.addQuestion(quizId, teacherId, {
      type: QuestionType.EXPLAIN,
      statement: 'Explain what a closure is in JavaScript',
      points: 5,
      correctionGuidelines: 'The answer must mention access to the outer scope',
    });

    await quizzesService.publish(quizId, teacherId);

    console.log('Seed completed');
    console.log('Password for all accounts:', PASSWORD);
    console.log('Teacher:', TEACHER_EMAIL);
    console.log('Learner A (member):', LEARNER_A_EMAIL);
    console.log('Learner B (invitation pending):', LEARNER_B_EMAIL);
    console.log('Class id:', classId);
    console.log('Quiz id:', quizId);
  } finally {
    await app.close();
  }
}

await seed();
