import { NgIf } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiHelperService } from '../services/api-helper.service';
import { TokenStorageService } from '../services/token-storage.service';

interface UserProfile {
  id: number;
  firstname: string;
  lastname: string;
  age: number;
}

function isUserProfile(value: unknown): value is UserProfile {
  return typeof value === 'object'
    && value !== null
    && 'id' in value
    && typeof value.id === 'number'
    && 'firstname' in value
    && typeof value.firstname === 'string'
    && 'lastname' in value
    && typeof value.lastname === 'string'
    && 'age' in value
    && typeof value.age === 'number'
    && Number.isFinite(value.age);
}

@Component({
  imports: [FormsModule, NgIf],
  selector: 'app-profile',
  styleUrl: './profile.scss',
  templateUrl: './profile.html',
})
export class Profile implements OnInit {
  isEditing = false;
  isLoading = true;
  isSaving = false;
  newPassword = '';
  confirmPassword = '';
  errorMessage = '';
  successMessage = '';
  profileLoaded = false;

  profile: UserProfile = { id: 0, firstname: '', lastname: '', age: 0 };
  private originalProfile: UserProfile | null = null;

  constructor(
    private api: ApiHelperService,
    private tokenStorage: TokenStorageService,
    private changeDetector: ChangeDetectorRef,
    private destroyRef: DestroyRef,
  ) {}

  ngOnInit(): void {
    void this.loadProfile();
  }

  startEditing(): void {
    this.originalProfile = { ...this.profile };
    this.newPassword = '';
    this.confirmPassword = '';
    this.errorMessage = '';
    this.successMessage = '';
    this.isEditing = true;
  }

  cancelEditing(): void {
    if (this.originalProfile) {
      this.profile = { ...this.originalProfile };
    }
    this.clearPasswordFields();
    this.isEditing = false;
    this.errorMessage = '';
  }

  async saveProfile(): Promise<void> {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.newPassword || !this.confirmPassword || this.passwordMismatch) {
      this.errorMessage = 'Saisissez deux fois le même nouveau mot de passe.';
      return;
    }

    this.isSaving = true;
    try {
      await this.api.put({
        endpoint: `/users/${this.profile.id}`,
        data: {
          firstname: this.profile.firstname,
          lastname: this.profile.lastname,
          age: this.profile.age,
          password: this.newPassword,
        },
      });
      this.originalProfile = { ...this.profile };
      this.clearPasswordFields();
      this.isEditing = false;
      this.successMessage = 'Profil mis à jour.';
    } catch {
      this.errorMessage = 'Impossible d’enregistrer le profil. Vérifiez les informations et réessayez.';
    } finally {
      this.isSaving = false;
      this.refreshView();
    }
  }

  get passwordMismatch(): boolean {
    return Boolean(this.newPassword || this.confirmPassword)
      && this.newPassword !== this.confirmPassword;
  }

  private async loadProfile(): Promise<void> {
    try {
      const userId = this.tokenStorage.getUserId();
      if (userId === null) {
        this.errorMessage = 'Impossible d’identifier le compte connecté. Veuillez vous reconnecter.';
        return;
      }

      const response: unknown = await this.api.get({ endpoint: `/users/${userId}` });
      if (!isUserProfile(response)) {
        throw new Error('Invalid user profile response');
      }

      this.profile = {
        id: response.id,
        firstname: response.firstname,
        lastname: response.lastname,
        age: response.age,
      };
      this.profileLoaded = true;
    } catch {
      this.errorMessage = 'Impossible de charger le profil.';
    } finally {
      this.isLoading = false;
      this.refreshView();
    }
  }

  private refreshView(): void {
    if (!this.destroyRef.destroyed) {
      this.changeDetector.detectChanges();
    }
  }

  private clearPasswordFields(): void {
    this.newPassword = '';
    this.confirmPassword = '';
  }
}
