import { Component, inject } from '@angular/core';
import { GastosService } from '../../services/gastos.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
})
export class NavbarComponent {
  private readonly gastosService = inject(GastosService);

  protected resetearDatos(): void {
    if (window.confirm('¿Quieres restaurar los datos de prueba? Se perderán tus cambios guardados.')) {
      this.gastosService.resetearDatosPrueba();
    }
  }
}
