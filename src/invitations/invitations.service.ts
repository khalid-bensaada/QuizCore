import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { InvitationStatus } from '../common/enums/invitation-status.enum.js';
import { Role } from '../common/enums/role.enum.js';
import { ClassesService } from '../classes/classes.service.js';
import { UsersService } from '../users/users.service.js';
import { CreateInvitationDto } from './dto/create-invitation.dto.js';
import { Invitation } from './schemas/invitation.schema.js';
import type { InvitationDocument } from './schemas/invitation.schema.js';

@Injectable()
export class InvitationsService {
  constructor(
    @InjectModel(Invitation.name)
    private readonly invitationModel: Model<InvitationDocument>,
    private readonly classesService: ClassesService,
    private readonly usersService: UsersService,
  ) {}

  async create(teacherId: string, dto: CreateInvitationDto) {
    const targetClass = await this.classesService.findOneOwned(
      dto.classId,
      teacherId,
    );

    const email = dto.email.trim().toLowerCase();
    const learner = await this.usersService.findByEmail(email);

    if (!learner) {
      throw new NotFoundException('User not found');
    }

    if (learner.role !== Role.LEARNER) {
      throw new BadRequestException('User is not a learner');
    }

    const isMember = targetClass.members.some((memberId) =>
      memberId.equals(learner._id),
    );

    if (isMember) {
      throw new ConflictException('User is already a member');
    }

    const pending = await this.invitationModel.exists({
      class: targetClass._id,
      learner: learner._id,
      status: InvitationStatus.PENDING,
    });

    if (pending) {
      throw new ConflictException('A pending invitation already exists');
    }

    try {
      return await this.invitationModel.create({
        class: targetClass._id,
        learner: learner._id,
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('A pending invitation already exists');
      }
      throw error;
    }
  }

  async findSentByTeacher(teacherId: string) {
    const classes = await this.classesService.findAllByTeacher(teacherId);
    const classIds = classes.map((item) => item._id);

    return this.invitationModel
      .find({ class: { $in: classIds } })
      .populate('learner', 'name email')
      .populate('class', 'name')
      .exec();
  }

  async findMine(learnerId: string) {
    return this.invitationModel
      .find({ learner: new Types.ObjectId(learnerId) })
      .populate('class', 'name')
      .exec();
  }

  private async getPendingInvitationFor(
    invitationId: string,
    learnerId: string,
  ) {
    const invitation = await this.invitationModel.findById(invitationId).exec();

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    if (invitation.learner.toString() !== learnerId) {
      throw new ForbiddenException('This invitation is not yours');
    }

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new ConflictException('Invitation already answered');
    }

    return invitation;
  }

  async accept(invitationId: string, learnerId: string) {
    const invitation = await this.getPendingInvitationFor(
      invitationId,
      learnerId,
    );

    invitation.status = InvitationStatus.ACCEPTED;
    invitation.respondedAt = new Date();
    await invitation.save();

    await this.classesService.addMember(invitation.class.toString(), learnerId);

    return invitation;
  }

  async decline(invitationId: string, learnerId: string) {
    const invitation = await this.getPendingInvitationFor(
      invitationId,
      learnerId,
    );

    invitation.status = InvitationStatus.DECLINED;
    invitation.respondedAt = new Date();

    return invitation.save();
  }
}
