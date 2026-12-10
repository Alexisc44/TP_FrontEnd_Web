import { Component, computed, signal } from '@angular/core';
import { NgIf } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TokenStorageService } from '../services/token-storage.service';
import { ApiHelperService } from '../services/api-helper.service';

interface SearchUser {
  id: number;
  firstname: string;
  lastname: string;
}

interface SearchAssociation {
  id: number;
  name: string;
}

@Component({
  imports: [NgIf, RouterLink, RouterLinkActive],
  selector: 'app-nav',
  styleUrl: './nav.scss',
  templateUrl: './nav.html',
})
export class Nav {
  readonly isLogged;
  readonly searchTerm = signal('');
  readonly users = signal<SearchUser[]>([]);
  readonly associations = signal<SearchAssociation[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  // filtre les utilisateurs dont le nom, prénom ou id correspond à searchTerm
  readonly filteredUsers = computed(() => {
    const query = this.normalize(this.searchTerm());
    if (!query) {
      return [];
    }

    return this.users().filter((user) =>
      [
        String(user.id),
        user.firstname,
        user.lastname,
        `${user.firstname} ${user.lastname}`,
        `${user.lastname} ${user.firstname}`,
      ].some((value) => this.normalize(value).includes(query)),
    );
  });

  // filtre les associations dont le nom ou l'id correspond à searchTerm
  readonly filteredAssociations = computed(() => {
    const query = this.normalize(this.searchTerm());
    if (!query) {
      return [];
    }

    return this.associations().filter((association) =>
      [String(association.id), association.name].some((value) =>
        this.normalize(value).includes(query),
      ),
    );
  });
  private searchDataLoaded = false;
  private searchDataRequest: Promise<void> | null = null;

  constructor(
    private tokenStorageService: TokenStorageService,
    private router: Router,
    private api: ApiHelperService,
  ) {
    this.isLogged = this.tokenStorageService.isLoggedState;
  }

  // met le texte écrit dans searchTerm
  async updateSearch(event: Event): Promise<void> {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm.set(value);
    this.errorMessage.set('');
    if (value.trim()) {
      await this.loadSearchData();
    }
  }

  // met dans users et associations la liste de tous les utilisateurs et associations
  private loadSearchData(): Promise<void> {
    if (this.searchDataLoaded) {
      return Promise.resolve();
    }
    if (this.searchDataRequest) {
      return this.searchDataRequest;
    }

    this.isLoading.set(true);
    this.searchDataRequest = Promise.all([
      this.api.get({ endpoint: '/users/all' }) as Promise<SearchUser[]>,
      this.api.get({ endpoint: '/associations/all' }) as Promise<
        SearchAssociation[]
      >,
    ])
      .then(([users, associations]) => {
        this.users.set(users);
        this.associations.set(associations);
        this.searchDataLoaded = true;
      })
      .catch(() => {
        this.errorMessage.set(
          'Impossible de charger les utilisateurs et associations.',
        );
      })
      .finally(() => {
        this.isLoading.set(false);
        this.searchDataRequest = null;
      });

    return this.searchDataRequest;
  }

  private normalize(value: string): string {
    return value
      .trim()
      .toLocaleLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  toggleProfile(): void {
    this.router.navigate(['/profile']);
  }

  logout(): void {
    this.tokenStorageService.clear();
    this.router.navigateByUrl('/');
  }

  checkProfil(id: number): void {
    this.router.navigate(['/user', id]);
  }

  checkAssociation(id: number): void {
    this.router.navigate(['/association', id]);
  }
}
