import { computed, effect, Injectable, signal } from '@angular/core';
import { DATOS_INICIALES } from '../data/datos-iniciales';
import { CategoriaMovimiento, Movimiento } from '../models/movimiento.model';

const CLAVE_ALMACENAMIENTO = 'control_gastos_v1';

function copiarDatosIniciales(): Movimiento[] {
  return DATOS_INICIALES.map((movimiento) => ({ ...movimiento }));
}

@Injectable({ providedIn: 'root' })
export class GastosService {
  private readonly _movimientos = signal<Movimiento[]>(this.cargarMovimientos());

  readonly movimientos = this._movimientos.asReadonly();

  readonly totalIngresos = computed(() =>
    this._movimientos()
      .filter((movimiento) => movimiento.tipo === 'ingreso')
      .reduce((total, movimiento) => total + movimiento.cantidad, 0),
  );

  readonly totalGastos = computed(() =>
    this._movimientos()
      .filter((movimiento) => movimiento.tipo === 'gasto')
      .reduce((total, movimiento) => total + movimiento.cantidad, 0),
  );

  readonly balanceTotal = computed(() => this.totalIngresos() - this.totalGastos());

  readonly gastosPorCategoria = computed(() => {
    const gastos = this._movimientos().filter((movimiento) => movimiento.tipo === 'gasto');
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

  constructor() {
    effect(() => {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(this._movimientos()));
      }
    });
  }

  resetearDatosPrueba(): void {
    this._movimientos.set(copiarDatosIniciales());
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
