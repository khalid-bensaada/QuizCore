import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { UserDocument } from './schemas/user.schema.js';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from './schemas/user.schema.js';


@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  // READ ONE BY EMAIL
  async findByEmail(email: string) {
    const Email = email.trim().toLowerCase();
    return this.userModel.findOne({ email: Email }).select('+password').exec();
  }

  // READ ONE BY ID
  async findById(id: string) {
    const user = await this.userModel.findById(id).exec();
    if (!user) {
      throw new NotFoundException(
        'This id not found dude try another one if u are sure that u have account here !',
      );
    }
    return user;
  }

  // CREATE
  async create(name: string, email: string, password: string, role: string) {
    const userExist = await this.findByEmail(email);

    if (userExist) {
      throw new ConflictException(
        'This email is already exist dude try something else',
      );
    }

    const user = await this.userModel.create({
      name,
      email,
      password,
      role,
    });

    return user;
  }
}
