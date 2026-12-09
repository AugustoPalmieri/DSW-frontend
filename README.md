# 🍔 Sistema de Gestión Integral de Hamburguesería

## **Universidad Tecnológica Nacional - FRRo**
### **Desarrollo de Software**

## Participantes

| Nombre | Legajo |
|--------|--------|
| Diaz, Iñaki Enrique | 48944 |
| Palmieri, Augusto | 51705 |

<img src="./src/assets/images/admin.png" alt="Imagen presentación" width="600"/>

---

## Tecnologías

- **Angular 13** - Framework principal
- **TypeScript** - Lenguaje de programación
- **HTML5 & CSS3** - Estructura y estilos responsive
- **Bootstrap 5** - Componentes y grillas CSS
- **Angular Forms & Reactive Forms** - Manejo y validación de formularios
- **RxJS** - Programación reactiva
- **ngx-toastr** - Notificaciones
- **Karma + Jasmine** - Tests unitarios
- **Cypress** - Tests end-to-end

---

## Instalación y configuración

### Prerrequisitos

- Node.js 16 o 18+
- npm (incluido con Node.js)

### Instalación

```bash
npm install
```

### Comandos disponibles

- `npm start`: inicia el servidor de desarrollo en `http://localhost:4200/` (no requiere instalar Angular CLI globalmente).
- `npm run build`: compila el proyecto para producción en `dist/`.
- `npm test`: ejecuta los tests unitarios con Karma y Jasmine.

### Configuración del backend

La URL base de la API se define en:

- Desarrollo: `src/environments/environment.ts` (`http://localhost:3000/`)
- Producción: `src/environments/environment.prod.ts`

### Tests E2E (Cypress)

Para ejecutar la prueba de login con credenciales de prueba sin hardcodearlas en el repositorio:

```bash
npx cypress run --env TEST_CLIENT_EMAIL=email@gmail.com,TEST_CLIENT_PASSWORD=tu_clave
```

## Endpoints consumidos

- `/api/clientes/` - Autenticación, recuperación de contraseña y gestión de clientes
- `/api/admin/` - Login de administrador por código de verificación
- `/api/hamburguesas/` - Catálogo de hamburguesas
- `/api/precios/` - Precios de hamburguesas
- `/api/ingredientes/` - Gestión de ingredientes y stock
- `/api/pedidos/` - Creación, listado y estados de pedidos
- `/api/delivery/` - Costo de envío
- `/api/contacto` - Formulario de contacto
