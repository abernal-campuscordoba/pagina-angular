import { computed, Injectable, signal } from '@angular/core';
import { DATOS_INICIALES } from '../data/datos-iniciales';
import { CategoriaMovimiento, Movimiento } from '../models/movimiento.model';

const CLAVE_ALMACENAMIENTO = 'control_gastos_v1';
type FiltroTipo = 'todos' | Movimiento['tipo'];
type FiltroCategoria = 'Todas' | CategoriaMovimiento;

function copiarDatosIniciales(): Movimiento[] {
  return DATOS_INICIALES.map((movimiento) => ({ ...movimiento }));
}

@Injectable({ providedIn: 'root' })
export class GastosService {
  private readonly _movimientos = signal<Movimiento[]>(this.cargarMovimientos());

  readonly movimientos = this._movimientos.asReadonly();

  readonly movimientoEnEdicion = signal<Movimiento | null>(null);

  readonly filtroMes = signal('todos');
  readonly filtroCategoria = signal<FiltroCategoria>('Todas');
  readonly filtroTipo = signal<FiltroTipo>('todos');
  readonly filtroBusqueda = signal('');

  readonly mesesDisponibles = computed(() =>
    [...new Set(this._movimientos().map((movimiento) => movimiento.fecha.slice(0, 7)))].sort(
      (a, b) => b.localeCompare(a),
    ),
  );

  readonly movimientosFiltrados = computed(() => {
    const mes = this.filtroMes();
    const categoria = this.filtroCategoria();
    const tipo = this.filtroTipo();
    const busqueda = this.filtroBusqueda().trim().toLocaleLowerCase();

    return this._movimientos()
      .filter((movimiento) => mes === 'todos' || movimiento.fecha.startsWith(mes))
      .filter((movimiento) => categoria === 'Todas' || movimiento.categoria === categoria)
      .filter((movimiento) => tipo === 'todos' || movimiento.tipo === tipo)
      .filter(
        (movimiento) =>
          busqueda.length === 0 || movimiento.concepto.toLocaleLowerCase().includes(busqueda),
      )
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  });

  readonly totalIngresos = computed(() =>
    this.movimientosFiltrados()
      .filter((movimiento) => movimiento.tipo === 'ingreso')
      .reduce((total, movimiento) => total + movimiento.cantidad, 0),
  );

  readonly totalGastos = computed(() =>
    this.movimientosFiltrados()
      .filter((movimiento) => movimiento.tipo === 'gasto')
      .reduce((total, movimiento) => total + movimiento.cantidad, 0),
  );

  readonly balanceTotal = computed(() => this.totalIngresos() - this.totalGastos());

  readonly gastosPorCategoria = computed(() => {
    const gastos = this.movimientosFiltrados().filter((movimiento) => movimiento.tipo === 'gasto');
    const totales = new Map<CategoriaMovimiento, number>();

    for (const gasto of gastos) {
      totales.set(gasto.categoria, (totales.get(gasto.categoria) ?? 0) + gasto.cantidad);
    }

    const totalGastos = this.totalGastos();
    return Array.from(totales, ([categoria, total]) => ({
      categoria,
      total,
      porcentaje: totalGastos === 0 ? 0 : (total / totalGastos) * 100,
    })).sort((a, b) => b.total - a.total);
  });

  agregarMovimiento(datos: Omit<Movimiento, 'id'>): void {
    const movimiento: Movimiento = {
      ...datos,
      id: crypto.randomUUID(),
    };
    this.guardarMovimientos([...this._movimientos(), movimiento]);
  }

  actualizarMovimiento(id: string, datos: Omit<Movimiento, 'id'>): void {
    this.guardarMovimientos(
      this._movimientos().map((movimiento) =>
        movimiento.id === id ? { ...datos, id } : movimiento,
      ),
    );
    this.cancelarEdicion();
  }

  eliminarMovimiento(id: string): void {
    this.guardarMovimientos(this._movimientos().filter((movimiento) => movimiento.id !== id));
    if (this.movimientoEnEdicion()?.id === id) {
      this.cancelarEdicion();
    }
  }

  seleccionarParaEditar(movimiento: Movimiento): void {
    this.movimientoEnEdicion.set(movimiento);
  }

  cancelarEdicion(): void {
    this.movimientoEnEdicion.set(null);
  }

  limpiarFiltros(): void {
    this.filtroMes.set('todos');
    this.filtroCategoria.set('Todas');
    this.filtroTipo.set('todos');
    this.filtroBusqueda.set('');
  }

  resetearDatosPrueba(): void {
    this.guardarMovimientos(copiarDatosIniciales());
    this.cancelarEdicion();
  }

  private guardarMovimientos(movimientos: Movimiento[]): void {
    this._movimientos.set(movimientos);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(movimientos));
    }
  }

  private cargarMovimientos(): Movimiento[] {
    if (typeof localStorage === 'undefined') {
      return copiarDatosIniciales();
    }

    const datosGuardados = localStorage.getItem(CLAVE_ALMACENAMIENTO);
    return datosGuardados === null
      ? copiarDatosIniciales()
      : (JSON.parse(datosGuardados) as Movimiento[]);
  }
}
