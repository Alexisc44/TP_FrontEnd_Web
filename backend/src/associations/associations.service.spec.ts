import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { Role } from '../role/role.entity';
import { Minute } from '../minutes/minute.entity';
import { UsersService } from '../users/users.service';
import { User } from '../users/user.entity';
import { Association } from './association.entity';
import { AssociationsService } from './associations.service';

describe('AssociationsService', () => {
  let service: AssociationsService;
  let associationRepository: {
    find: jest.Mock;
    manager: { transaction: jest.Mock };
  };
  let transactionManager: {
    findOneBy: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
  };
  const associations: Association[] = [
    {
      id: 1,
      name: 'Chess Club',
      users: [
        {
          id: 2,
          lastname: 'Doe',
          firstname: 'Jane',
          age: 30,
          password: 'secret',
        },
        {
          id: 3,
          lastname: 'Smith',
          firstname: 'John',
          age: 28,
          password: 'secret',
        },
      ],
    },
  ];
  const roles: Role[] = [
    {
      id: 1,
      name: 'President',
      user: associations[0].users[0],
      association: associations[0],
    },
  ];

  beforeEach(async () => {
    transactionManager = {
      findOneBy: jest.fn(),
      create: jest.fn((_entity: unknown, values: object) => values),
      save: jest.fn(),
    };
    associationRepository = {
      find: jest.fn().mockResolvedValue(associations),
      manager: {
        transaction: jest.fn(
          (callback: (manager: EntityManager) => Promise<unknown>) =>
            callback(transactionManager as unknown as EntityManager),
        ),
      },
    };
    const rolesRepository = {
      find: jest.fn().mockResolvedValue(roles),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AssociationsService,
        { provide: UsersService, useValue: {} },
        {
          provide: getRepositoryToken(Association),
          useValue: associationRepository as unknown as Repository<Association>,
        },
        {
          provide: getRepositoryToken(Role),
          useValue: rolesRepository as unknown as Repository<Role>,
        },
        {
          provide: getRepositoryToken(Minute),
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<AssociationsService>(AssociationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('returns member details and roles without exposing user passwords', async () => {
    await expect(service.getAllDTO()).resolves.toMatchObject([
      {
        id: 1,
        name: 'Chess Club',
        members: [
          {
            id: 2,
            name: 'Doe',
            firstname: 'Jane',
            age: 30,
            role: 'President',
          },
          {
            id: 3,
            name: 'Smith',
            firstname: 'John',
            age: 28,
            role: null,
          },
        ],
      },
    ]);
  });

  it('creates an association and its creator as president in one transaction', async () => {
    const creator = {
      id: 12,
      firstname: 'Jane',
      lastname: 'Doe',
      age: 30,
      password: 'secret',
    } as User;
    const savedAssociation = {
      id: 8,
      name: 'New association',
      users: [creator],
    } as Association;
    const president = {
      id: 21,
      name: 'president',
      user: creator,
      association: savedAssociation,
    } as Role;

    transactionManager.findOneBy.mockResolvedValue(creator);
    transactionManager.save
      .mockResolvedValueOnce(savedAssociation)
      .mockResolvedValueOnce(president);

    await expect(
      service.createForUser(creator.id, 'New association'),
    ).resolves.toEqual({
      id: savedAssociation.id,
      name: savedAssociation.name,
      members: [
        {
          id: creator.id,
          name: creator.lastname,
          firstname: creator.firstname,
          age: creator.age,
          role: 'president',
        },
      ],
    });

    expect(associationRepository.manager.transaction).toHaveBeenCalledTimes(1);
    expect(transactionManager.findOneBy).toHaveBeenCalledWith(User, {
      id: creator.id,
    });
    expect(transactionManager.save).toHaveBeenNthCalledWith(
      1,
      Association,
      expect.any(Object),
    );
    expect(transactionManager.save).toHaveBeenNthCalledWith(
      2,
      Role,
      expect.any(Object),
    );
  });
});
