import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ResetPasswordService {
  private readonly apiUrl = `${environment.endpoint}api/clientes/reset-password/`;

  constructor(private http: HttpClient) {}

  sendResetCode(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}send-code`, { email }).pipe(
      catchError((error) => throwError(() => error))
    );
  }

  verifyCode(email: string, code: string): Observable<any> {
    return this.http.post(`${this.apiUrl}verify-code`, { email, code }).pipe(
      catchError((error) => throwError(() => error))
    );
  }

  resetPassword(email: string, resetToken: string, newPassword: string): Observable<any> {
    return this.http.post(`${this.apiUrl}reset`, { email, resetToken, newPassword }).pipe(
      catchError((error) => throwError(() => error))
    );
  }
}
