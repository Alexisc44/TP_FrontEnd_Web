import { Component } from '@angular/core';
import { NgIf } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TokenStorageService } from '../services/token-storage.service';

@Component({
  imports: [NgIf, RouterLink, RouterLinkActive],
  selector: 'app-nav',
  styleUrl: './nav.scss',
  templateUrl: './nav.html',
})
export class Nav {
  readonly isLogged;

  constructor(
    private tokenStorageService: TokenStorageService,
    private router: Router,
  ) {
    this.isLogged = this.tokenStorageService.isLoggedState;
  }

  toggleProfile(): void {
    this.router.navigate(['/profile']);
  }

  logout(): void {
    this.tokenStorageService.clear();
    this.router.navigateByUrl('/');
  }
}
