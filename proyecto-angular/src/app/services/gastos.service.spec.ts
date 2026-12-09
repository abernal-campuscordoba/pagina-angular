import { TestBed } from '@angular/core/testing';
import { GastosService } from './gastos.service';

describe('GastosService', () => {
  const clave = 'control_gastos_v1';
  const clavePresupuestos = 'control_gastos_presupuestos_v1';

  beforeEach(() => {
    localStorage.removeItem(clave);
    localStorage.removeItem(clavePresupuestos);
    TestBed.configureTestingModule({});
  });

  it('loads example movements when local storage has no entry', () => {
    const service = TestBed.inject(GastosService);

    expect(service.movimientos().length).toBe(10);
  });

  it('preserves an explicitly empty movements array', () => {
    localStorage.setItem(clave, '[]');

    const service = TestBed.inject(GastosService);

    expect(service.movimientos()).toEqual([]);
  });

  it('applies all filters to the list and dashboard totals', () => {
    const service = TestBed.inject(GastosService);
    service.filtroMes.set('2026-12');
    service.filtroCategoria.set('Alimentación');
    service.filtroTipo.set('gasto');
    service.filtroBusqueda.set('COMPRA');

    expect(service.movimientosFiltrados().map((movimiento) => movimiento.concepto)).toEqual([
      'Compra de alimentación',
      'Compra semanal',
    ]);
    expect(service.totalIngresos()).toBe(0);
    expect(service.totalGastos()).toBeCloseTo(170.6);
    const gastosPorCategoria = service.gastosPorCategoria();
    expect(gastosPorCategoria).toHaveLength(1);
    expect(gastosPorCategoria[0].total).toBeCloseTo(170.6);
    expect(gastosPorCategoria[0].porcentaje).toBe(100);

    service.limpiarFiltros();
    expect(service.movimientosFiltrados().length).toBe(10);
  });

  it('creates, updates, deletes, and persists movements', () => {
    const service = TestBed.inject(GastosService);
    const datos = {
      concepto: 'Compra de prueba',
      cantidad: 12.5,
      tipo: 'gasto' as const,
      categoria: 'Ocio' as const,
      fecha: '2026-12-09',
    };

    service.agregarMovimiento(datos);
    const añadido = service
      .movimientos()
      .find((movimiento) => movimiento.concepto === datos.concepto);
    expect(añadido).toBeDefined();
    if (!añadido) {
      throw new Error('El movimiento añadido no se encontró.');
    }

    expect(JSON.parse(localStorage.getItem(clave) ?? '[]')).toContainEqual(añadido);
    service.seleccionarParaEditar(añadido);
    service.actualizarMovimiento(añadido.id, { ...datos, concepto: 'Compra actualizada' });
    expect(service.movimientoEnEdicion()).toBeNull();
    expect(service.movimientos().find((movimiento) => movimiento.id === añadido.id)?.concepto).toBe(
      'Compra actualizada',
    );

    service.seleccionarParaEditar(añadido);
    service.eliminarMovimiento(añadido.id);
    expect(service.movimientos().some((movimiento) => movimiento.id === añadido.id)).toBe(false);
    expect(service.movimientoEnEdicion()).toBeNull();
    expect(JSON.parse(localStorage.getItem(clave) ?? '[]')).not.toContainEqual(
      expect.objectContaining({ id: añadido.id }),
    );
  });

  it('imports valid movements, repairs missing or duplicate ids, and clears filters', async () => {
    const service = TestBed.inject(GastosService);
    service.filtroBusqueda.set('nomina');
    const movimientos = [
      {
        id: 'mismo-id',
        concepto: 'Ingreso importado',
        cantidad: 125,
        tipo: 'ingreso',
        categoria: 'Nómina',
        fecha: '2026-02-28',
      },
      {
        id: 'mismo-id',
        concepto: 'Gasto importado',
        cantidad: 25,
        tipo: 'gasto',
        categoria: 'Ocio',
        fecha: '2024-02-29',
      },
      {
        concepto: 'Otro gasto',
        cantidad: 15,
        tipo: 'gasto',
        categoria: 'Otros',
        fecha: '2026-03-01',
      },
    ];
    const archivo = new File([JSON.stringify(movimientos)], 'movimientos.json', {
      type: 'application/json',
    });

    const resultado = await service.importarJSON(archivo, true);

    expect(resultado.ok).toBe(true);
    expect(resultado.mensaje).toContain('3 movimientos');
    expect(service.movimientos()).toHaveLength(3);
    expect(new Set(service.movimientos().map(({ id }) => id)).size).toBe(3);
    expect(service.movimientos().map(({ id }) => id)).toContain('mismo-id');
    expect(service.filtroBusqueda()).toBe('');
    expect(JSON.parse(localStorage.getItem(clave) ?? '[]')).toEqual(service.movimientos());
  });

  it('rejects invalid dates without changing existing movements', async () => {
    const service = TestBed.inject(GastosService);
    const movimientosOriginales = service.movimientos();
    const archivo = new File(
      [
        JSON.stringify([
          {
            concepto: 'Fecha no válida',
            cantidad: 5,
            tipo: 'gasto',
            categoria: 'Salud',
            fecha: '2026-02-30',
          },
        ]),
      ],
      'invalido.json',
      { type: 'application/json' },
    );

    const resultado = await service.importarJSON(archivo, true);

    expect(resultado.ok).toBe(false);
    expect(resultado.mensaje).toContain('fecha');
    expect(service.movimientos()).toBe(movimientosOriginales);
  });

  it('prepends imported movements and regenerates ids that already exist', async () => {
    const service = TestBed.inject(GastosService);
    const existente = service.movimientos()[0];
    const archivo = new File(
      [
        JSON.stringify([
          {
            ...existente,
            concepto: 'Movimiento importado',
          },
        ]),
      ],
      'anexar.json',
      { type: 'application/json' },
    );

    const resultado = await service.importarJSON(archivo, false);

    expect(resultado.ok).toBe(true);
    expect(service.movimientos()).toHaveLength(11);
    expect(service.movimientos()[0].concepto).toBe('Movimiento importado');
    expect(service.movimientos()[0].id).not.toBe(existente.id);
    expect(service.movimientos()[1]).toEqual(existente);
  });

  it('calculates monthly budget spending and percentage independently of other filters', () => {
    const service = TestBed.inject(GastosService);
    service.filtroMes.set('2026-12');
    service.filtroCategoria.set('Ocio');
    service.filtroTipo.set('ingreso');
    service.guardarPresupuesto({
      categoria: 'Alimentación',
      mes: '2026-12',
      limite: 200,
    });

    const presupuesto = service.presupuestosDelMes()[0];

    expect(presupuesto.gastado).toBeCloseTo(170.6);
    expect(presupuesto.porcentaje).toBeCloseTo(85.3);
    expect(presupuesto.estado).toBe('aviso');
    expect(JSON.parse(localStorage.getItem(clavePresupuestos) ?? '[]')).toEqual([
      { categoria: 'Alimentación', mes: '2026-12', limite: 200 },
    ]);
  });

  it('handles zero limits without producing an invalid percentage', () => {
    const service = TestBed.inject(GastosService);
    service.filtroMes.set('2026-12');
    service.guardarPresupuesto({
      categoria: 'Nómina',
      mes: '2026-12',
      limite: 0,
    });
    service.guardarPresupuesto({
      categoria: 'Ocio',
      mes: '2026-12',
      limite: 0,
    });

    const presupuestos = service.presupuestosDelMes();
    const sinGasto = presupuestos.find(({ categoria }) => categoria === 'Nómina');
    const conGasto = presupuestos.find(({ categoria }) => categoria === 'Ocio');

    expect(sinGasto?.gastado).toBe(0);
    expect(sinGasto?.porcentaje).toBe(0);
    expect(sinGasto?.estado).toBe('ok');
    expect(conGasto?.porcentaje).toBe(100);
    expect(conGasto?.estado).toBe('excedido');
  });

  it('marks a budget as exceeded when monthly spending is above its limit', () => {
    const service = TestBed.inject(GastosService);
    service.filtroMes.set('2026-12');
    service.guardarPresupuesto({
      categoria: 'Ocio',
      mes: '2026-12',
      limite: 50,
    });

    const presupuesto = service.presupuestosDelMes()[0];

    expect(presupuesto.porcentaje).toBe(130);
    expect(presupuesto.progreso).toBe(100);
    expect(presupuesto.estado).toBe('excedido');
  });
});
