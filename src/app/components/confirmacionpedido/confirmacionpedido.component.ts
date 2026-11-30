import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-confirmacionpedido',
  templateUrl: './confirmacionpedido.component.html',
  styleUrls: ['./confirmacionpedido.component.css']
})
export class ConfirmacionPedidoComponent implements OnInit {
  pedidoId: number = 0;

  constructor(private router: Router) {}

  ngOnInit(): void {
    const pedidoIdStr = localStorage.getItem('pedidoId');
    const parsedId = pedidoIdStr ? Number(pedidoIdStr) : 0;

    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      localStorage.removeItem('pedidoId');
      this.router.navigate(['/cliente']);
      return;
    }

    this.pedidoId = parsedId;
  }

  volverAPedir(): void {
    localStorage.removeItem('pedidoId');
    this.router.navigate(['/cliente']);
  }
}
