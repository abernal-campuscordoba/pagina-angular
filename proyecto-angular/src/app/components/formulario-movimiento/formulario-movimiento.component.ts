import { Component, effect, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { CategoriaMovimiento, Movimiento, TipoMovimiento } from '../../models/movimiento.model';
import { GastosService } from '../../services/gastos.service';

@Component({
  selector: 'app-formulario-movimiento',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './formulario-movimiento.component.html',
  styleUrl: './formulario-movimiento.component.css',
})
export class FormularioMovimientoComponent {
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
  protected readonly form = inject(FormBuilder).nonNullable.group({
    concepto: ['', [Validators.required, Validators.minLength(2)]],
    cantidad: [0, [Validators.required, Validators.min(Number.MIN_VALUE)]],
    tipo: ['gasto' as TipoMovimiento, Validators.required],
    categoria: ['Alimentación' as CategoriaMovimiento, Validators.required],
    fecha: [this.fechaHoy(), Validators.required],
  });

  constructor() {
    effect(() => {
      const movimiento = this.gastosService.movimientoEnEdicion();
      if (movimiento) {
        this.form.patchValue({
          concepto: movimiento.concepto,
          cantidad: movimiento.cantidad,
          tipo: movimiento.tipo,
          categoria: movimiento.categoria,
          fecha: movimiento.fecha,
        });
      } else {
        this.restablecerFormulario();
      }
    });
  }

  protected guardar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    const valores = this.form.getRawValue();
    if (!Number.isFinite(valores.cantidad) || valores.cantidad <= 0) {
      return;
    }

    const datos: Omit<Movimiento, 'id'> = {
      concepto: valores.concepto.trim(),
      cantidad: valores.cantidad,
      tipo: valores.tipo,
      categoria: valores.categoria,
      fecha: valores.fecha,
    };
    const movimientoEnEdicion = this.gastosService.movimientoEnEdicion();

    if (movimientoEnEdicion) {
      this.gastosService.actualizarMovimiento(movimientoEnEdicion.id, datos);
    } else {
      this.gastosService.agregarMovimiento(datos);
    }

    this.restablecerFormulario();
  }

  protected cancelar(): void {
    this.gastosService.cancelarEdicion();
    this.restablecerFormulario();
  }

  private restablecerFormulario(): void {
    this.form.reset({
      concepto: '',
      cantidad: 0,
      tipo: 'gasto',
      categoria: 'Alimentación',
      fecha: this.fechaHoy(),
    });
  }

  private fechaHoy(): string {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${hoy.getFullYear()}-${mes}-${dia}`;
  }
}
