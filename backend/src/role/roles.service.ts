import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Equal, Repository } from 'typeorm';
import { AssociationsService } from '../associations/associations.service';
import { UsersService } from '../users/users.service';
import { Role } from './role.entity';
import { User } from '../users/user.entity';

@Injectable()
export class RolesService {
  constructor(
    private usersService: UsersService,
    private associationsService: AssociationsService,
    @InjectRepository(Role)
    private repository: Repository<Role>,
  ) {}

  async create(name: string, userId: number, associationId: number): Promise<Role> {
    const existing = await this.repository.findOne({
      where: {
        user: { id: userId },
        association: { id: associationId },
      },
    });

    if (existing) {
      throw new ConflictException(
        'Cet utilisateur possède déjà un rôle dans cette association',
      );
    }

    const user = await this.usersService.getById(userId);
    const association = await this.associationsService.getById(associationId);

    const role = this.repository.create({ name, user, association });
    return this.repository.save(role);
  }

  async getByUserAndAssociation(userId: number, associationId: number): Promise<Role> {
    const role = await this.repository.findOne({
      where: {
        user: { id: Equal(userId) },
        association: { id: Equal(associationId) },
      },
    });

    if (!role) {
      throw new NotFoundException(
        `Role for user ${userId} in association ${associationId} not found`,
      );
    }

    return role;
  }

  async update(userId: number, associationId: number, name: string): Promise<Role> {
    const role = await this.getByUserAndAssociation(userId, associationId);
    role.name = name;

    return await this.repository.save(role);
  }

  async delete(userId: number, associationId: number): Promise<boolean> {
    const role = await this.getByUserAndAssociation(userId, associationId);
    await this.repository.delete(role.id);

    return true;
  }

  async getUsersByRole(role: string): Promise<User[]> {
    const RolesFind = await this.repository.find({where: {name: role}, relations: {user: true}});
    return RolesFind.map(RoleFind => RoleFind.user);
  }

  normalizeRole(role: string): string {
    const value = role.trim().toLowerCase();

    if (value === 'member') return 'membre';
    if (value === 'président') return 'president';
    if (value === 'vice-président') return 'vice-president';

    return value;
  }

  async getActorRole(actorId: number, associationId: number): Promise<string> {
    if (!Number.isInteger(actorId) || actorId <= 0) {
      throw new UnauthorizedException('Utilisateur non authentifié');
    }

    try {
      const role = await this.getByUserAndAssociation(actorId, associationId);
      const actorRole = this.normalizeRole(role.name);

      if (actorRole !== 'admin' && actorRole !== 'president' && actorRole !== 'vice-president') {
        throw new ForbiddenException('Vous n’avez pas les droits nécessaires');
      }

      return actorRole;
    } catch (error) {
      if (error instanceof ForbiddenException || error instanceof UnauthorizedException) {
        throw error;
      }
      throw new ForbiddenException('Vous ne faites pas partie de cette association');
    }
  }

  async createByActor(actorId: number, name: string, userId: number, associationId: number): Promise<Role> {
    const targetRole = this.normalizeRole(name);

    if (!targetRole) {
      throw new BadRequestException('Role name cannot be empty');
    }

    if (targetRole !== 'membre' && targetRole !== 'admin' && targetRole !== 'president' && targetRole !== 'vice-president') {
      throw new BadRequestException('Invalid role name');
    }

    const actorRole = await this.getActorRole(actorId, associationId);

    if (actorRole === 'admin' && targetRole !== 'membre' && targetRole !== 'admin') {
      throw new ForbiddenException('Un administrateur ne peut ajouter que les rôles membre ou admin');
    }

    return this.create(targetRole, userId, associationId);
  }

  async updateByActor(actorId: number, userId: number, associationId: number, name: string): Promise<Role> {
    const newRole = this.normalizeRole(name);

    if (!newRole) {
      throw new BadRequestException('Role name cannot be empty');
    }

    if (newRole !== 'membre' && newRole !== 'admin' && newRole !== 'president' && newRole !== 'vice-president') {
      throw new BadRequestException('Invalid role name');
    }

    const actorRole = await this.getActorRole(actorId, associationId);
    const targetRole = await this.getByUserAndAssociation(userId, associationId);

    if (actorRole === 'admin') {
      if (this.normalizeRole(targetRole.name) !== 'membre' && this.normalizeRole(targetRole.name) !== 'admin') {
        throw new ForbiddenException('Un administrateur ne peut modifier que les rôles membre ou admin');
      }
      if (newRole !== 'membre' && newRole !== 'admin') {
        throw new ForbiddenException('Un administrateur ne peut attribuer que les rôles membre ou admin');
      }
    }

    return this.update(userId, associationId, newRole);
  }

  async deleteByActor(actorId: number, userId: number, associationId: number): Promise<boolean> {
    const actorRole = await this.getActorRole(actorId, associationId);
    const targetRole = await this.getByUserAndAssociation(userId, associationId);

    if (actorRole === 'admin' && this.normalizeRole(targetRole.name) !== 'membre') {
      throw new ForbiddenException('Un administrateur ne peut supprimer que les membres');
    }

    return this.delete(userId, associationId);
  }
}
