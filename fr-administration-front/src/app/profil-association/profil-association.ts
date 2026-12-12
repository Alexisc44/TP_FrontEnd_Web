import { Component, computed, OnDestroy, OnInit, signal } from '@angular/core';
import { ApiHelperService } from '../services/api-helper.service';
import { TokenStorageService } from '../services/token-storage.service';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

interface Member {
  id: number;
  name: string;
  firstname: string;
  age: number;
  role: string | null;
}

interface User {
  id: number;
  firstname: string;
  lastname: string;
  age: number;
}

interface Association {
  id: number;
  name: string;
  members: Member[];
}

@Component({
  imports: [FormsModule],
  selector: 'app-profil-association',
  styleUrl: './profil-association.scss',
  templateUrl: './profil-association.html',
})
export class ProfilAssociation implements OnInit, OnDestroy {
  association = signal<Association | null>(null);
  selectedAssociationId = signal<number | null>(null);
  members = computed(() => this.association()?.members || []);
  
  memberOnClick = computed(() => {
    return this.members().find(member => member.id === this.tokenStorage.getUserId()) || null;
  });

  isLoading = signal(true);
  errorMessage = signal('');

  isAdmin = computed(() => { //Valeur dérivée calculé automatiquement
    const role = this.memberOnClick()?.role?.trim().toLowerCase();
    return role === 'admin' || role === 'president' || role === 'vice-president';
  });

  isOwner = computed(() => {
    const role = this.memberOnClick()?.role?.trim().toLowerCase();
    return role === 'president' || role === 'vice-president';
  });

  deleteIdUser = signal<number | null>(null);

  errorMessageAction = signal('');
  openUpdateNotify = signal(false);
  openDeleteNotify = signal(false);
  openDeleteMemberNotify = signal(false);
  openUpdate = signal(false);
  searchUser = signal(false);
  searchText = '';
  searchResults = signal<User[]>([]);

  addUserId = signal<number | null>(null);
  roleName = 'membre';
  openRoleNotify = signal(false);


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
    } catch (error) {
      this.errorMessage.set('Impossible de charger l\'association.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async canupdateAssociation(): Promise<boolean> {

    const AssociationId = this.selectedAssociationId();

    if (AssociationId === null) {
      this.errorMessage.set('Aucune association sélectionnée.');
      return false;
    }

    
    try {
      await this.loadAssociation(AssociationId);

      if (this.isAdmin()) {
        return true;
      }
      else {
        this.errorMessageAction.set('Vous n\'avez pas les droits nécessaires pour modifier cette association.');
        return false;
      }
    } catch (error) {
      this.errorMessageAction.set('Une erreur est survenue lors de la tentative de modification de l\'association.');
      return false;
    }
  }

  async canDeleteAssociation(): Promise<boolean> {
    
    const AssociationId = this.selectedAssociationId();

    if (AssociationId === null) {
      this.errorMessage.set('Aucune association sélectionnée.');
      return false;
    }

    
    try {
      await this.loadAssociation(AssociationId);
      
    if ( this.isAdmin() ) {
      return true;
    }
    else {
      this.errorMessageAction.set('Vous n\'avez pas les droits nécessaires pour supprimer cette association.');
      return false;
    }
    } catch (error) {
      return false;
    }
  }

  checkProfil(id: number): void {
    this.router.navigate(['/user', id]);
  }

  async deleteAssociation(): Promise<void> {
    const AssociationId = this.selectedAssociationId();
    
    if (AssociationId === null) {
      this.errorMessageAction.set('Aucune association sélectionnée.');
      return;
    }

    try {
      const isOwner = await this.canDeleteAssociation();
      if (!isOwner) {
        return;
      }

      await this.api.delete({ endpoint: `/associations/${AssociationId}` });
      this.router.navigate(['/users']);
    } catch (error) {
      this.errorMessageAction.set('Erreur lors de la suppression de l\'association.');
    }
  }

  async removeMember(memberId: number | null): Promise<void> {
    const AssociationId = this.selectedAssociationId();
    
    if (memberId === null) {
      this.errorMessageAction.set('Aucun membre sélectionné.');
      return;
    }

    if (AssociationId === null) {
      this.errorMessageAction.set('Aucune association sélectionnée.');
      return;
    }
    
    try {
      const isOwner = await this.canDeleteAssociation();
      if (!isOwner) {
        return;
      }
      
      await this.api.put({ endpoint: `/associations/${AssociationId}`, data: { idUsers: this.members().filter(member => member.id !== memberId).map(member => member.id), name: this.association()?.name } });
      await this.api.delete({ endpoint: `/roles/${memberId}/${AssociationId}` });
      await this.loadAssociation(AssociationId);
    } catch (error) {
      this.errorMessageAction.set('Erreur lors de la suppression du membre.');
    }
  }

async updateSearchUsers(): Promise<void> {
    const searchText = this.searchText.trim().toLowerCase();

    if (searchText.length === 0) {
      this.searchResults.set([]);
      return;
    }

    try {
      const results = await this.api.get({ endpoint: '/users/' }) as User[];
      this.searchResults.set(results.filter((user: User) => {
        const fullName = `${user.firstname} ${user.lastname}`.toLowerCase();
        return fullName.includes(searchText);
      }).filter((user: User) =>
        !this.members().some(member => member.id === user.id)
      ));
    } catch (error) {
      this.errorMessageAction.set('Erreur lors de la recherche des utilisateurs.');
      this.searchResults.set([]);
    }
  }

  addMember(userId: number): void {
    this.addUserId.set(userId);
    this.roleName = 'membre';
    this.openRoleNotify.set(true);
  }

  async confirmAddMember(): Promise<void> {
    const associationId = this.selectedAssociationId();
    const userId = this.addUserId();

    if (associationId === null || userId === null) {
      this.errorMessageAction.set('Aucun utilisateur ou association sélectionné.');
      return;
    }

    if (this.members().some(member => member.id === userId)) {
      this.errorMessageAction.set('Cet utilisateur est déjà membre de l\'association.');
      return;
    }

    try {
      const idUsers = this.members().map(member => member.id).concat(userId);

      await this.api.put({
        endpoint: `/associations/${associationId}`,
        data: {
          idUsers,
          name: this.association()?.name,
        },
      });

      await this.api.post({endpoint: '/roles', data: { name: this.roleName, idUser: userId, idAssociation: associationId}});

      this.openRoleNotify.set(false);
      this.searchUser.set(false);
      this.addUserId.set(null);
      this.searchResults.set(this.searchResults().filter(user => user.id !== userId));
      await this.loadAssociation(associationId);
    } catch (error) {
      this.errorMessageAction.set('Erreur lors de l’ajout du membre.');
    }
  }


  async ngOnDestroy(): Promise<void> {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
