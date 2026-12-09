import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { CategoriaMovimiento, Presupuesto } from '../../models/movimiento.model';
import { GastosService } from '../../services/gastos.service';

@Component({
  selector: 'app-resumen-dashboard',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './resumen-dashboard.component.html',
  styleUrl: './resumen-dashboard.component.css',
})
export class ResumenDashboardComponent {
  protected readonly gastosService = inject(GastosService);
  protected readonly categorias = [
    'Nómina',
    'Vivienda',
    'Alimentación',
    'Transporte',
    'Ocio',
    'Salud',
    'Otros',
  ] as const satisfies readonly CategoriaMovimiento[];
  protected readonly presupuestoEnEdicion = signal<Presupuesto | null>(null);
  protected readonly presupuestoForm = inject(FormBuilder).nonNullable.group({
    categoria: ['Alimentación' as CategoriaMovimiento, Validators.required],
    limite: [0, [Validators.required, Validators.min(0)]],
  });

  protected formatEuro(cantidad: number): string {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR',
    }).format(cantidad);
  }

  protected formatPercent(porcentaje: number): string {
    return new Intl.NumberFormat('es-ES', {
      maximumFractionDigits: 1,
    }).format(porcentaje);
  }

  protected guardarPresupuesto(): void {
    this.presupuestoForm.markAllAsTouched();
    if (this.presupuestoForm.invalid) {
      return;
    }

    const valores = this.presupuestoForm.getRawValue();
    const anterior = this.presupuestoEnEdicion();
    this.gastosService.guardarPresupuesto({
      categoria: valores.categoria,
      mes: anterior?.mes ?? this.gastosService.mesPresupuestos(),
      limite: valores.limite,
    });
    this.cancelarEdicionPresupuesto();
  }

  protected editarPresupuesto(presupuesto: Presupuesto): void {
    this.presupuestoEnEdicion.set(presupuesto);
    this.presupuestoForm.patchValue({
      categoria: presupuesto.categoria,
      limite: presupuesto.limite,
    });
    this.presupuestoForm.controls.categoria.disable();
  }

  protected eliminarPresupuesto(presupuesto: Presupuesto): void {
    this.gastosService.eliminarPresupuesto(presupuesto.categoria, presupuesto.mes);
    const edicion = this.presupuestoEnEdicion();
    if (edicion?.categoria === presupuesto.categoria && edicion.mes === presupuesto.mes) {
      this.cancelarEdicionPresupuesto();
    }
  }

  protected cancelarEdicionPresupuesto(): void {
    this.presupuestoEnEdicion.set(null);
    this.presupuestoForm.controls.categoria.enable();
    this.presupuestoForm.reset({ categoria: 'Alimentación', limite: 0 });
  }

  protected formatMonth(mes: string): string {
    const fecha = new Date(`${mes}-01T00:00:00`);
    const etiqueta = new Intl.DateTimeFormat('es-ES', {
      month: 'long',
      year: 'numeric',
    }).format(fecha);
    return etiqueta.charAt(0).toLocaleUpperCase() + etiqueta.slice(1);
  }
}
