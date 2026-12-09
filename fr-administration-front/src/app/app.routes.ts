import { Routes } from '@angular/router';
import { UsersList } from './users-list/users-list';
import { Login } from './login/login';
import { authGuard } from './guards/auth-guard';
import { Home } from './home/home';
import { Profile } from './profile/profile';
import { ProfilAssociation } from './profil-association/profil-association';
import { ProfilUtilisateur } from './profil-utilisateur/profil-utilisateur';

export const routes: Routes = [
  { path: 'users', component: UsersList, canActivate: [authGuard] },
  { path: 'home', component: Home, canActivate: [authGuard] },
  { path: 'profile', component: Profile, canActivate: [authGuard] },
  { path: 'association/:id', component: ProfilAssociation, canActivate: [authGuard] },
  { path: 'user/:id', component: ProfilUtilisateur, canActivate: [authGuard] },
  { path: '', component: Login },
];
