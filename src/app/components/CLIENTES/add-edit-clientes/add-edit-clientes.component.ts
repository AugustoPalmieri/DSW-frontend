import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { Cliente } from 'src/app/interfaces/cliente';
import { ClienteService } from 'src/app/services/cliente.service';
import { Location } from '@angular/common';
import { NavigationService } from 'src/app/services/navigation.service';
import { AutenticacionService } from 'src/app/services/autenticacion.service';

@Component({
  selector: 'app-add-edit-clientes',
  templateUrl: './add-edit-clientes.component.html',
  styleUrls: ['./add-edit-clientes.component.css']
})
export class AddEditClientesComponent implements OnInit {
  form: FormGroup;
  loading: boolean = false;
  idCliente: number = 0;
  operacion: string = 'Agregar ';
  mostrarNavbarCliente: boolean = false;

  hidePassword: boolean = true;
  hideConfirmPassword: boolean = true;

  constructor(
    private fb: FormBuilder,
    private _productService: ClienteService,
    private router: Router,
    private toastr: ToastrService,
    private aRouter: ActivatedRoute,
    private navigationService: NavigationService,
    private location: Location,
    private authService: AutenticacionService
  ) {
    this.form = this.fb.group({
      nombre: ['', Validators.required],
      apellido: ['', Validators.required],
      telefono: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      direccion: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required]
    }, {
      validators: this.passwordMatchValidator
    });
  }

  ngOnInit(): void {
    this.idCliente = Number(this.aRouter.snapshot.paramMap.get('idCliente'));
    if (this.idCliente) {
      this.operacion = 'Editar ';
      this.configureEditPasswordValidators();
      this.getCliente(this.idCliente);
    }

    const rutaActual = this.router.url;
    const previousUrl = this.navigationService.getPreviousUrl();

    if (rutaActual === '/registro-cliente') {
      this.mostrarNavbarCliente = true;
    } else if (rutaActual.startsWith('/listclientes') && this.authService.isAdminAuthenticated()) {
      this.mostrarNavbarCliente = false;
    } else if (previousUrl === '/listpedidos/add') {
      this.mostrarNavbarCliente = true;
    } else {
      this.mostrarNavbarCliente = !this.authService.isAdminAuthenticated();
    }
  }

  private configureEditPasswordValidators(): void {
    const passwordControl = this.form.get('password');
    const confirmControl = this.form.get('confirmPassword');

    passwordControl?.setValidators([Validators.minLength(8)]);
    confirmControl?.clearValidators();
    passwordControl?.updateValueAndValidity();
    confirmControl?.updateValueAndValidity();
  }

  togglePasswordVisibility(): void {
    this.hidePassword = !this.hidePassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.hideConfirmPassword = !this.hideConfirmPassword;
  }

  passwordMatchValidator(form: FormGroup): { mismatch: boolean } | null {
    const password = form.get('password')?.value || '';
    const confirmPassword = form.get('confirmPassword')?.value || '';
    if (!password && !confirmPassword) {
      return null;
    }
    return password === confirmPassword ? null : { mismatch: true };
  }

  getCliente(idCliente: number): void {
    this.loading = true;
    this._productService.getCliente(idCliente).subscribe({
      next: (data: Cliente) => {
        this.loading = false;
        this.form.setValue({
          nombre: data.nombre || '',
          apellido: data.apellido || '',
          telefono: data.telefono || '',
          email: data.email ?? '',
          direccion: data.direccion ?? '',
          password: '',
          confirmPassword: ''
        });
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.error || err?.error?.message || 'Error al cargar el cliente';
        this.toastr.error(msg, 'Error');
      }
    });
  }

  addCliente(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const cliente: Cliente = {
      nombre: this.form.value.nombre,
      apellido: this.form.value.apellido,
      telefono: this.form.value.telefono,
      email: this.form.value.email,
      direccion: this.form.value.direccion,
    };

    const rawPassword: string = this.form.value.password || '';
    if (rawPassword) {
      cliente.password = rawPassword;
    }

    if (this.idCliente) {
      cliente.idCliente = this.idCliente;
      this.loading = true;
      this._productService.updateCliente(this.idCliente, cliente).subscribe({
        next: () => {
          this.toastr.success(`El cliente ${cliente.nombre} ${cliente.apellido} fue modificado con éxito`, 'Cliente Modificado');
          this.loading = false;
          this.router.navigate(['/listclientes']);
        },
        error: (err) => {
          this.loading = false;
          const msg = err?.error?.error || err?.error?.message || 'Error al modificar el cliente';
          this.toastr.error(msg, 'Error');
        }
      });
    } else {
      this.loading = true;
      this._productService.saveCliente(cliente).subscribe({
        next: () => {
          this.toastr.success(`El cliente ${cliente.nombre} ${cliente.apellido} fue registrado con éxito`, 'Cliente Registrado');
          this.loading = false;
          if (this.router.url === '/registro-cliente') {
            this.router.navigate(['/listpedidos/add']);
          } else {
            this.router.navigate(['/listclientes']);
          }
        },
        error: (err) => {
          this.loading = false;
          const msg = err?.error?.error || err?.error?.message || 'Error al registrar el cliente';
          this.toastr.error(msg, 'Error');
        }
      });
    }
  }

  goBack(): void {
    this.location.back();
  }
}
