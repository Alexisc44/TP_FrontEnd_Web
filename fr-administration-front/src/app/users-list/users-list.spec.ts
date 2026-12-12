import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ApiHelperService } from '../services/api-helper.service';
import { TokenStorageService } from '../services/token-storage.service';
import { UsersList } from './users-list';

describe('UsersList', () => {
  let component: UsersList;
  let fixture: ComponentFixture<UsersList>;
  let api: {
    get: ReturnType<typeof vi.fn>;
    post: ReturnType<typeof vi.fn>;
  };
  let navigate: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    api = {
      get: vi.fn().mockResolvedValue([]),
      post: vi.fn().mockResolvedValue({
        id: 5,
        name: 'Nouvelle association',
        members: [],
      }),
    };
    navigate = vi.fn().mockResolvedValue(true);

    await TestBed.configureTestingModule({
      imports: [UsersList],
      providers: [
        { provide: ApiHelperService, useValue: api },
        {
          provide: TokenStorageService,
          useValue: {
            getToken: () => 'token',
            getUserId: () => 7,
          },
        },
        { provide: Router, useValue: { navigate } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UsersList);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('creates an association for the current user and opens its profile', async () => {
    component.openCreateAssociation();
    component.associationName.set('  Nouvelle association  ');

    await component.createAssociation();

    expect(api.post).toHaveBeenCalledWith({
      endpoint: '/associations/mine',
      data: { name: 'Nouvelle association' },
    });
    expect(navigate).toHaveBeenCalledWith(['/association', 5]);
    expect(component.createAssociationOpen()).toBe(false);
  });

  it('shows an empty association list when the user has no roles yet', async () => {
    api.get.mockRejectedValueOnce(new HttpErrorResponse({ status: 404 }));

    await component.loadAssociations();

    expect(component.associations()).toEqual([]);
    expect(component.errorMessage()).toBe('');
  });
});
