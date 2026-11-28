import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ResetPasswordService } from 'src/app/services/reset-password.service';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.css']
})
export class ResetPasswordComponent implements OnInit {
  emailForm: FormGroup;
  codeForm: FormGroup;
  passwordForm: FormGroup;
  loading: boolean = false;
  step: number = 1;
  hidePassword: boolean = true;
  hideConfirmPassword: boolean = true;
  mensajeCarga: string = 'Procesando...';
  private resetToken: string = '';

  constructor(
    private fb: FormBuilder,
    private resetService: ResetPasswordService,
    private router: Router,
    private toastr: ToastrService
  ) {
    this.emailForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });

    this.codeForm = this.fb.group({
      code: ['', [Validators.required, Validators.minLength(6)]]
    });

    this.passwordForm = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required]
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit(): void {}

  passwordMatchValidator(form: FormGroup): { mismatch: boolean } | null {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { mismatch: true };
  }

  togglePasswordVisibility(): void {
    this.hidePassword = !this.hidePassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.hideConfirmPassword = !this.hideConfirmPassword;
  }

  private extractErrorMessage(error: any, fallback: string): string {
    return error?.error?.error || error?.error?.message || error?.message || fallback;
  }

  sendCode(): void {
    if (this.emailForm.invalid) return;
    this.mensajeCarga = 'Enviando código por correo...';
    this.loading = true;
    this.resetService.sendResetCode(this.emailForm.value.email).subscribe({
      next: (response) => {
        this.loading = false;
        this.resetToken = '';
        this.step = 2;
        this.toastr.success(
          response?.message || 'Si el email está registrado, se enviará un código de recuperación',
          'Solicitud enviada'
        );
      },
      error: (error) => {
        this.loading = false;
        const message = this.extractErrorMessage(error, 'Error al enviar el código');
        this.toastr.error(message, 'Error');
      }
    });
  }

  verifyCode(): void {
    if (this.codeForm.invalid) return;
    this.mensajeCarga = 'Verificando código...';
    this.loading = true;
    this.resetService.verifyCode(this.emailForm.value.email, this.codeForm.value.code).subscribe({
      next: (response) => {
        this.loading = false;
        this.resetToken = response?.resetToken || '';
        this.step = 3;
        this.toastr.success('Código verificado correctamente', 'Éxito');
      },
      error: (error) => {
        this.loading = false;
        const message = this.extractErrorMessage(error, 'Código incorrecto');
        this.toastr.error(message, 'Error');
      }
    });
  }

  resetPassword(): void {
    if (this.passwordForm.invalid) return;
    this.mensajeCarga = 'Actualizando contraseña...';
    this.loading = true;
    this.resetService.resetPassword(
      this.emailForm.value.email,
      this.resetToken,
      this.passwordForm.value.password
    ).subscribe({
      next: () => {
        this.loading = false;
        this.resetToken = '';
        this.toastr.success('Contraseña actualizada correctamente', 'Éxito');
        this.router.navigate(['/listpedidos/add']);
      },
      error: (error) => {
        this.loading = false;
        const message = this.extractErrorMessage(error, 'Error al actualizar la contraseña');
        this.toastr.error(message, 'Error');
      }
    });
  }

  goBack(): void {
    if (this.step > 1) {
      this.step--;
    } else {
      this.router.navigate(['/listpedidos/add']);
    }
  }
}
