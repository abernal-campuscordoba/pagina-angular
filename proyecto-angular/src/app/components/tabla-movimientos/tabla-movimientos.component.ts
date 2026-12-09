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
  private readonly gastosService = inject(GastosService);

  protected readonly movimientos = computed(() =>
    [...this.gastosService.movimientos()].sort((a, b) => b.fecha.localeCompare(a.fecha)),
  );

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

  protected trackMovimiento(_: number, movimiento: Movimiento): string {
    return movimiento.id;
  }
}
