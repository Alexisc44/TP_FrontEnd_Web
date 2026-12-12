import { Test, TestingModule } from '@nestjs/testing';
import { AssociationsController } from './associations.controller';
import { AssociationsService } from './associations.service';

describe('AssociationsController', () => {
  let controller: AssociationsController;
  let createForUser: jest.Mock;

  beforeEach(async () => {
    const associationsService = {
      getAllDTO: jest.fn(),
      createDTO: jest.fn(),
      createForUser: jest.fn().mockResolvedValue({
        id: 8,
        name: 'New association',
        members: [],
      }),
      getDTOById: jest.fn(),
      updateDTO: jest.fn(),
      getMembers: jest.fn(),
      delete: jest.fn(),
    };
    createForUser = associationsService.createForUser;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AssociationsController],
      providers: [
        {
          provide: AssociationsService,
          useValue: associationsService,
        },
      ],
    }).compile();

    controller = module.get<AssociationsController>(AssociationsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('creates an association for the authenticated user', async () => {
    await controller.createForCurrentUser(
      { name: '  New association  ' },
      { user: { id: 5 } },
    );

    expect(createForUser).toHaveBeenCalledWith(5, 'New association');
  });
});
