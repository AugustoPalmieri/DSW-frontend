import { Component } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { ContactoService } from 'src/app/services/contacto.service';

@Component({
  selector: 'app-contacto',
  templateUrl: './contacto.component.html',
  styleUrls: ['./contacto.component.css'],
})
export class ContactoComponent {
  submitting = false;

  constructor(
    private toastr: ToastrService,
    private contactoService: ContactoService
  ) {}

  enviarFormulario(form: NgForm): void {
    if (this.submitting) {
      return;
    }

    if (form.invalid) {
      form.control.markAllAsTouched();
      this.toastr.warning(
        'Por favor, completá correctamente todos los campos requeridos.',
        'Formulario incompleto'
      );
      return;
    }

    const payload = {
      firstName: (form.value.firstName || '').trim(),
      lastName: (form.value.lastName || '').trim(),
      phone: (form.value.phone || '').trim(),
      email: (form.value.email || '').trim(),
      message: (form.value.message || '').trim(),
    };

    if (!payload.firstName || !payload.phone || !payload.email || !payload.message) {
      this.toastr.warning(
        'Nombre, teléfono, correo y mensaje son obligatorios.',
        'Formulario incompleto'
      );
      return;
    }

    this.submitting = true;
    this.contactoService.enviarFormulario(payload).subscribe({
      next: () => {
        this.submitting = false;
        form.resetForm();
        this.toastr.success(
          '¡Tu mensaje ha sido enviado con éxito!',
          'Formulario enviado'
        );
      },
      error: (error) => {
        this.submitting = false;
        const message =
          error?.error?.message ||
          'Hubo un error al enviar el formulario. Intentá nuevamente.';
        this.toastr.error(message, 'Error');
      },
    });
  }
}
