import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { ChatMessage, Exercise } from '../models/app.models';
import { Observable, Subscription, concatMap, delay, from, map, of } from 'rxjs';
import { SettingsService } from './settings.service';

const STORAGE_KEY = 'sqlpilot.chat-history';

/**
 * Servicio del chat de ayuda. Soporta dos modos de respuesta (tokens en streaming
 * o respuesta única) y dos modos de historial (memoria o localStorage), según la
 * configuración de SettingsService.
 */
@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly settingsService = inject(SettingsService);
  private readonly http = inject(HttpClient);
  /** Suscripción activa a la respuesta; se guarda para poder cancelarla con `stop()`. */
  private active?: Subscription;

  readonly history = signal<ChatMessage[]>([]);
  readonly sending = signal(false);

  /** Recupera el historial guardado al crear el servicio (una sola vez). */
  constructor() {
    this.syncHistory();
  }

  /**
   * Carga el historial de localStorage solo si `historyMode === 'local'`.
   * Se llama al arrancar y de nuevo desde SettingsDialog al cambiar de modo.
   * `try/catch` protege contra datos corruptos o almacenamiento no disponible.
   */
  syncHistory(): void {
    if (this.settingsService.settings().historyMode !== 'local') {
      return;
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.history.set(JSON.parse(raw) as ChatMessage[]);
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  /**
   * Envía un mensaje del usuario y prepara un mensaje del asistente vacío que se
   * va rellenando a medida que llegan tokens.
   *
   * Detalles TypeScript/Angular:
   * - `this.sending()` lee el signal; evita enviar dos preguntas a la vez.
   * - Se guarda `assistantIndex` porque en streaming el mensaje se va a modificar
   *   por su posición en el array, no por referencia.
   * - `subscribe({ next, complete, error })` es la sintaxis moderna de RxJS 6+.
   *
   * @param prompt Texto escrito por el usuario.
   * @param exercise Ejercicio actual, para dar una respuesta contextualizada.
   */
  send(prompt: string, exercise: Exercise | null): void {
    const text = prompt.trim();
    if (!text || this.sending()) {
      return;
    }
    const messages: ChatMessage[] = [...this.history(), { role: 'user', content: text }];
    this.history.set([...messages, { role: 'assistant', content: '' }]);
    this.sending.set(true);

    const assistantIndex = this.history().length - 1;
    this.active = this.reply(messages, exercise).subscribe({
      next: token => this.append(assistantIndex, token),
      complete: () => this.finish(),
      error: () => {
        this.append(assistantIndex, '[No se pudo obtener la respuesta. Inténtalo de nuevo.]');
        this.finish();
      }
    });
  }

  /** Cancela la respuesta en curso (el `unsubscribe()` ejecuta la limpieza del Observable). */
  stop(): void {
    this.active?.unsubscribe();
    this.finish();
  }

  /** Borra la conversación en memoria y también la copia persistida. */
  clear(): void {
    this.stop();
    this.history.set([]);
    localStorage.removeItem(STORAGE_KEY);
  }

  /** Marca la respuesta como terminada y guarda el historial si el modo es 'local'. */
  private finish(): void {
    this.sending.set(false);
    this.persist();
  }

  /**
   * Añade un token al mensaje del asistente indicado por `index`.
   * `signal.update()` recibe el valor anterior y devuelve el nuevo (similar a
   * `setState(prev => ...)` en React). Se usa `map` + spread para crear un array
   * y un objeto nuevos: los signals detectan el cambio por referencia.
   */
  private append(index: number, token: string): void {
    this.history.update(messages =>
      messages.map((message, position) =>
        position === index ? { ...message, content: message.content + token } : message
      )
    );
  }

  /** Guarda el historial en localStorage solo cuando el usuario eligió `historyMode: 'local'`. */
  private persist(): void {
    if (this.settingsService.settings().historyMode === 'local') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.history()));
    }
  }

  /**
   * Decide cómo obtener la respuesta según las preferencias. Devuelve un
   * `Observable<string>` que emite fragmentos de texto (tokens).
   *
   - Modo mock + single: `of(answer)` emite la respuesta completa tras 600 ms.
   - Modo mock + stream: `from(array)` convierte el array de palabras en un
     Observable y `concatMap` emite cada palabra de una en una con 65 ms entre
     ellas, simulando un stream real.
   - Modo real + single: POST con HttpClient y `map` para extraer `content`.
   - Modo real + stream: `streamFromServer()` con `fetch`, porque HttpClient no
     expone el cuerpo de la respuesta mientras sigue llegando.
   */
  private reply(messages: ChatMessage[], exercise: Exercise | null): Observable<string> {
    const settings = this.settingsService.settings();
    if (settings.useMockData) {
      const answer = this.mockReply(messages[messages.length - 1]?.content ?? '', exercise);
      return settings.chatMode === 'single'
        ? of(answer).pipe(delay(600))
        : from(answer.match(/\S+\s*/g) ?? [answer]).pipe(concatMap(token => of(token).pipe(delay(65))));
    }
    if (settings.chatMode === 'single') {
      return this.http.post<{ content: string }>(`${this.baseUrl}/chat/completions`, {
        exerciseId: exercise?.id ?? null,
        messages
      }).pipe(map(value => value.content));
    }
    return this.streamFromServer(messages, exercise);
  }

  /**
   * Genera una respuesta falsa buscando palabras clave en el prompt (`includes`).
   * `toLowerCase()` permite que coincida aunque el usuario escriba en mayúsculas.
   * La última línea es el valor por defecto cuando no encaja ningún caso.
   */
  private mockReply(prompt: string, exercise: Exercise | null): string {
    const text = prompt.toLowerCase();
    const hint = exercise?.hints[0] ?? 'Divide el problema en pasos pequeños.';
    if (text.includes('solucion') || text.includes('respuesta') || text.includes('resultado')) {
      return `La respuesta completa se muestra en el panel de feedback cuando envías tu consulta. ${hint}`;
    }
    if (text.includes('group') || text.includes('agrup')) {
      return `Para agrupar, escribe GROUP BY con la columna de resumen. Después usa HAVING si necesitas filtrar grupos. ${hint}`;
    }
    if (text.includes('subconsulta') || text.includes('anid')) {
      return `Una subconsulta se ejecuta primero y devuelve un valor o conjunto que la consulta exterior utiliza en WHERE o FROM. ${hint}`;
    }
    if (text.includes('animacion') || text.includes('orden')) {
      return 'El reproductor muestra tres vistas: conjuntos de Venn, iteración fila por fila y orden de ejecución de las cláusulas.';
    }
    return `En «${exercise?.title ?? 'esta consulta'}», empieza identificando las tablas y las columnas del esquema. ${hint}`;
  }

  /**
   * Consume un endpoint SSE/stream con la API `fetch` del navegador y emite cada
   * token al Observable. Pasos: abrir la petición con `AbortController` para poder
   * cancelarla, leer el cuerpo con `getReader()`, decodificar bytes a texto con
   * `TextDecoder`, agrupar líneas en `buffer` (un fragmento puede cortar una
   * línea por la mitad) y parsear las líneas `data: {...}` ignorando `[DONE]`.
   *
   * La función que devuelve `new Observable(...)` es la *teardown callback*: se
   * ejecuta al hacer `unsubscribe()` y aborta la petición HTTP. Es el equivalente
   * moderno a limpiar suscripciones en `ngOnDestroy`.
   */
  private streamFromServer(messages: ChatMessage[], exercise: Exercise | null): Observable<string> {
    return new Observable<string>(subscriber => {
      const controller = new AbortController();
      fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exerciseId: exercise?.id ?? null, messages }),
        signal: controller.signal
      })
        .then(async response => {
          if (!response.ok || !response.body) {
            throw new Error(`HTTP ${response.status}`);
          }
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              break;
            }
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';
            for (const line of lines) {
              const data = line.trim();
              if (!data.startsWith('data:')) {
                continue;
              }
              const payload = data.slice(5).trim();
              if (payload === '[DONE]') {
                continue;
              }
              try {
                const event = JSON.parse(payload) as { token?: string };
                if (event.token) {
                  subscriber.next(event.token);
                }
              } catch {
                continue;
              }
            }
          }
          subscriber.complete();
        })
        .catch(error => subscriber.error(error));
      return () => controller.abort();
    });
  }

  /** URL base del backend sin la barra final, para concatenar endpoints sin `//`. */
  private get baseUrl(): string {
    return this.settingsService.settings().apiBaseUrl.replace(/\/$/, '');
  }
}
