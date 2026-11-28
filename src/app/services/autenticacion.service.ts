import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface JwtPayload {
  idCliente?: number;
  email?: string;
  rol?: string;
  exp?: number;
}

@Injectable({
  providedIn: 'root',
})
export class AutenticacionService {
  private readonly apiUrl = `${environment.endpoint}api/admin`;
  private readonly adminTokenKey = 'adminToken';
  private readonly clientTokenKey = 'token';

  constructor(private http: HttpClient) {}

  enviarCodigo(email?: string): Observable<any> {
    const body = email ? { email } : {};
    return this.http.post(`${this.apiUrl}/enviar-codigo`, body);
  }

  verificarCodigo(data: { codigo: string; email?: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/verificar-codigo`, data);
  }

  private decodeToken(token: string | null): JwtPayload | null {
    if (!token) return null;

    const parts = token.split('.');
    if (parts.length !== 3) return null;

    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      return JSON.parse(atob(padded)) as JwtPayload;
    } catch {
      return null;
    }
  }

  private isTokenValid(token: string | null, expectedRol?: string): boolean {
    const payload = this.decodeToken(token);
    if (!payload || typeof payload.exp !== 'number') return false;
    if (payload.exp * 1000 <= Date.now()) return false;
    if (expectedRol && payload.rol !== expectedRol) return false;
    return true;
  }

  setAuthenticated(status: boolean): void {
    if (!status) {
      this.logout();
    }
  }

  getAuthenticated(): boolean {
    return this.isAdminAuthenticated();
  }

  isAdminAuthenticated(): boolean {
    const token = sessionStorage.getItem(this.adminTokenKey);
    if (!this.isTokenValid(token, 'admin')) {
      if (token) {
        sessionStorage.removeItem(this.adminTokenKey);
      }
      return false;
    }
    return true;
  }

  setAdminToken(token: string): void {
    sessionStorage.setItem(this.adminTokenKey, token);
  }

  getAdminToken(): string | null {
    if (!this.isAdminAuthenticated()) return null;
    return sessionStorage.getItem(this.adminTokenKey);
  }

  logout(): void {
    sessionStorage.removeItem(this.adminTokenKey);
  }

  setClientToken(token: string): void {
    localStorage.setItem(this.clientTokenKey, token);
  }

  getClientToken(): string | null {
    const token = localStorage.getItem(this.clientTokenKey);
    if (!this.isTokenValid(token)) {
      if (token) {
        localStorage.removeItem(this.clientTokenKey);
      }
      return null;
    }
    return token;
  }

  getClientSession(): { idCliente: number; email?: string } | null {
    const token = this.getClientToken();
    const payload = this.decodeToken(token);
    if (!payload || typeof payload.idCliente !== 'number') return null;
    return { idCliente: payload.idCliente, email: payload.email };
  }

  isClientAuthenticated(): boolean {
    return this.getClientSession() !== null;
  }

  logoutClient(): void {
    localStorage.removeItem(this.clientTokenKey);
  }
}
