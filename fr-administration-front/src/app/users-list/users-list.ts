import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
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
  imports: [FormsModule],
  selector: 'app-users-list',
  styleUrl: './users-list.scss',
  templateUrl: './users-list.html',
})
export class UsersList implements OnInit {
  associations = signal<Association[]>([]);
  selectedAssociationId = signal<number | null>(null);
  isLoading = signal(true);
  errorMessage = signal('');
  createAssociationOpen = signal(false);
  associationName = signal('');
  isCreatingAssociation = signal(false);
  createAssociationError = signal('');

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

      let roles: UserRole[];
      try {
        roles = await this.api.get({ endpoint: `/users/${userId}/roles` }) as UserRole[];
      } catch (error) {
        if (!(error instanceof HttpErrorResponse) || error.status !== 404) {
          throw error;
        }
        roles = [];
      }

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

  openCreateAssociation(): void {
    this.associationName.set('');
    this.createAssociationError.set('');
    this.createAssociationOpen.set(true);
  }

  async createAssociation(): Promise<void> {
    const name = this.associationName().trim();
    if (!name) {
      this.createAssociationError.set('Le nom de l’association ne peut pas être vide.');
      return;
    }

    this.isCreatingAssociation.set(true);
    this.createAssociationError.set('');

    try {
      const association = await this.api.post({
        endpoint: '/associations/mine',
        data: { name },
      }) as Association;

      this.associations.update((current) => [...current, association]);
      this.createAssociationOpen.set(false);
      await this.router.navigate(['/association', association.id]);
    } catch (error) {
      this.createAssociationError.set(this.getErrorMessage(error));
    } finally {
      this.isCreatingAssociation.set(false);
    }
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

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      if (typeof message === 'string') {
        return message;
      }
    }

    return error instanceof Error
      ? error.message
      : 'Une erreur inattendue est survenue.';
  }
}
