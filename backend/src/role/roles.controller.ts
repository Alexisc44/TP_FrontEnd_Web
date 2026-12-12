import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Request,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from './role.entity';
import { RoleInput } from './role.input';
import { RoleUpdate } from './role.update.dto';
import { RolesService } from './roles.service';
import { AuthGuard } from '@nestjs/passport';
import { User } from '../users/user.entity';

@ApiTags('roles')
@Controller('roles')
@UseGuards(AuthGuard('jwt'))
export class RolesController {
  constructor(private service: RolesService) {}
  
  @Get('users/:name')
  @ApiOkResponse({ description: 'Users with this role were successfully retrieved.' })
  @ApiNotFoundResponse({ description: 'No users found for this role.' })
  async getUsersByRole(@Param('name') role: string): Promise<User[]> {
    if (!role || role.trim() === '') {
      throw new BadRequestException('Role name cannot be empty');
    }
    const users = await this.service.getUsersByRole(role);
    if (!users || users.length === 0) {
      throw new NotFoundException(`No users found for role: ${role}`);
    }
    return users;
  }

  @Post()
  @ApiCreatedResponse({ description: 'The role has been successfully created.' })
  @ApiNotFoundResponse({ description: 'The user or association was not found.' })
  async create(@Body() input: RoleInput, @Request() request: any): Promise<Role> {
    if (isNaN(+input.idUser) || +input.idUser <= 0) {
      throw new BadRequestException('Invalid user ID');
    }
    if (isNaN(+input.idAssociation) || +input.idAssociation <= 0) {
      throw new BadRequestException('Invalid association ID');
    }

    return this.service.createByActor(
      Number(request.user?.id),
      input.name,
      +input.idUser,
      +input.idAssociation,
    );
  }

  @Get(':userId/:associationId')
  @ApiOkResponse({ description: 'Successfully retrieved the role.' })
  @ApiNotFoundResponse({ description: 'Role not found.' })
  async getByUserAndAssociation(
    @Param('userId') userId: string,
    @Param('associationId') associationId: string,
  ): Promise<Role> {
    if (isNaN(+userId) || +userId <= 0) {
      throw new BadRequestException('Invalid user ID');
    }
    if (isNaN(+associationId) || +associationId <= 0) {
      throw new BadRequestException('Invalid association ID');
    }
    const role = await this.service.getByUserAndAssociation(+userId, +associationId);
    if (!role) {
      throw new NotFoundException(`Role not found for user ${userId} and association ${associationId}`);
    }
    return role;
  }

  @Put(':userId/:associationId')
  @ApiOkResponse({ description: 'The role has been successfully updated.' })
  @ApiNotFoundResponse({ description: 'Role not found.' })
  async update(
    @Body() input: RoleUpdate,
    @Param('userId') userId: string,
    @Param('associationId') associationId: string,
    @Request() request: any,
  ): Promise<Role> {
    if (isNaN(+userId) || +userId <= 0) {
      throw new BadRequestException('Invalid user ID');
    }
    if (isNaN(+associationId) || +associationId <= 0) {
      throw new BadRequestException('Invalid association ID');
    }

    return this.service.updateByActor(
      Number(request.user?.id),
      +userId,
      +associationId,
      input.name,
    );
  }
  

  @Delete(':userId/:associationId')
  @ApiOkResponse({ description: 'The role has been successfully deleted.' })
  @ApiNotFoundResponse({ description: 'Role not found.' })
  async delete(
    @Param('userId') userId: string,
    @Param('associationId') associationId: string,
    @Request() request: any,
  ): Promise<boolean> {
    if (isNaN(+userId) || +userId <= 0) {
      throw new BadRequestException('Invalid user ID');
    }
    if (isNaN(+associationId) || +associationId <= 0) {
      throw new BadRequestException('Invalid association ID');
    }

    return this.service.deleteByActor(
      Number(request.user?.id),
      +userId,
      +associationId,
    );
  }
}
