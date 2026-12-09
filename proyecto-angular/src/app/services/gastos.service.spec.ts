import { TestBed } from '@angular/core/testing';
import { GastosService } from './gastos.service';

describe('GastosService', () => {
  const clave = 'control_gastos_v1';

  beforeEach(() => {
    localStorage.removeItem(clave);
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
});
