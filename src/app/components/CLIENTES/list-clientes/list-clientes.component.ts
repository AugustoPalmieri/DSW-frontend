import { Component, OnInit } from '@angular/core';
import { Cliente } from 'src/app/interfaces/cliente';
import { ToastrService } from 'ngx-toastr';
import { ClienteService } from 'src/app/services/cliente.service';

@Component({
  selector: 'app-list-clientes',
  templateUrl: './list-clientes.component.html',
  styleUrls: ['./list-clientes.component.css']
})
export class ListClientesComponent implements OnInit {
  listCliente: Cliente[] = [];
  loading: boolean = false;

  filtroId: string = '';
  filtroNombre: string = '';
  filtroDireccion: string = '';

  get clientesFiltrados(): Cliente[] {
    const idTerm = this.filtroId.trim();
    const nombreTerm = this.filtroNombre.trim().toLowerCase();
    const direccionTerm = this.filtroDireccion.trim().toLowerCase();

    return this.listCliente.filter(cliente => {
      const coincideId = idTerm ? (cliente.idCliente?.toString() ?? '').includes(idTerm) : true;
      const coincideNombre = nombreTerm ? (cliente.nombre ?? '').toLowerCase().includes(nombreTerm) : true;
      const coincideDireccion = direccionTerm ? (cliente.direccion ?? '').toLowerCase().includes(direccionTerm) : true;
      return coincideId && coincideNombre && coincideDireccion;
    });
  }

  constructor(private _ClienteService: ClienteService, private toastr: ToastrService) {}

  ngOnInit(): void {
    this.getListCliente();
  }

  getListCliente(): void {
    this.loading = true;
    this._ClienteService.getListCliente().subscribe({
      next: (data) => {
        this.listCliente = data.data || [];
        this.loading = false;
      },
      error: () => {
        this.toastr.error('Error al obtener los clientes', 'Error');
        this.loading = false;
      }
    });
  }

  confirmDeleteCliente(idCliente: number): void {
    const confirmed = window.confirm('¿Estás seguro de que deseas eliminar este cliente?');
    if (confirmed) {
      this.deleteClientes(idCliente);
    }
  }

  deleteClientes(idCliente: number): void {
    this.loading = true;
    this._ClienteService.deleteCliente(idCliente).subscribe({
      next: () => {
        this.loading = false;
        this.getListCliente();
        this.toastr.warning('El cliente ha sido eliminado con éxito', 'Cliente Eliminado');
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.message || err?.error?.error || 'Error al eliminar el cliente';
        this.toastr.error(msg, 'Error');
      }
    });
  }
}
