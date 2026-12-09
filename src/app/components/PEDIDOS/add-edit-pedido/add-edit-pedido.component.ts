import { Component, OnInit } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { Hamburguesa } from 'src/app/interfaces/hamburguesa';
import { HamburguesaService } from 'src/app/services/hamburguesa.service';
import { PedidoService } from 'src/app/services/pedido.service';
import { PrecioService } from 'src/app/services/precio.service';
import { ClienteService } from 'src/app/services/cliente.service';
import { Cliente } from 'src/app/interfaces/cliente';
import { Pedido } from 'src/app/interfaces/pedido';
import { ActivatedRoute, Router } from '@angular/router';
import { DeliveryService } from 'src/app/services/delivery.service';
import { ToastrService } from 'ngx-toastr';
import { Location } from '@angular/common';
import { AutenticacionService } from 'src/app/services/autenticacion.service';
import { environment } from 'src/environments/environment';

interface HamburguesaPedido {
  idHamburguesa: number;
  nombre: string;
  descripcion: string;
  cantidad: number;
  precio: number;
  imagen?: File | string | null;
}

@Component({
  selector: 'app-add-edit-pedido',
  templateUrl: './add-edit-pedido.component.html',
  styleUrls: ['./add-edit-pedido.component.css']
})
export class AddEditPedidoComponent implements OnInit {
  readonly uploadsUrl = `${environment.endpoint}uploads/`;
  hamburguesas: HamburguesaPedido[] = [];
  selectedHamburgers: HamburguesaPedido[] = [];
  montoTotal: number = 0;
  idCliente: number | null = null;
  pedidoId: string | null = null;
  modalidad: string = 'TAKEAWAY';
  emailCliente: string = '';
  passwordCliente: string = '';
  token: string | null = null;
  clienteEncontrado: boolean = false;
  buscado: boolean = false;
  isEditing: boolean = false;
  submitting: boolean = false;
  deliveryValor: number = 0;
  showRegisterForm: boolean = false;

  isAdmin: boolean = false;
  clientes: Cliente[] = [];
  clientesFiltrados: Cliente[] = [];
  busquedaCliente: string = '';
  clienteSeleccionado: Cliente | null = null;
  mostrarDropdown: boolean = false;

  mostrarFormRapido: boolean = false;
  nombreRapido: string = '';
  apellidoRapido: string = '';
  telefonoRapido: string = '';

  constructor(
    private hamburguesaService: HamburguesaService,
    private precioService: PrecioService,
    private pedidoService: PedidoService,
    private clienteService: ClienteService,
    private deliveryService: DeliveryService,
    private authService: AutenticacionService,
    private router: Router,
    private toastr: ToastrService,
    private aRouter: ActivatedRoute,
    private location: Location
  ) {}

  ngOnInit(): void {
    this.pedidoId = this.aRouter.snapshot.paramMap.get('idPedido');
    this.isEditing = this.pedidoId !== null;

    if (this.authService.isAdminAuthenticated()) {
      this.isAdmin = true;
      this.clienteEncontrado = false;
      this.cargarClientes();
    } else {
      const clientSession = this.authService.getClientSession();
      if (clientSession) {
        this.idCliente = clientSession.idCliente;
        this.emailCliente = clientSession.email || '';
        this.token = this.authService.getClientToken();
        this.clienteEncontrado = true;
      }
    }

    this.cargarDatosIniciales();
  }

  private cargarDatosIniciales(): void {
    const idPedidoNum = this.isEditing && this.pedidoId ? parseInt(this.pedidoId, 10) : null;

    forkJoin({
      hamburguesasResp: this.hamburguesaService.getListHamburguesa(),
      delivery: this.deliveryService.getDelivery().pipe(catchError(() => of(null))),
      pedido: idPedidoNum
        ? this.pedidoService.getPedido(idPedidoNum).pipe(catchError(() => of(null)))
        : of(null)
    })
      .pipe(
        switchMap(({ hamburguesasResp, delivery, pedido }) => {
          this.deliveryValor = delivery && typeof delivery.valor === 'number' ? delivery.valor : 0;
          const lista: Hamburguesa[] = hamburguesasResp.data || [];

          if (lista.length === 0) {
            return of({ hamburguesasConPrecio: [] as HamburguesaPedido[], pedido });
          }

          const precioRequests = lista.map((h) =>
            this.precioService.getPrecioActual(h.idHamburguesa ?? 0).pipe(
              catchError(() => of(null)),
              map((precio) => ({
                idHamburguesa: h.idHamburguesa ?? 0,
                descripcion: h.descripcion,
                nombre: h.nombre,
                cantidad: 0,
                precio: precio !== null ? Number(precio) : 0,
                imagen: h.imagen
              }))
            )
          );

          return forkJoin(precioRequests).pipe(
            map((hamburguesasConPrecio) => ({ hamburguesasConPrecio, pedido }))
          );
        })
      )
      .subscribe({
        next: ({ hamburguesasConPrecio, pedido }) => {
          this.hamburguesas = hamburguesasConPrecio;

          if (this.isEditing) {
            if (!pedido) {
              this.toastr.error('Error al cargar el pedido', 'Error');
              return;
            }
            this.hidratarPedidoEnEdicion(pedido);
          }
        },
        error: () => {
          this.toastr.error('Error al cargar los datos del menú', 'Error');
        }
      });
  }

  private hidratarPedidoEnEdicion(pedido: Pedido): void {
    this.modalidad = pedido.modalidad;
    this.idCliente = pedido.idCliente;
    this.clienteEncontrado = true;

    const cantidadesPorId = new Map<number, { cantidad: number; precioUnitario?: number }>();
    for (const item of pedido.hamburguesas || []) {
      cantidadesPorId.set(Number(item.idHamburguesa), {
        cantidad: Number(item.cantidad),
        precioUnitario: item.precioUnitario
      });
    }

    for (const h of this.hamburguesas) {
      const match = cantidadesPorId.get(h.idHamburguesa);
      if (match) {
        h.cantidad = match.cantidad;
        if (h.precio === 0 && match.precioUnitario !== undefined) {
          h.precio = Number(match.precioUnitario);
        }
      }
    }

    this.updateSelectedHamburgers();
    this.sincronizarClienteSeleccionado();
  }

  private sincronizarClienteSeleccionado(): void {
    if (!this.isAdmin || !this.idCliente || this.clientes.length === 0) return;
    const found = this.clientes.find((c) => Number(c.idCliente) === Number(this.idCliente));
    if (found) {
      this.seleccionarCliente(found);
    }
  }

  cargarClientes(): void {
    this.clienteService.getListCliente().subscribe({
      next: (response) => {
        this.clientes = response.data || [];
        this.clientesFiltrados = this.clientes;
        this.sincronizarClienteSeleccionado();
      },
      error: () => this.toastr.error('Error al cargar clientes', 'Error')
    });
  }

  filtrarClientes(): void {
    const termino = this.busquedaCliente.toLowerCase().trim();
    if (!termino) {
      this.clientesFiltrados = this.clientes;
    } else {
      this.clientesFiltrados = this.clientes.filter((c) =>
        (c.email ?? '').toLowerCase().includes(termino) ||
        c.idCliente?.toString().includes(termino) ||
        (c.nombre ?? '').toLowerCase().includes(termino) ||
        (c.apellido ?? '').toLowerCase().includes(termino)
      );
    }
    this.mostrarDropdown = true;
  }

  seleccionarCliente(cliente: Cliente): void {
    this.clienteSeleccionado = cliente;
    this.idCliente = cliente.idCliente ?? null;
    this.busquedaCliente = `#${cliente.idCliente} — ${cliente.nombre} ${cliente.apellido}${cliente.email ? ' (' + cliente.email + ')' : ''}`;
    this.clienteEncontrado = true;
    this.mostrarDropdown = false;
    this.mostrarFormRapido = false;
  }

  limpiarSeleccion(): void {
    this.clienteSeleccionado = null;
    this.idCliente = null;
    this.busquedaCliente = '';
    this.clienteEncontrado = false;
    this.clientesFiltrados = this.clientes;
  }

  toggleFormRapido(): void {
    this.mostrarFormRapido = !this.mostrarFormRapido;
    this.nombreRapido = '';
    this.apellidoRapido = '';
    this.telefonoRapido = '';
  }

  registrarClienteRapido(): void {
    if (!this.nombreRapido.trim() || !this.apellidoRapido.trim() || !this.telefonoRapido.trim()) {
      this.toastr.error('Nombre, apellido y teléfono son obligatorios', 'Error');
      return;
    }

    this.clienteService.registroRapido({
      nombre: this.nombreRapido,
      apellido: this.apellidoRapido,
      telefono: this.telefonoRapido
    }).subscribe({
      next: (response) => {
        const cliente = response.data;
        this.toastr.success(`Cliente ${cliente.nombre} ${cliente.apellido} registrado`, 'Éxito');
        this.seleccionarCliente(cliente);
        this.mostrarFormRapido = false;
        this.cargarClientes();
      },
      error: () => this.toastr.error('Error al registrar el cliente', 'Error')
    });
  }

  loginCliente(): void {
    if (!this.emailCliente.trim() || !this.passwordCliente.trim()) {
      this.toastr.error('Debe ingresar un email y contraseña válidos', 'Error');
      return;
    }

    this.clienteService.login(this.emailCliente, this.passwordCliente).subscribe({
      next: (response) => {
        if (response && response.token && response.cliente?.idCliente) {
          this.token = response.token;
          this.idCliente = response.cliente.idCliente;
          this.clienteEncontrado = true;
          this.authService.setClientToken(response.token);
          this.toastr.success('Cliente autenticado exitosamente', 'Éxito');
        } else {
          this.clienteEncontrado = false;
          this.toastr.error('Respuesta inesperada del servidor', 'Error');
        }
      },
      error: (err) => {
        this.clienteEncontrado = false;
        const message = err?.error?.error || err?.error?.message || 'Credenciales inválidas';
        this.toastr.error(message, 'Error');
      }
    });
  }

  toggleRegisterForm(): void {
    this.showRegisterForm = !this.showRegisterForm;
  }

  onQuantityChange(hamburguesa: HamburguesaPedido, cantidad: number): void {
    const parsed = Math.max(0, Math.floor(Number(cantidad) || 0));
    hamburguesa.cantidad = parsed;
    this.updateSelectedHamburgers();
  }

  cambiarCantidad(hamburguesa: HamburguesaPedido, delta: number): void {
    const siguiente = Math.max(0, (Number(hamburguesa.cantidad) || 0) + delta);
    this.onQuantityChange(hamburguesa, siguiente);
  }

  updateSelectedHamburgers(): void {
    this.selectedHamburgers = this.hamburguesas.filter((h) => h.cantidad > 0);
    this.calculateMontoTotal();
  }

  calculateMontoTotal(): void {
    let total = this.selectedHamburgers.reduce((sum, h) => sum + Number(h.precio) * h.cantidad, 0);
    if (this.modalidad === 'DELIVERY') total += Number(this.deliveryValor);
    this.montoTotal = Number(total.toFixed(2));
  }

  submitOrder(): void {
    if (this.submitting) return;

    if (!this.clienteEncontrado || !this.idCliente) {
      this.toastr.error('Debe seleccionar o autenticar un cliente antes de crear el pedido.', 'Error');
      return;
    }
    if (!this.isOrderValid()) {
      this.toastr.error('Debe seleccionar al menos una hamburguesa.', 'Error');
      return;
    }
    if (!this.modalidad.trim()) {
      this.toastr.error('Debe seleccionar una modalidad válida.', 'Error');
      return;
    }

    const pedido: Pedido = {
      modalidad: this.modalidad,
      montoTotal: this.montoTotal,
      estado: 'EN PROCESO',
      idCliente: this.idCliente,
      hamburguesas: this.selectedHamburgers.map((h) => ({
        idHamburguesa: h.idHamburguesa,
        nombre: h.nombre,
        cantidad: h.cantidad
      }))
    };

    if (this.isEditing && this.pedidoId) {
      this.actualizarPedido(pedido);
    } else {
      this.crearPedido(pedido);
    }
  }

  private actualizarPedido(pedido: Pedido): void {
    this.submitting = true;
    this.pedidoService.updatePedido(parseInt(this.pedidoId!, 10), pedido).subscribe({
      next: () => {
        this.submitting = false;
        this.toastr.success('Pedido actualizado exitosamente', 'Éxito');
        this.router.navigate(['/listpedidos']);
      },
      error: (err) => {
        this.submitting = false;
        const msg = err?.error?.message || err?.error?.error || 'Hubo un problema al actualizar el pedido';
        this.toastr.error(msg, 'Error');
      }
    });
  }

  private crearPedido(pedido: Pedido): void {
    this.submitting = true;
    this.pedidoService.createPedido(pedido).subscribe({
      next: (response: any) => {
        this.submitting = false;
        if (response && response.data && response.data.idPedido) {
          localStorage.setItem('pedidoId', response.data.idPedido.toString());
          this.toastr.success('Pedido creado exitosamente', 'Éxito');
          this.isAdmin
            ? this.router.navigate(['/listpedidos'])
            : this.router.navigate(['/confirmacionpedido']);
        } else {
          this.toastr.error('No se pudo obtener el ID del pedido', 'Error');
        }
      },
      error: (err) => {
        this.submitting = false;
        const mensajeBackend = err?.error?.message || err?.error?.error || '';
        if (mensajeBackend.toLowerCase().includes('stock insuficiente')) {
          this.toastr.error(mensajeBackend, 'El pedido no se puede realizar', { timeOut: 8000 });
        } else {
          this.toastr.error(mensajeBackend || 'Hubo un problema al crear el pedido', 'Error');
        }
      }
    });
  }

  isOrderValid(): boolean {
    return this.selectedHamburgers.length > 0;
  }

  goBack(): void {
    this.location.back();
  }
}
