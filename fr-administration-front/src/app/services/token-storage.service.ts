import { Injectable, signal } from '@angular/core';
import { JwtHelperService } from '@auth0/angular-jwt';

const TOKEN_KEY = 'token';
const USERNAME_KEY = 'username';

@Injectable({
  providedIn: 'root'
})
export class TokenStorageService {
  private jwtHelper = new JwtHelperService();
  readonly isLoggedState = signal(false);

  constructor() {
    this.isLoggedState.set(this.isLogged());
  }

  public clear(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USERNAME_KEY);
    this.isLoggedState.set(false);
  }

  public save(token: string): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USERNAME_KEY);
    localStorage.setItem(TOKEN_KEY, token);
    this.isLoggedState.set(this.isLogged());
  }

  public getToken(): string {
    const token = localStorage.getItem(TOKEN_KEY);
    return token === null ? '' : token;
  }

  public isLogged(): boolean {
    const token = this.getToken();

    if (!token) {
      return false;
    }

    try {
      return !this.isTokenExpired(token);
    } catch {
      return false;
    }
  }

  public isTokenExpired(token: string): boolean {
    return this.jwtHelper.isTokenExpired(token);
  }

  public getUserId(): number | null {
    const token = this.getToken();
    if (!this.isLogged()) {
      return null;
    }

    try {
      const decoded = this.jwtHelper.decodeToken(token);
      const userId = Number(decoded.username);
      return Number.isFinite(userId) ? userId : null;
    } catch {
      return null;
    }
  }

}