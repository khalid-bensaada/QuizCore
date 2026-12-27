import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomInt } from 'crypto';
import { Model, Types } from 'mongoose';
import { Class } from './schemas/class.schema.js';
import type { ClassDocument } from './schemas/class.schema.js';
import { CreateClassDto } from './dto/create-class.dto.js';
import { UpdateClassDto } from './dto/update-class.dto.js';

const CODE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const CODE_LENGTH = 6;
const MAX_ATTEMPTS = 5;

@Injectable()
export class ClassesService {
  constructor(
    @InjectModel(Class.name) private readonly classModel: Model<ClassDocument>,
  ) {}

  private generateCode() {
    return Array.from(
      { length: CODE_LENGTH },
      () => CODE_CHARS[randomInt(CODE_CHARS.length)],
    ).join('');
  }

  async create(teacherId: string, dto: CreateClassDto) {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      try {
        return await this.classModel.create({
          ...dto,
          teacher: new Types.ObjectId(teacherId),
          code: this.generateCode(),
        });
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) {
          throw error;
        }
      }
    }
    throw new ConflictException('Could not generate a unique code');
  }

  async findAllByTeacher(teacherId: string) {
    return this.classModel
      .find({ teacher: new Types.ObjectId(teacherId) })
      .exec();
  }

  async findOneOwned(classId: string, teacherId: string) {
    const found = await this.classModel.findById(classId).exec();

    if (!found) {
      throw new NotFoundException('Class not found');
    }

    if (found.teacher.toString() !== teacherId) {
      throw new ForbiddenException('You do not own this class');
    }

    return found;
  }

  async update(classId: string, teacherId: string, dto: UpdateClassDto) {
    const found = await this.findOneOwned(classId, teacherId);
    Object.assign(found, dto);
    return found.save();
  }

  async findMembers(classId: string, teacherId: string) {
    const found = await this.findOneOwned(classId, teacherId);
    await found.populate('members', 'name email');
    return found.members;
  }

  async addMember(classId: string, learnerId: string) {
    return this.classModel
      .findByIdAndUpdate(
        classId,
        { $addToSet: { members: new Types.ObjectId(learnerId) } },
        { new: true },
      )
      .exec();
  }

  async isMember(classId: string, userId: string) {
    const found = await this.classModel.exists({
      _id: new Types.ObjectId(classId),
      members: new Types.ObjectId(userId),
    });

    return found !== null;
  }

  async findAllByMember(userId: string) {
    return this.classModel.find({ members: new Types.ObjectId(userId) }).exec();
  }
}
