export type TipoMovimiento = 'ingreso' | 'gasto';

export type CategoriaMovimiento =
  'Nómina' | 'Vivienda' | 'Alimentación' | 'Transporte' | 'Ocio' | 'Salud' | 'Otros';

export interface Movimiento {
  id: string;
  concepto: string;
  cantidad: number;
  tipo: TipoMovimiento;
  categoria: CategoriaMovimiento;
  fecha: string;
}

export interface Presupuesto {
  categoria: CategoriaMovimiento;
  mes: string;
  limite: number;
}
