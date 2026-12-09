import { Component, inject } from '@angular/core';
import { GastosService } from '../../services/gastos.service';

@Component({
  selector: 'app-resumen-dashboard',
  standalone: true,
  templateUrl: './resumen-dashboard.component.html',
  styleUrl: './resumen-dashboard.component.css',
})
export class ResumenDashboardComponent {
  protected readonly gastosService = inject(GastosService);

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
}
