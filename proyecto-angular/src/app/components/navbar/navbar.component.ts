import { Component, inject, OnDestroy, signal } from '@angular/core';
import { GastosService } from '../../services/gastos.service';

type NotificacionArchivo = { tipo: 'exito' | 'error'; texto: string } | null;

@Component({
  selector: 'app-navbar',
  standalone: true,
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
})
export class NavbarComponent implements OnDestroy {
  private readonly gastosService = inject(GastosService);
  private temporizadorNotificacion: ReturnType<typeof setTimeout> | null = null;

  protected readonly notificacion = signal<NotificacionArchivo>(null);

  ngOnDestroy(): void {
    this.limpiarTemporizador();
  }

  protected exportarJSON(): void {
    this.exportar(() => this.gastosService.exportarJSON(), 'Archivo JSON descargado.');
  }

  protected exportarCSV(): void {
    this.exportar(() => this.gastosService.exportarCSV(), 'Archivo CSV descargado.');
  }

  protected async importarArchivo(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) {
      input.value = '';
      return;
    }

    try {
      const reemplazar =
        this.gastosService.movimientos().length === 0 ||
        window.confirm(
          '¿Quieres reemplazar los movimientos actuales por los del archivo? Pulsa Aceptar para reemplazar o Cancelar para añadirlos a los existentes.',
        );
      const resultado = await this.gastosService.importarJSON(archivo, reemplazar);
      this.mostrarNotificacion({
        tipo: resultado.ok ? 'exito' : 'error',
        texto: resultado.mensaje,
      });
    } catch (error) {
      this.mostrarNotificacion({
        tipo: 'error',
        texto: this.mensajeError(error, 'No se pudo completar la importación.'),
      });
    } finally {
      input.value = '';
    }
  }

  protected resetearDatos(): void {
    if (
      window.confirm('¿Quieres restaurar los datos de prueba? Se perderán tus cambios guardados.')
    ) {
      this.gastosService.resetearDatosPrueba();
    }
  }

  protected cerrarNotificacion(): void {
    this.notificacion.set(null);
    this.limpiarTemporizador();
  }

  private exportar(accion: () => void, mensajeExito: string): void {
    try {
      accion();
      this.mostrarNotificacion({ tipo: 'exito', texto: mensajeExito });
    } catch (error) {
      this.mostrarNotificacion({
        tipo: 'error',
        texto: this.mensajeError(error, 'No se pudo exportar el archivo.'),
      });
    }
  }

  private mostrarNotificacion(notificacion: Exclude<NotificacionArchivo, null>): void {
    this.limpiarTemporizador();
    this.notificacion.set(notificacion);
    this.temporizadorNotificacion = setTimeout(() => {
      this.notificacion.set(null);
      this.temporizadorNotificacion = null;
    }, 4000);
  }

  private limpiarTemporizador(): void {
    if (this.temporizadorNotificacion !== null) {
      clearTimeout(this.temporizadorNotificacion);
      this.temporizadorNotificacion = null;
    }
  }

  private mensajeError(error: unknown, predeterminado: string): string {
    return error instanceof Error ? `${predeterminado} ${error.message}` : predeterminado;
  }
}
