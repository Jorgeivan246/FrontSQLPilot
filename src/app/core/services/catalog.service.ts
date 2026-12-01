import { Injectable, signal } from '@angular/core';
import { Difficulty, Engine, Topic } from '../models/app.models';
import { DIFFICULTIES, ENGINES, TOPICS } from '../mock/catalog.data';

/**
 * Catálogo estático de opciones del paso de configuración.
 * Se expone como signals para que las plantillas reaccionen si algún día se
 * cargan desde el backend; en Angular 15 serían propiedades normales.
 */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  readonly engines = signal<Engine[]>(ENGINES);
  readonly topics = signal<Topic[]>(TOPICS);
  readonly difficulties = signal<Difficulty[]>(DIFFICULTIES);

  /**
   * Traduce un id a su nombre legible.
   * `?.` evita el error si `find` no encuentra nada y `?? id` devuelve el id
   * original como valor de reserva (operador de coalescencia nula, TS 3.7+).
   */
  engineName(id: string): string {
    return this.engines().find(item => item.id === id)?.name ?? id;
  }

  /** Igual que `engineName`, pero para temas. */
  topicName(id: string): string {
    return this.topics().find(item => item.id === id)?.name ?? id;
  }

  /** Igual que `engineName`, pero para niveles de dificultad. */
  difficultyName(id: string): string {
    return this.difficulties().find(item => item.id === id)?.name ?? id;
  }
}
