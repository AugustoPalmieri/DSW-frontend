import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AutenticacionService } from '../services/autenticacion.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private readonly publicAuthPaths = [
    '/api/admin/enviar-codigo',
    '/api/admin/verificar-codigo',
    '/api/clientes/login',
    '/api/clientes/reset-password/'
  ];

  private readonly clientRoutes = [
    '/cliente',
    '/registro-cliente',
    '/confirmacionpedido',
    '/contacto',
    '/nosotros'
  ];

  constructor(
    private authService: AutenticacionService,
    private router: Router,
    private toastr: ToastrService
  ) {}

  private isPublicAuthRequest(url: string): boolean {
    return this.publicAuthPaths.some((path) => url.includes(path));
  }

  private isClientContext(): boolean {
    const currentUrl = this.router.url || '';
    return this.clientRoutes.some((route) => currentUrl.startsWith(route));
  }

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (this.isPublicAuthRequest(req.url)) {
      return next.handle(req);
    }

    const adminToken = this.authService.getAdminToken();
    const clientToken = this.authService.getClientToken();

    let token: string | null = null;
    let usedRole: 'admin' | 'cliente' | null = null;

    if (this.isClientContext() && clientToken) {
      token = clientToken;
      usedRole = 'cliente';
    } else if (adminToken) {
      token = adminToken;
      usedRole = 'admin';
    } else if (clientToken) {
      token = clientToken;
      usedRole = 'cliente';
    }

    const authReq = token
      ? req.clone({ headers: req.headers.set('Authorization', `Bearer ${token}`) })
      : req;

    return next.handle(authReq).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401 && usedRole) {
          if (usedRole === 'admin') {
            this.authService.logout();
            this.toastr.warning('La sesión de administrador expiró. Inicie sesión nuevamente.', 'Sesión expirada');
            this.router.navigate(['/admin-login']);
          } else {
            this.authService.logoutClient();
            this.toastr.warning('La sesión expiró. Inicie sesión nuevamente.', 'Sesión expirada');
          }
        }
        return throwError(() => error);
      })
    );
  }
}
