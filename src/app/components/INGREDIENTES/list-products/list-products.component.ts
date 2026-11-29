import { Component, OnInit } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { Ingrediente } from 'src/app/interfaces/ingrediente';
import { ProductService } from 'src/app/services/product.service';

@Component({
  selector: 'app-list-products',
  templateUrl: './list-products.component.html',
  styleUrls: ['./list-products.component.css']
})
export class ListProductsComponent implements OnInit {
  listProducts: Ingrediente[] = [];
  loading: boolean = false;

  constructor(private _productService: ProductService, private toastr: ToastrService) {}

  ngOnInit(): void {
    this.getListIngredientes();
  }

  getListIngredientes(): void {
    this.loading = true;
    this._productService.getListIngredientes().subscribe({
      next: (data) => {
        this.listProducts = data.data || [];
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.message || 'Error al obtener los ingredientes';
        this.toastr.error(msg, 'Error');
      }
    });
  }

  confirmDeleteIngrediente(codIngrediente: number): void {
    const confirmed = window.confirm('¿Estás seguro de que deseas eliminar este ingrediente?');
    if (confirmed) {
      this.deleteIngrediente(codIngrediente);
    }
  }

  deleteIngrediente(codIngrediente: number): void {
    this.loading = true;
    this._productService.deleteIngrediente(codIngrediente).subscribe({
      next: () => {
        this.loading = false;
        this.getListIngredientes();
        this.toastr.warning('El ingrediente ha sido eliminado con éxito', 'Ingrediente Eliminado');
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.message || 'Error al eliminar el ingrediente';
        this.toastr.error(msg, 'Error');
      }
    });
  }
}
