import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { ApiHelperService } from '../services/api-helper.service';
import { TokenStorageService } from '../services/token-storage.service';
import { ActivatedRoute, Router } from '@angular/router';

interface Member {
  id: number;
  name: string;
  firstname: string;
  age: number;
  role: string | null;
}

interface Association {
  id: number;
  name: string;
  members: Member[];
}

@Component({
  selector: 'app-profil-association',
  styleUrl: './profil-association.scss',
  templateUrl: './profil-association.html',
})
export class ProfilAssociation implements OnInit, OnDestroy {
  association = signal<Association | null>(null);
  selectedAssociationId = signal<number | null>(null);
  members = signal<Member[]>([]);
  isLoading = signal(true);
  errorMessage = signal('');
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
        this.errorMessage.set('Aucune association sélectionnée.');
        this.isLoading.set(false);
        return;
      }
      else if (isNaN(Number(id))) {
        this.errorMessage.set('ID invalide.');
        this.isLoading.set(false);
        return;
      }
      else{
        this.selectedAssociationId.set(Number(id));
        this.loadAssociation(Number(id));
      }


    });
  }

  async loadAssociation(id: number): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set('');

    try {

      const static_association = await (this.api.get({ endpoint: `/associations/${id}` }) || []) as Association; // stockage dans une var static pour pouvoir l'utiliser dans members
      this.association.set(static_association);

      this.members.set(static_association.members || []);

    } catch (error) {
      this.errorMessage.set('Impossible de charger l\'association.');
    } finally {
      this.isLoading.set(false);
    }
  }

  checkProfil(id: number): void {
    this.router.navigate(['/user', id]);
  }

  async ngOnDestroy(): Promise<void> {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
