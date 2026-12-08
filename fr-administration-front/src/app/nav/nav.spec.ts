import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiHelperService } from '../services/api-helper.service';
import { TokenStorageService } from '../services/token-storage.service';
import { Nav } from './nav';

describe('Nav', () => {
  let component: Nav;
  let fixture: ComponentFixture<Nav>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Nav],
      providers: [
        provideRouter([]),
        {
          provide: TokenStorageService,
          useValue: { isLoggedState: () => true },
        },
        {
          provide: ApiHelperService,
          useValue: {
            get: vi.fn(({ endpoint }: { endpoint: string }) =>
              Promise.resolve(
                endpoint === '/users/all'
                  ? [{ id: 7, firstname: 'Élodie', lastname: 'Martin' }]
                  : [{ id: 12, name: 'Les amis du parc' }],
              ),
            ),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Nav);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows matching associations and users separately without actions', async () => {
    const input = document.createElement('input');
    input.value = 'elodie';
    await component.updateSearch({ target: input } as unknown as Event);

    expect(component.filteredUsers()).toHaveLength(1);
    expect(component.filteredAssociations()).toHaveLength(0);

    input.value = '12';
    await component.updateSearch({ target: input } as unknown as Event);
    expect(component.filteredAssociations()).toHaveLength(1);
  });
});
