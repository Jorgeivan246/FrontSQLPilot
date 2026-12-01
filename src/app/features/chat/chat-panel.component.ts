import { AfterViewChecked, Component, ElementRef, ViewChild, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Exercise } from '../../core/models/app.models';
import { ChatService } from '../../core/services/chat.service';

@Component({
  selector: 'app-chat-panel',
  imports: [FormsModule, MatButtonModule, MatIconModule],
  templateUrl: './chat-panel.component.html',
  styleUrl: './chat-panel.component.css'
})
/**
 * Panel de chat con sugerencias rápidas. Recibe el ejercicio del componente
 * padre con el input moderno `input()` (antes `@Input()`).
 */
export class ChatPanelComponent implements AfterViewChecked {
  /** Exercise | null se lee con `this.exercise()`; el valor por defecto es null. */
  readonly exercise = input<Exercise | null>(null);
  /** Servicio compartido: el historial es un signal que la plantilla lee con `chat.history()`. */
  readonly chat = inject(ChatService);
  readonly suggestions = ['¿Cómo empiezo?', 'Dame una pista', 'Explica el orden de ejecución'];

  /** Texto del campo de entrada, enlazado con `ngModel` (propiedad normal, no signal). */
  draft = '';

  /** Referencia al div contenedor de mensajes para poder hacer scroll. */
  @ViewChild('messages', { static: true }) private messages?: ElementRef<HTMLElement>;

  /**
   * Mantiene el scroll abajo cada vez que la vista se actualiza, de modo que se
   * vea el último token llegado durante el streaming.
   */
  ngAfterViewChecked(): void {
    const element = this.messages?.nativeElement;
    if (element) {
      element.scrollTop = element.scrollHeight;
    }
  }

  /**
   * Envía el texto de una sugerencia (si se pasa por parámetro) o lo escrito en
   * el campo. Tras enviar, limpia `draft`. El servicio ignora mensajes vacíos.
   */
  send(text?: string): void {
    const prompt = (text ?? this.draft).trim();
    if (!prompt) {
      return;
    }
    this.chat.send(prompt, this.exercise());
    this.draft = '';
  }
}
