import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Hamburguesa } from 'src/app/interfaces/hamburguesa';
import { HamburguesaService } from 'src/app/services/hamburguesa.service';
import { ProductService } from 'src/app/services/product.service';
import { PrecioService } from 'src/app/services/precio.service';
import { Ingrediente } from 'src/app/interfaces/ingrediente';
import { environment } from 'src/environments/environment';

interface IngredienteSeleccionado {
  codIngrediente: number;
  descripcion: string;
  cantidad: number;
  stock: number;
}

@Component({
  selector: 'app-add-edit-hamburguesas',
  templateUrl: './add-edit-hamburguesas.component.html',
  styleUrls: ['./add-edit-hamburguesas.component.css']
})
export class AddEditHamburguesaComponent implements OnInit {
  form: FormGroup;
  loading: boolean = false;
  idHamburguesa: number = 0;
  operacion: string = 'Agregar ';
  precioError: string = '';
  imagen: File | null = null;
  imagenPreview: string | null = null;
  imagenTouched: boolean = false;

  todosLosIngredientes: Ingrediente[] = [];
  ingredientesSeleccionados: IngredienteSeleccionado[] = [];
  ingredienteAgregadoId: number | null = null;
  cantidadAgregar: number = 1;

  constructor(
    private fb: FormBuilder,
    private _productService: HamburguesaService,
    private _ingredienteService: ProductService,
    private _precioService: PrecioService,
    private router: Router,
    private toastr: ToastrService,
    private aRouter: ActivatedRoute
  ) {
    this.form = this.fb.group({
      nombre: ['', Validators.required],
      descripcion: ['', Validators.required],
      precio: [null, [Validators.required, Validators.min(0)]]
    });
  }

  ngOnInit(): void {
    this.idHamburguesa = Number(this.aRouter.snapshot.paramMap.get('idHamburguesa'));
    this.cargarIngredientes();

    if (this.idHamburguesa) {
      this.operacion = 'Editar ';
      this.getHamburguesa(this.idHamburguesa);
      this.cargarIngredientesHamburguesa();
    }
  }

  cargarIngredientes(): void {
    this._ingredienteService.getListIngredientes().subscribe({
      next: (response) => {
        this.todosLosIngredientes = response.data || [];
      },
      error: () => this.toastr.error('Error al cargar ingredientes', 'Error')
    });
  }

  cargarIngredientesHamburguesa(): void {
    this._productService.getIngredientesHamburguesa(this.idHamburguesa).subscribe({
      next: (response) => {
        this.ingredientesSeleccionados = (response.data || []).map((i: any) => ({
          codIngrediente: Number(i.codIngrediente),
          descripcion: i.descripcion,
          cantidad: Number(i.cantidad),
          stock: Number(i.stock)
        }));
      },
      error: () => this.toastr.error('Error al cargar ingredientes de la hamburguesa', 'Error')
    });
  }

  agregarIngrediente(): void {
    const selectedId = Number(this.ingredienteAgregadoId);
    const cantidad = Number(this.cantidadAgregar);

    if (!selectedId || !Number.isInteger(cantidad) || cantidad < 1) {
      this.toastr.error('Seleccione un ingrediente y una cantidad entera mayor o igual a 1', 'Error');
      return;
    }

    const yaExiste = this.ingredientesSeleccionados.some((i) => i.codIngrediente === selectedId);
    if (yaExiste) {
      this.toastr.warning('Este ingrediente ya fue agregado. Modifique su cantidad directamente.', 'Atención');
      return;
    }

    const ingrediente = this.todosLosIngredientes.find((i) => Number(i.codIngrediente) === selectedId);
    if (!ingrediente) return;

    this.ingredientesSeleccionados.push({
      codIngrediente: Number(ingrediente.codIngrediente),
      descripcion: ingrediente.descripcion,
      cantidad,
      stock: Number(ingrediente.stock)
    });

    this.ingredienteAgregadoId = null;
    this.cantidadAgregar = 1;
  }

  quitarIngrediente(codIngrediente: number): void {
    this.ingredientesSeleccionados = this.ingredientesSeleccionados.filter((i) => i.codIngrediente !== codIngrediente);
  }

  getIngredientesNoSeleccionados(): Ingrediente[] {
    return this.todosLosIngredientes.filter(
      (i) => !this.ingredientesSeleccionados.some((s) => s.codIngrediente === Number(i.codIngrediente))
    );
  }

  getHamburguesa(idHamburguesa: number): void {
    this.loading = true;
    forkJoin({
      hamburguesa: this._productService.getHamburguesa(idHamburguesa),
      precioActual: this._precioService.getPrecioActual(idHamburguesa).pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ hamburguesa, precioActual }) => {
        this.loading = false;
        const precio = precioActual ?? hamburguesa.precio ?? null;
        this.form.setValue({
          nombre: hamburguesa.nombre || '',
          descripcion: hamburguesa.descripcion || '',
          precio
        });
        if (typeof hamburguesa.imagen === 'string' && hamburguesa.imagen.trim()) {
          this.imagenPreview = `${environment.endpoint}uploads/${hamburguesa.imagen}`;
        }
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.message || 'Error al cargar la hamburguesa';
        this.toastr.error(msg, 'Error');
      }
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.imagenTouched = true;
    const file = input.files?.[0] ?? null;

    if (file) {
      this.imagen = file;
      const reader = new FileReader();
      reader.onload = () => {
        this.imagenPreview = reader.result as string;
      };
      reader.readAsDataURL(file);
    } else {
      this.imagen = null;
      if (!this.idHamburguesa) {
        this.imagenPreview = null;
      }
    }
  }

  validatePrecio(): void {
    const precioValue = this.form.get('precio')?.value;
    this.precioError = precioValue !== null && precioValue < 0 ? 'El precio no puede ser negativo' : '';
  }

  addHamburguesa(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const cantidadInvalida = this.ingredientesSeleccionados.some(
      (i) => !Number.isInteger(Number(i.cantidad)) || Number(i.cantidad) < 1
    );
    if (cantidadInvalida) {
      this.toastr.error('Todas las cantidades de ingredientes deben ser enteros mayores o iguales a 1', 'Error');
      return;
    }

    if (!this.idHamburguesa && !this.imagen) {
      this.imagenTouched = true;
      this.toastr.error('Debe cargar una imagen para la hamburguesa', 'Error');
      return;
    }

    const hamburguesa: Hamburguesa = {
      nombre: String(this.form.value.nombre || '').trim(),
      descripcion: String(this.form.value.descripcion || '').trim(),
      precio: Number(this.form.value.precio),
      imagen: this.imagen
    };

    const ingredientes = this.ingredientesSeleccionados.map((i) => ({
      codIngrediente: i.codIngrediente,
      cantidad: Number(i.cantidad)
    }));

    if (this.idHamburguesa) {
      this.updateHamburguesa(hamburguesa, ingredientes);
    } else {
      this.saveHamburguesa(hamburguesa, ingredientes);
    }
  }

  saveHamburguesa(hamburguesa: Hamburguesa, ingredientes: { codIngrediente: number; cantidad: number }[]): void {
    this.loading = true;
    this._productService.saveHamburguesa(hamburguesa, ingredientes).subscribe({
      next: () => {
        this.toastr.success(`La hamburguesa ${hamburguesa.nombre} fue agregada con éxito`, 'Hamburguesa Agregada');
        this.loading = false;
        this.router.navigate(['/listhamburguesas']);
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.message || 'Error al agregar la hamburguesa';
        this.toastr.error(msg, 'Error');
      }
    });
  }

  updateHamburguesa(hamburguesa: Hamburguesa, ingredientes: { codIngrediente: number; cantidad: number }[]): void {
    this.loading = true;
    this._productService.updateHamburguesa(this.idHamburguesa, hamburguesa, ingredientes).subscribe({
      next: () => {
        this.toastr.success(`La hamburguesa ${hamburguesa.nombre} fue modificada con éxito`, 'Hamburguesa Modificada');
        this.loading = false;
        this.router.navigate(['/listhamburguesas']);
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.message || 'Error al modificar la hamburguesa';
        this.toastr.error(msg, 'Error');
      }
    });
  }
}
