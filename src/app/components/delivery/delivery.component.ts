import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { DeliveryService } from 'src/app/services/delivery.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-delivery',
  templateUrl: './delivery.component.html',
  styleUrls: ['./delivery.component.css']
})
export class DeliveryComponent implements OnInit {
  deliveryActual: { valor: number; fecha: string } | null = null;
  form: FormGroup;
  loading = false;

  constructor(
    private deliveryService: DeliveryService,
    private fb: FormBuilder,
    private router: Router,
    private toastr: ToastrService
  ) {
    this.form = this.fb.group({
      valor: [null, [Validators.required, Validators.min(0)]]
    });
  }

  ngOnInit(): void {
    this.obtenerDeliveryActual();
  }

  obtenerDeliveryActual(): void {
    this.loading = true;
    this.deliveryService.getDelivery().subscribe({
      next: (data) => {
        if (data && typeof data.valor === 'number') {
          this.deliveryActual = data;
        } else {
          this.deliveryActual = null;
        }
        this.loading = false;
      },
      error: (err) => {
        const msg = err?.error?.message || 'Error al obtener el valor de delivery';
        this.toastr.error(msg, 'Error');
        this.deliveryActual = null;
        this.loading = false;
      }
    });
  }

  actualizarDelivery(): void {
    if (this.form.invalid || this.loading) return;
    this.loading = true;
    const valor = Number(this.form.value.valor);
    this.deliveryService.setDelivery({ valor }).subscribe({
      next: () => {
        this.toastr.success('Valor de delivery actualizado', 'Éxito');
        this.form.reset();
        this.obtenerDeliveryActual();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Error al actualizar el valor de delivery';
        this.toastr.error(msg, 'Error');
        this.loading = false;
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/main-menu-admin']);
  }
}
