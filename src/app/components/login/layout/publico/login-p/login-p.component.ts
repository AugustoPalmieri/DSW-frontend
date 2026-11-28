import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AutenticacionService } from 'src/app/services/autenticacion.service';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-login-p',
  templateUrl: './login-p.component.html',
  styleUrls: ['./login-p.component.css'],
})
export class LoginPComponent implements OnInit {
  public myForm!: FormGroup;
  public loading: boolean = false;
  public mensajeCarga: string = 'Procesando...';
  public codigoEnviado: boolean = false;

  constructor(
    private fb: FormBuilder,
    private authService: AutenticacionService,
    private router: Router,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    if (this.authService.isAdminAuthenticated()) {
      this.router.navigate(['/main-menu-admin']);
      return;
    }

    this.myForm = this.fb.group({
      codigo: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  public enviarCodigo(): void {
    this.mensajeCarga = 'Enviando código al correo del administrador...';
    this.loading = true;
    this.authService.enviarCodigo().subscribe({
      next: () => {
        this.loading = false;
        this.codigoEnviado = true;
        this.toastr.success('Código enviado al correo del administrador', 'Éxito');
      },
      error: (error) => {
        this.loading = false;
        const message = error?.error?.message || 'No se pudo enviar el código. Intente más tarde.';
        this.toastr.error(message, 'Error');
      }
    });
  }

  public submitFormulario(): void {
    if (this.myForm.invalid) {
      this.myForm.markAllAsTouched();
      return;
    }

    this.mensajeCarga = 'Verificando código...';
    this.loading = true;
    const codigo = String(this.myForm.value.codigo || '').trim();

    this.authService.verificarCodigo({ codigo }).subscribe({
      next: (response) => {
        this.loading = false;
        if (response?.success && response?.token) {
          this.authService.setAdminToken(response.token);
          this.toastr.success('Acceso concedido', 'Bienvenido');
          this.router.navigate(['/main-menu-admin']);
        } else {
          this.toastr.error(response?.message || 'Código incorrecto', 'Error');
        }
      },
      error: (error) => {
        this.loading = false;
        const message = error?.error?.message || 'Código inválido o expirado.';
        this.toastr.error(message, 'Error');
      }
    });
  }

  public get f(): any {
    return this.myForm.controls;
  }

  public goBack(): void {
    this.router.navigate(['/menu']);
  }
}
