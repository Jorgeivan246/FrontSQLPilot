import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { SettingsDialogComponent } from '../../shared/settings-dialog/settings-dialog.component';

@Component({
  selector: 'app-shell',
  imports: [MatButtonModule, MatIconModule, MatToolbarModule, MatTooltipModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.css'
})
/**
 * Layout principal: barra de herramientas, navegación entre pasos y outlet hijo.
 * `auth` es pública porque la plantilla muestra el nombre del usuario.
 */
export class ShellComponent {
  readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  /** Abre el diálogo de preferencias de forma programática (MatDialog). */
  openSettings(): void {
    this.dialog.open(SettingsDialogComponent, { width: '480px', maxWidth: '95vw' });
  }

  /**
   * Cierra la sesión y vuelve al login. `navigate()` devuelve una Promise: el
   * operador `void` indica explícitamente que no esperamos su resultado, para
   * evitar avisos de promesas sin manejar (No-floating-promises).
   */
  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
