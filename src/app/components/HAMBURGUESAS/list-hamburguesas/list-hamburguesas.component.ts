import { Component, Input, OnInit, EventEmitter, Output } from '@angular/core';
import { Hamburguesa } from 'src/app/interfaces/hamburguesa';
import { ToastrService } from 'ngx-toastr';
import { HamburguesaService } from 'src/app/services/hamburguesa.service';

@Component({
  selector: 'app-list-hamburguesas',
  templateUrl: './list-hamburguesas.component.html',
  styleUrls: ['./list-hamburguesas.component.css']
})
export class ListHamburguesasComponent implements OnInit {
  @Input() listHamburguesa: Hamburguesa[] = [];
  loading: boolean = false;
  @Output() listHamburguesaChange = new EventEmitter<Hamburguesa[]>();

  constructor(private _HamburguesaService: HamburguesaService, private toastr: ToastrService) {}

  ngOnInit(): void {
    this.getListHamburguesa();
  }

  getListHamburguesa(): void {
    this.loading = true;
    this._HamburguesaService.getListHamburguesa().subscribe({
      next: (data) => {
        this.listHamburguesa = data.data || [];
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.message || 'Error al obtener las hamburguesas';
        this.toastr.error(msg, 'Error');
      }
    });
  }

  onCantidadChange(hamburguesa: Hamburguesa, cantidad: number): void {
    hamburguesa.cantidad = cantidad;
    this.listHamburguesaChange.emit(this.listHamburguesa);
  }

  confirmDeleteHamburguesa(idHamburguesa: number): void {
    const confirmed = window.confirm('¿Estás seguro de que deseas eliminar esta hamburguesa?');
    if (confirmed) {
      this.deleteHamburguesas(idHamburguesa);
    }
  }

  deleteHamburguesas(idHamburguesa: number): void {
    this.loading = true;
    this._HamburguesaService.deleteHamburguesa(idHamburguesa).subscribe({
      next: () => {
        this.loading = false;
        this.getListHamburguesa();
        this.toastr.warning('La hamburguesa ha sido eliminada con éxito', 'Hamburguesa Eliminada');
      },
      error: (error) => {
        this.loading = false;
        const msg = error?.error?.message || 'Error al eliminar la hamburguesa';
        this.toastr.error(msg, 'Error');
      }
    });
  }
}
