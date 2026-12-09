import { Component, OnInit, signal } from '@angular/core';
import { ApiHelperService } from '../services/api-helper.service';
import { TokenStorageService } from '../services/token-storage.service';
import { Router } from '@angular/router';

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

interface UserRole {
  name: string;
  association: {
    id: number;
    name: string;
  };
}

@Component({
  selector: 'app-users-list',
  styleUrl: './users-list.scss',
  templateUrl: './users-list.html',
})
export class UsersList implements OnInit {
  associations = signal<Association[]>([]);
  selectedAssociationId = signal<number | null>(null);
  isLoading = signal(true);
  errorMessage = signal('');

  constructor(
    private api: ApiHelperService,
    private tokenStorage: TokenStorageService,
    private router: Router
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadAssociations();
  }

  async loadAssociations(): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set('');

    try {
      const userId = this.getUserIdFromToken();
      if (!userId) {
        throw new Error('Utilisateur non identifié');
      }

      const roles = await this.api.get({ endpoint: `/users/${userId}/roles` }) as UserRole[];
      const uniqueAssociations = new Map<number, string>();

      for (const role of roles) {
        uniqueAssociations.set(role.association.id, role.association.name);
      }

      const associations = await Promise.all(
        Array.from(uniqueAssociations.entries()).map(async ([id, name]) => {
          try {
            const details = await this.api.get({ endpoint: `/associations/${id}` });
            return {
              id,
              name: details.name || name,
              members: (details.members || []) as Member[],
            };
          } catch {
            return { id, name, members: [] };
          }
        }),
      );

      this.associations.set(associations);
    } catch (error) {
      this.errorMessage.set('Impossible de charger vos associations.');
    } finally {
      this.isLoading.set(false);
    }
  }

  toggleAssociation(id: number): void {
    this.selectedAssociationId.set(
      this.selectedAssociationId() === id ? null : id,
    );
  }

  checkProfil(id: number): void {
    this.router.navigate(['/user', id]);
  }

  checkAssociation(id: number): void {
    this.router.navigate(['/association', id]);
  }

  private getUserIdFromToken(): number | null {
    const token = this.tokenStorage.getToken();
    if (!token) {
      return null;
    }

    try {
      return this.tokenStorage.getUserId();
    } catch {
      return null;
    }
  }
}
