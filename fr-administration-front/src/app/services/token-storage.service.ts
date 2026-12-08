import { Injectable } from '@angular/core';
import { JwtHelperService } from '@auth0/angular-jwt';
const TOKEN_KEY = 'token';
const USERNAME_KEY = 'username';
const IS_LOGGED = 'true';
@Injectable({
  providedIn: 'root'
})
export class TokenStorageService {
  private jwtHelper = new JwtHelperService();
  public clear(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USERNAME_KEY);
  }
  
  public save(token: string): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USERNAME_KEY );
    localStorage.setItem(TOKEN_KEY, token);
  }
  public getToken(): string {
    const token = localStorage.getItem(TOKEN_KEY);
    return token === null ? '' : token;
  }
  public isLogged(): boolean {
    return Boolean(this.getToken()) && !this.isTokenExpired(this.getToken());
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