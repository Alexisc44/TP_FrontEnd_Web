import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApiHelperService } from '../services/api-helper.service';
import { TokenStorageService } from '../services/token-storage.service';
import { ProfilAssociation } from './profil-association';

describe('ProfilAssociation', () => {
  let component: ProfilAssociation;
  let fixture: ComponentFixture<ProfilAssociation>;
  let api: {
    get: ReturnType<typeof vi.fn>;
    post: ReturnType<typeof vi.fn>;
    put: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };

  const association = {
    id: 1,
    name: 'Association originale',
    members: [
      { id: 1, name: 'Doe', firstname: 'John', age: 30, role: 'member' },
      { id: 2, name: 'Doe', firstname: 'Janette', age: 32, role: 'president' },
    ],
  };

  beforeEach(async () => {
    api = {
      get: vi.fn().mockResolvedValue(association),
      post: vi.fn().mockResolvedValue({}),
      put: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue(true),
    };

    await TestBed.configureTestingModule({
      imports: [ProfilAssociation],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: '1' })) },
        },
        {
          provide: ApiHelperService,
          useValue: api,
        },
        {
          provide: TokenStorageService,
          useValue: { getUserId: () => 2 },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProfilAssociation);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('updates the association name and a member role', async () => {
    component.openAssociationEditor();
    component.associationNameDraft.set('Nouveau nom');
    component.setRoleDraft(1, 'admin');

    await component.saveAssociationChanges();

    expect(api.put).toHaveBeenNthCalledWith(1, {
      endpoint: '/associations/1',
      data: { idUsers: [1, 2], name: 'Nouveau nom' },
    });
    expect(api.put).toHaveBeenNthCalledWith(2, {
      endpoint: '/roles/1/1',
      data: { name: 'admin' },
    });
    expect(component.openUpdateNotify()).toBe(false);
  });
});
