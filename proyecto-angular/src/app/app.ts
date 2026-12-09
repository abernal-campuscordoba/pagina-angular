import { Component } from '@angular/core';
import { FiltrosBarraComponent } from './components/filtros-barra/filtros-barra.component';
import { FormularioMovimientoComponent } from './components/formulario-movimiento/formulario-movimiento.component';
import { NavbarComponent } from './components/navbar/navbar.component';
import { ResumenDashboardComponent } from './components/resumen-dashboard/resumen-dashboard.component';
import { TablaMovimientosComponent } from './components/tabla-movimientos/tabla-movimientos.component';

@Component({
  imports: [
    NavbarComponent,
    FormularioMovimientoComponent,
    ResumenDashboardComponent,
    FiltrosBarraComponent,
    TablaMovimientosComponent,
  ],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
