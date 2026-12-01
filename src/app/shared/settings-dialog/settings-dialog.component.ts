import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ChatMode, HistoryMode } from '../../core/models/app.models';
import { ChatService } from '../../core/services/chat.service';
import { SettingsService } from '../../core/services/settings.service';

@Component({
  selector: 'app-settings-dialog',
  imports: [FormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatSlideToggleModule],
  templateUrl: './settings-dialog.component.html',
  styleUrl: './settings-dialog.component.css'
})
/**
 * Diálogo de Material para cambiar el modo de chat, el historial, el uso de
 * datos mock y la URL del backend. `MatDialogRef` se inyecta para poder cerrarlo.
 */
export class SettingsDialogComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly chatService = inject(ChatService);
  readonly dialogRef = inject(MatDialogRef<SettingsDialogComponent>);

  /** Copias locales enlazadas con `ngModel`; se inicializan en el constructor. */
  chatMode: ChatMode;
  historyMode: HistoryMode;
  useMockData: boolean;
  apiBaseUrl: string;

  /**
   * Copia el estado del servicio en los campos del formulario para no editar
   * directamente el objeto devuelto por el signal (`settings()` es de solo lectura).
   */
  constructor() {
    const current = this.settingsService.settings();
    this.chatMode = current.chatMode;
    this.historyMode = current.historyMode;
    this.useMockData = current.useMockData;
    this.apiBaseUrl = current.apiBaseUrl;
  }

  /**
   * Guarda los cambios con `update()` (que fusiona con la configuración previa),
   * recarga el historial por si cambió `historyMode` y cierra el diálogo.
   */
  save(): void {
    this.settingsService.update({
      chatMode: this.chatMode,
      historyMode: this.historyMode,
      useMockData: this.useMockData,
      apiBaseUrl: this.apiBaseUrl.trim()
    });
    this.chatService.syncHistory();
    this.dialogRef.close();
  }
}
