import { Component, OnInit } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { Pedido } from 'src/app/interfaces/pedido';
import { PedidoService } from 'src/app/services/pedido.service';

@Component({
  selector: 'app-list-pedidos',
  templateUrl: './list-pedidos.component.html',
  styleUrls: ['./list-pedidos.component.css']
})
export class ListPedidosComponent implements OnInit {
  listPedido: Pedido[] = [];
  loading: boolean = false;

  filtroFecha: string = '';
  filtroModalidad: string = '';
  filtroEstado: string = '';

  get pedidosFiltrados(): Pedido[] {
    return this.listPedido.filter((pedido) => {
      let coincideFecha = true;
      let coincideModalidad = true;
      let coincideEstado = true;

      if (this.filtroFecha) {
        if (pedido.fechaPedido) {
          const fechaPedido = new Date(pedido.fechaPedido);
          if (!isNaN(fechaPedido.getTime())) {
            const year = fechaPedido.getFullYear();
            const month = String(fechaPedido.getMonth() + 1).padStart(2, '0');
            const day = String(fechaPedido.getDate()).padStart(2, '0');
            coincideFecha = `${year}-${month}-${day}` === this.filtroFecha;
          } else {
            coincideFecha = false;
          }
        } else {
          coincideFecha = false;
        }
      }

      if (this.filtroModalidad) {
        coincideModalidad = pedido.modalidad === this.filtroModalidad;
      }

      if (this.filtroEstado) {
        coincideEstado = pedido.estado === this.filtroEstado;
      }

      return coincideFecha && coincideModalidad && coincideEstado;
    });
  }

  limpiarFiltros(): void {
    this.filtroFecha = '';
    this.filtroModalidad = '';
    this.filtroEstado = '';
  }

  constructor(private _PedidoService: PedidoService, private toastr: ToastrService) {}

  ngOnInit(): void {
    this.getListPedido();
  }

  getListPedido(): void {
    this.loading = true;
    this._PedidoService.getListPedido().subscribe({
      next: (data) => {
        this.listPedido = data.data || [];
        this.listPedido.sort((a, b) => (b.idPedido ?? 0) - (a.idPedido ?? 0));
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        const msg = error?.error?.message || 'Error al obtener los pedidos';
        this.toastr.error(msg, 'Error');
      }
    });
  }

  confirmDeletePedido(idPedido: number): void {
    const confirmed = window.confirm('¿Estás seguro de que deseas eliminar este pedido?');
    if (confirmed) {
      this.deletePedido(idPedido);
    }
  }

  deletePedido(idPedido: number): void {
    this.loading = true;
    this._PedidoService.deletePedido(idPedido).subscribe({
      next: () => {
        this.getListPedido();
        this.toastr.warning('El pedido ha sido eliminado con éxito', 'Pedido Eliminado');
      },
      error: (error) => {
        this.loading = false;
        const msg = error?.error?.message || 'No se pudo eliminar el pedido';
        this.toastr.error(msg, 'Error');
      }
    });
  }

  actualizarEstado(idPedido: number, estado: string): void {
    this._PedidoService.updateEstado(idPedido, estado).subscribe({
      next: () => {
        this.toastr.success('Estado del pedido actualizado', 'Éxito');
        const pedido = this.listPedido.find((p) => p.idPedido === idPedido);
        if (pedido) {
          pedido.estado = estado;
        }
      },
      error: (error) => {
        const msg = error?.error?.message || 'Error al actualizar el estado';
        this.toastr.error(msg, 'Error');
      }
    });
  }
}
