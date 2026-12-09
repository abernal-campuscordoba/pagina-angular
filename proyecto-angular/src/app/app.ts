import { Component } from '@angular/core';
import { NavbarComponent } from './components/navbar/navbar.component';
import { ResumenDashboardComponent } from './components/resumen-dashboard/resumen-dashboard.component';
import { TablaMovimientosComponent } from './components/tabla-movimientos/tabla-movimientos.component';

@Component({
  imports: [NavbarComponent, ResumenDashboardComponent, TablaMovimientosComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
}
