import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { ApiHelperService } from '../services/api-helper.service';
import { TokenStorageService } from '../services/token-storage.service';
import { ActivatedRoute, Router } from '@angular/router';

interface User {
  id: number;
  firstname: string;
  lastname: string;
  age: number;
}

interface UserRole {
  name: string;
  association: {
    id: number;
    name: string;
  };
}

@Component({
  imports: [],
  selector: 'app-profil-utilisateur',
  styleUrl: './profil-utilisateur.scss',
  templateUrl: './profil-utilisateur.html',
})

export class ProfilUtilisateur implements OnInit, OnDestroy {
  user = signal<User | null>(null);
  selectedUserId = signal<number | null>(null);
  userRole = signal<UserRole[]>([]);
  isLoading = signal(true);
  errorMessage = signal('');
  isLoadingUserRole= signal(true);
  errorMessageUserRole = signal('');
  private subscription: any;

  constructor(
    private api: ApiHelperService,
    private tokenStorage: TokenStorageService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  async ngOnInit(): Promise<void> {
    this.subscription = this.route.paramMap.subscribe(params => {
      const id = params.get('id');

      if (!id) {
        this.errorMessage.set('Aucun utilisateur sélectionné.');
        this.isLoading.set(false);
        return;
      }
      else if (isNaN(Number(id))) {
        this.errorMessage.set('ID invalide.');
        this.isLoading.set(false);
        return;
      }
      else{
        this.selectedUserId.set(Number(id));
        this.loadUser(Number(id));
      }


    });
  }

  async loadUser(id: number): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.isLoadingUserRole.set(true);
    this.errorMessageUserRole.set('');

    try {

      this.user.set(await (this.api.get({ endpoint: `/users/${id}` }) || []) as User); // stockage dans une var static pour pouvoir l'utiliser dans members

      try {
        const roles = await this.api.get({ endpoint: `/users/${id}/roles` }) as UserRole[];
        this.userRole.set(roles);
      }
      catch (error) {
        this.errorMessageUserRole.set('Impossible de charger les rôles de l\'utilisateur.');
      }finally {
        this.isLoadingUserRole.set(false);
      }
    } catch (error) {
      this.errorMessage.set('Impossible de charger les informations de l\'utilisateur.');
    } finally {
      this.isLoading.set(false);
    }
  }

  checkAssociation(id: number): void {
    this.router.navigate(['/association', id]);
  }

  async ngOnDestroy(): Promise<void> {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
