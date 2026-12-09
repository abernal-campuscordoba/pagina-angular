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
});
