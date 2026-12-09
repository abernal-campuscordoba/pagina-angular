import { computed, Injectable, signal } from '@angular/core';
import { DATOS_INICIALES } from '../data/datos-iniciales';
import { CategoriaMovimiento, Movimiento, Presupuesto } from '../models/movimiento.model';

const CLAVE_ALMACENAMIENTO = 'control_gastos_v1';
const CLAVE_PRESUPUESTOS = 'control_gastos_presupuestos_v1';
const CATEGORIAS_VALIDAS: readonly CategoriaMovimiento[] = [
  'Nómina',
  'Vivienda',
  'Alimentación',
  'Transporte',
  'Ocio',
  'Salud',
  'Otros',
];

type FiltroTipo = 'todos' | Movimiento['tipo'];
type FiltroCategoria = 'Todas' | CategoriaMovimiento;
type EstadoPresupuesto = 'ok' | 'aviso' | 'excedido';

export interface ResultadoImportacion {
  ok: boolean;
  mensaje: string;
}

function copiarDatosIniciales(): Movimiento[] {
  return DATOS_INICIALES.map((movimiento) => ({ ...movimiento }));
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function fechaValida(fecha: string): boolean {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (!coincidencia) {
    return false;
  }

  const año = Number(coincidencia[1]);
  const mes = Number(coincidencia[2]);
  const dia = Number(coincidencia[3]);
  const diasPorMes = [31, esBisiesto(año) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  return mes >= 1 && mes <= 12 && dia >= 1 && dia <= diasPorMes[mes - 1];
}

function esBisiesto(año: number): boolean {
  return año % 4 === 0 && (año % 100 !== 0 || año % 400 === 0);
}

@Injectable({ providedIn: 'root' })
export class GastosService {
  private readonly _movimientos = signal<Movimiento[]>(this.cargarMovimientos());
  private readonly _presupuestos = signal<Presupuesto[]>(this.cargarPresupuestos());

  readonly movimientos = this._movimientos.asReadonly();
  readonly presupuestos = this._presupuestos.asReadonly();

  readonly movimientoEnEdicion = signal<Movimiento | null>(null);

  readonly filtroMes = signal('todos');
  readonly filtroCategoria = signal<FiltroCategoria>('Todas');
  readonly filtroTipo = signal<FiltroTipo>('todos');
  readonly filtroBusqueda = signal('');

  readonly mesPresupuestos = computed(() =>
    this.filtroMes() === 'todos' ? this.fechaActual().slice(0, 7) : this.filtroMes(),
  );

  readonly presupuestosDelMes = computed(() => {
    const mes = this.mesPresupuestos();

    return this._presupuestos()
      .filter((presupuesto) => presupuesto.mes === mes)
      .map((presupuesto) => {
        const gastado = this._movimientos()
          .filter(
            (movimiento) =>
              movimiento.tipo === 'gasto' &&
              movimiento.categoria === presupuesto.categoria &&
              movimiento.fecha.startsWith(mes),
          )
          .reduce((total, movimiento) => total + movimiento.cantidad, 0);
        const porcentaje =
          presupuesto.limite === 0
            ? gastado === 0
              ? 0
              : 100
            : (gastado / presupuesto.limite) * 100;
        const estado: EstadoPresupuesto =
          gastado > presupuesto.limite ? 'excedido' : porcentaje >= 80 ? 'aviso' : 'ok';

        return {
          ...presupuesto,
          gastado,
          porcentaje,
          progreso: Math.min(porcentaje, 100),
          estado,
        };
      });
  });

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

  exportarJSON(): void {
    const contenido = JSON.stringify(this._movimientos(), null, 2);
    this.descargar(contenido, 'application/json', `control-gastos-${this.fechaActual()}.json`);
  }

  exportarCSV(): void {
    const cabeceras = ['ID', 'Fecha', 'Concepto', 'Categoría', 'Tipo', 'Cantidad'];
    const filas = this.movimientosFiltrados().map((movimiento) => [
      movimiento.id,
      movimiento.fecha,
      movimiento.concepto,
      movimiento.categoria,
      movimiento.tipo,
      String(movimiento.cantidad),
    ]);
    const contenido = [cabeceras, ...filas]
      .map((fila) => fila.map((campo) => this.escaparCampoCSV(campo)).join(';'))
      .join('\r\n');

    this.descargar(
      `\uFEFF${contenido}`,
      'text/csv;charset=utf-8;',
      `control-gastos-${this.fechaActual()}.csv`,
    );
  }

  async importarJSON(archivo: File, reemplazar: boolean): Promise<ResultadoImportacion> {
    let texto: string;
    try {
      texto = await archivo.text();
    } catch {
      return { ok: false, mensaje: 'No se pudo leer el archivo seleccionado.' };
    }

    let contenido: unknown;
    try {
      contenido = JSON.parse(texto) as unknown;
    } catch {
      return { ok: false, mensaje: 'El archivo no contiene un JSON válido.' };
    }

    if (!Array.isArray(contenido) || contenido.length === 0) {
      return {
        ok: false,
        mensaje: 'El archivo debe contener un array JSON con al menos un movimiento.',
      };
    }

    const idsUsados = new Set(reemplazar ? [] : this._movimientos().map(({ id }) => id));
    const movimientosImportados: Movimiento[] = [];

    for (const [indice, valor] of contenido.entries()) {
      const error = this.validarMovimiento(valor, indice);
      if (error) {
        return { ok: false, mensaje: error };
      }

      const registro = valor as Record<string, unknown>;
      const idOriginal = registro['id'];
      let id = typeof idOriginal === 'string' ? idOriginal : '';
      if (!id || idsUsados.has(id)) {
        id = this.generarIdUnico(idsUsados);
      }
      idsUsados.add(id);

      movimientosImportados.push({
        id,
        concepto: registro['concepto'] as string,
        cantidad: registro['cantidad'] as number,
        tipo: registro['tipo'] as Movimiento['tipo'],
        categoria: registro['categoria'] as CategoriaMovimiento,
        fecha: registro['fecha'] as string,
      });
    }

    const movimientosNuevos = reemplazar
      ? movimientosImportados
      : [...movimientosImportados, ...this._movimientos()];

    try {
      this.guardarMovimientos(movimientosNuevos);
    } catch (error) {
      const detalle = error instanceof Error ? ` ${error.message}` : '';
      return {
        ok: false,
        mensaje: `No se pudieron guardar los movimientos importados.${detalle}`,
      };
    }

    this.limpiarFiltros();
    this.cancelarEdicion();
    return {
      ok: true,
      mensaje: `Se cargaron ${movimientosImportados.length} movimientos correctamente.`,
    };
  }

  agregarMovimiento(datos: Omit<Movimiento, 'id'>): void {
    const movimiento: Movimiento = {
      ...datos,
      id: this.generarIdUnico(new Set(this._movimientos().map(({ id }) => id))),
    };
    this.guardarMovimientos([...this._movimientos(), movimiento]);
  }

  guardarPresupuesto(presupuesto: Presupuesto): void {
    const presupuestos = this._presupuestos().filter(
      (actual) => actual.categoria !== presupuesto.categoria || actual.mes !== presupuesto.mes,
    );
    this.guardarPresupuestos([...presupuestos, presupuesto]);
  }

  eliminarPresupuesto(categoria: CategoriaMovimiento, mes: string): void {
    this.guardarPresupuestos(
      this._presupuestos().filter(
        (presupuesto) => presupuesto.categoria !== categoria || presupuesto.mes !== mes,
      ),
    );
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
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(movimientos));
    }
    this._movimientos.set(movimientos);
  }

  private guardarPresupuestos(presupuestos: Presupuesto[]): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CLAVE_PRESUPUESTOS, JSON.stringify(presupuestos));
    }
    this._presupuestos.set(presupuestos);
  }

  private validarMovimiento(valor: unknown, indice: number): string | null {
    const prefijo = `El movimiento ${indice + 1}`;
    if (!esObjeto(valor)) {
      return `${prefijo} debe ser un objeto JSON.`;
    }

    if (typeof valor['concepto'] !== 'string' || valor['concepto'].trim().length === 0) {
      return `${prefijo}: el concepto debe ser un texto no vacío.`;
    }
    if (
      typeof valor['cantidad'] !== 'number' ||
      !Number.isFinite(valor['cantidad']) ||
      valor['cantidad'] <= 0
    ) {
      return `${prefijo}: la cantidad debe ser un número finito mayor que 0.`;
    }
    if (valor['tipo'] !== 'ingreso' && valor['tipo'] !== 'gasto') {
      return `${prefijo}: el tipo debe ser "ingreso" o "gasto".`;
    }
    if (
      typeof valor['categoria'] !== 'string' ||
      !CATEGORIAS_VALIDAS.includes(valor['categoria'] as CategoriaMovimiento)
    ) {
      return `${prefijo}: la categoría no es válida.`;
    }
    if (typeof valor['fecha'] !== 'string' || !fechaValida(valor['fecha'])) {
      return `${prefijo}: la fecha debe tener un formato YYYY-MM-DD válido.`;
    }
    if (
      Object.hasOwn(valor, 'id') &&
      (typeof valor['id'] !== 'string' || valor['id'].trim().length === 0)
    ) {
      return `${prefijo}: el id debe ser un texto no vacío cuando se incluye.`;
    }

    return null;
  }

  private generarIdUnico(idsUsados: Set<string>): string {
    let id = crypto.randomUUID();
    while (idsUsados.has(id)) {
      id = crypto.randomUUID();
    }
    return id;
  }

  private escaparCampoCSV(campo: string): string {
    return /[";\r\n]/.test(campo) ? `"${campo.replace(/"/g, '""')}"` : campo;
  }

  private descargar(contenido: string, tipo: string, nombre: string): void {
    const archivo = new Blob([contenido], { type: tipo });
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);

    try {
      enlace.click();
    } finally {
      enlace.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    }
  }

  private fechaActual(): string {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${hoy.getFullYear()}-${mes}-${dia}`;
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

  private cargarPresupuestos(): Presupuesto[] {
    if (typeof localStorage === 'undefined') {
      return [];
    }

    const datosGuardados = localStorage.getItem(CLAVE_PRESUPUESTOS);
    return datosGuardados === null ? [] : (JSON.parse(datosGuardados) as Presupuesto[]);
  }
}
