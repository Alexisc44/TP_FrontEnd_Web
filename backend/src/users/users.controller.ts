import {
    BadRequestException,
    Body,
    Controller,
    Delete,
    ForbiddenException,
    Get,
    NotFoundException,
    Param,
    Post,
    Put,
    Request,
    UnauthorizedException,
    UseGuards,
} from '@nestjs/common';
import { User } from './user.entity';
import { UsersService } from './users.service';
import {
    ApiCreatedResponse,
    ApiNotFoundResponse,
    ApiOkResponse,
    ApiTags,
} from '@nestjs/swagger';
import { UserInput } from './user.input';
import { AuthGuard } from '@nestjs/passport';
import * as bcrypt from 'bcrypt';
import { Role } from '../role/role.entity';

@ApiTags('users')
@Controller('users')
export class UsersController {

    constructor(
        private service: UsersService
    ) {}

@ApiOkResponse({
    description: 'Successfully retrieved the list of all users.'
})
@Get('all')
    async getAll(): Promise<Pick<User, 'id' | 'firstname' | 'lastname' | 'age'>[]> {
        return (await this.service.getAll()).map((user) => this.toProfile(user));
    }

@ApiOkResponse({
    description: 'Successfully retrieved the list of all users.'
})
@Get()
    async getAll2(): Promise<Pick<User, 'id' | 'firstname' | 'lastname' | 'age'>[]> {
        return (await this.service.getAll()).map((user) => this.toProfile(user));
    }


@ApiCreatedResponse({
    description: 'The user has been successfully created.'
})
@Post()
    async create(@Body() input: UserInput): Promise<User> {
        if (!input.firstname || input.firstname.trim() === '') {
            throw new BadRequestException('Firstname cannot be empty');
        }
        if (!input.lastname || input.lastname.trim() === '') {
            throw new BadRequestException('Lastname cannot be empty');
        }
        if (isNaN(+input.age) || +input.age < 0) {
            throw new BadRequestException('Age must be a positive number');
        }
        if (!input.password || input.password.trim() === '') {
            throw new BadRequestException('Password cannot be empty');
        }
        const saltOrRounds = 10;
        const hash = await bcrypt.hash(input.password, saltOrRounds);
        return await this.service.create(input.lastname, input.firstname, +input.age, hash);
    }

@ApiOkResponse({
    description: 'Successfully retrieved the user.'
})
@ApiNotFoundResponse({ description: 'User not found.' })
@UseGuards(AuthGuard('jwt'))
@Get(':id')
    async getById(@Param('id') parameter : string, @Request() request: any): Promise<Pick<User, 'id' | 'firstname' | 'lastname' | 'age'>> {
        const userId = +parameter;
        
        if (isNaN(userId) || userId <= 0) {
            throw new NotFoundException(`Invalid user ID: ${parameter}`);
        }

        //this.ensureOwnUser(request, userId);
        const user = await this.service.getById(userId);

        if (user === undefined){
                throw new NotFoundException(`User with ID ${userId} not found`);
            }

        return this.toProfile(user);
    }

@ApiOkResponse({
    description: 'The user has been successfully updated.'
})
@ApiNotFoundResponse({ description: 'User not found.' })
@UseGuards(AuthGuard('jwt'))
@Put(':id')
    async update(@Body() input : UserInput, @Param('id') param : string, @Request() request: any) : Promise<Pick<User, 'id' | 'firstname' | 'lastname' | 'age'>> {
        const userId = +param;
        
        if (isNaN(userId) || userId <= 0) {
            throw new NotFoundException(`Invalid user ID: ${param}`);
        }
        this.ensureOwnUser(request, userId);
        if (!input.firstname || input.firstname.trim() === '') {
            throw new BadRequestException('Firstname cannot be empty');
        }
        if (!input.lastname || input.lastname.trim() === '') {
            throw new BadRequestException('Lastname cannot be empty');
        }
        if (isNaN(+input.age) || +input.age < 0) {
            throw new BadRequestException('Age must be a positive number');
        }
        if (!input.password || input.password.trim() === '') {
            throw new BadRequestException('Password cannot be empty');
        }
        
        const saltOrRounds = 10;
        const hash = await bcrypt.hash(input.password, saltOrRounds);
        const user = await this.service.update(userId, input.lastname, input.firstname, +input.age, hash);

        if (user === undefined){
                throw new NotFoundException(`User with ID ${userId} not found`);
            }

        return this.toProfile(user);
    }

@ApiOkResponse({
    description: 'The user has been successfully deleted.'
})
@ApiNotFoundResponse({ description: 'User not found.' })
@Delete(':id')
    async delete(@Param('id') parameter : string) : Promise<Boolean> {
        const userId = +parameter;
        
        if (isNaN(userId) || userId <= 0) {
            throw new NotFoundException(`Invalid user ID: ${parameter}`);
        }
        
        const user = await this.service.delete(userId);

        if (user === undefined){
                throw new NotFoundException(`User with ID ${userId} not found`);
            }

        return user;
    }
    
    @ApiOkResponse({
    description: 'The roles of the user were successfully retrieved.'
    })
    @ApiNotFoundResponse({ description: 'User not found.' })
    @Get(':id/roles')
        async getRolesByUser(@Param('id') parameter : string) : Promise<Role[]> {
            const userId = +parameter;

            if (isNaN(userId) || userId <= 0) {
                throw new NotFoundException(`Invalid user ID: ${parameter}`);
            }

            const roles = await this.service.getRolesByUser(userId);
            if (roles === undefined || roles.length === 0){
                    throw new NotFoundException(`Roles for user ${userId} not found`);
                }

            return roles;
        }

    private ensureOwnUser(request: any, requestedUserId: number): void {
        const authenticatedUserId = Number(request.user?.username);
        if (!Number.isInteger(authenticatedUserId) || authenticatedUserId <= 0) {
            throw new UnauthorizedException('Invalid user in access token');
        }
        if (authenticatedUserId !== requestedUserId) {
            throw new ForbiddenException('You can only access your own profile');
        }
    }

    private toProfile(user: User): Pick<User, 'id' | 'firstname' | 'lastname' | 'age'> {
        return {
            id: user.id,
            firstname: user.firstname,
            lastname: user.lastname,
            age: user.age,
        };
    }

}