import { Component, computed, inject } from '@angular/core';
import { Movimiento } from '../../models/movimiento.model';
import { GastosService } from '../../services/gastos.service';

@Component({
  selector: 'app-tabla-movimientos',
  standalone: true,
  templateUrl: './tabla-movimientos.component.html',
  styleUrl: './tabla-movimientos.component.css',
})
export class TablaMovimientosComponent {
  protected readonly gastosService = inject(GastosService);

  protected readonly movimientos = computed(() => this.gastosService.movimientosFiltrados());

  protected formatEuro(cantidad: number): string {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR',
    }).format(cantidad);
  }

  protected formatFecha(fecha: string): string {
    const [year, month, day] = fecha.split('-');
    return `${day}/${month}/${year}`;
  }

  protected editar(movimiento: Movimiento): void {
    this.gastosService.seleccionarParaEditar(movimiento);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected eliminar(movimientoId: string, concepto: string): void {
    if (window.confirm(`¿Eliminar "${concepto}"? Esta acción no se puede deshacer.`)) {
      this.gastosService.eliminarMovimiento(movimientoId);
    }
  }
}
