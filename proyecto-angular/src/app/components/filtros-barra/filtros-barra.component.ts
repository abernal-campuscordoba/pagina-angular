import { Component, computed, inject } from '@angular/core';
import { CategoriaMovimiento, TipoMovimiento } from '../../models/movimiento.model';
import { GastosService } from '../../services/gastos.service';

@Component({
  selector: 'app-filtros-barra',
  standalone: true,
  templateUrl: './filtros-barra.component.html',
  styleUrl: './filtros-barra.component.css',
})
export class FiltrosBarraComponent {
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
  protected readonly hayFiltrosActivos = computed(
    () =>
      this.gastosService.filtroMes() !== 'todos' ||
      this.gastosService.filtroCategoria() !== 'Todas' ||
      this.gastosService.filtroTipo() !== 'todos' ||
      this.gastosService.filtroBusqueda().length > 0,
  );

  protected actualizarBusqueda(event: Event): void {
    this.gastosService.filtroBusqueda.set((event.target as HTMLInputElement).value);
  }

  protected actualizarMes(event: Event): void {
    this.gastosService.filtroMes.set((event.target as HTMLSelectElement).value);
  }

  protected actualizarCategoria(event: Event): void {
    this.gastosService.filtroCategoria.set(
      (event.target as HTMLSelectElement).value as CategoriaMovimiento | 'Todas',
    );
  }

  protected actualizarTipo(event: Event): void {
    this.gastosService.filtroTipo.set(
      (event.target as HTMLSelectElement).value as 'todos' | TipoMovimiento,
    );
  }

  protected formatearMes(mes: string): string {
    const fecha = new Date(`${mes}-01T00:00:00`);
    const etiqueta = new Intl.DateTimeFormat('es-ES', {
      month: 'long',
      year: 'numeric',
    }).format(fecha);
    return etiqueta.charAt(0).toLocaleUpperCase() + etiqueta.slice(1);
  }
}
