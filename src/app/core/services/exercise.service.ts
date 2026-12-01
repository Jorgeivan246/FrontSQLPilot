import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import { AnimationStep, Exercise, Feedback, Selection } from '../models/app.models';
import { EXERCISE_SEEDS, ExerciseSeed, buildAnimationSteps } from '../mock/exercises.data';
import { SettingsService } from './settings.service';

/** Palabra clave que debe aparecer en la solución de cada tema (para el feedback mock). */
const TOKEN_BY_TOPIC: Record<string, string> = {
  subqueries: 'SELECT',
  'group-by': 'GROUP BY',
  procedures: 'CREATE',
  joins: 'JOIN',
  ctes: 'WITH',
  window: 'OVER'
};

/**
 * Fachada de acceso a ejercicios. Según `Settings.useMockData` responde con datos
 * locales (Observable con retardo) o con llamadas HTTP reales al backend.
 */
@Injectable({ providedIn: 'root' })
export class ExerciseService {
  private readonly http = inject(HttpClient);
  private readonly settingsService = inject(SettingsService);

  /**
   * Busca un ejercicio a partir de la selección del usuario.
   * `of(...).pipe(delay(600))` simula la latencia del endpoint real para que la
   * UI muestre el indicador de carga también en modo mock.
   */
  search(selection: Selection): Observable<Exercise> {
    if (this.settingsService.settings().useMockData) {
      return of(this.mockSearch(selection)).pipe(delay(600));
    }
    return this.http.post<Exercise>(`${this.baseUrl}/exercises/search`, selection);
  }

  /**
   * Obtiene los fotogramas de animación de un ejercicio.
   * Con datos mock usa `buildAnimationSteps()`; si no, consume
   * `GET {apiBaseUrl}/exercises/{id}/animations`.
   */
  animations(exerciseId: string): Observable<AnimationStep[]> {
    if (this.settingsService.settings().useMockData) {
      return of(this.mockAnimations(exerciseId)).pipe(delay(250));
    }
    return this.http.get<AnimationStep[]>(`${this.baseUrl}/exercises/${exerciseId}/animations`);
  }

  /**
   * Evalúa la SQL del usuario. El backend devuelve la corrección; en modo mock
   * se calcula localmente con tres comprobaciones simples.
   */
  feedback(exerciseId: string, sql: string): Observable<Feedback> {
    if (this.settingsService.settings().useMockData) {
      return of(this.mockFeedback(exerciseId, sql)).pipe(delay(700));
    }
    return this.http.post<Feedback>(`${this.baseUrl}/exercises/${exerciseId}/feedback`, { sql });
  }

  /**
   * Getter privado que quita la barra final de `apiBaseUrl` para no generar URLs
   * con `//` al concatenar (expresión regular: una `/` al final de la cadena).
   */
  private get baseUrl(): string {
    return this.settingsService.settings().apiBaseUrl.replace(/\/$/, '');
  }

  /**
   * Busca la semilla que coincide con tema y dificultad. Encadenando `??` se
   * establece un orden de preferencia: coincidencia exacta -> mismo tema ->
   * primer ejercicio del catálogo. Finalmente se sobrescribe `engineId` con el
   * elegido por el usuario mediante spread.
   */
  private mockSearch(selection: Selection): Exercise {
    const seed = EXERCISE_SEEDS.find(item =>
      item.exercise.topicId === selection.topicId && item.exercise.difficultyId === selection.difficultyId
    ) ?? EXERCISE_SEEDS.find(item => item.exercise.topicId === selection.topicId)
      ?? EXERCISE_SEEDS[0];
    return { ...seed.exercise, engineId: selection.engineId };
  }

  /** Busca la semilla del ejercicio y construye sus pasos de animación (función pura). */
  private mockAnimations(exerciseId: string): AnimationStep[] {
    const seed = this.seedById(exerciseId);
    return seed ? buildAnimationSteps(seed) : [];
  }

  /**
   * Corrección simulada: comprueba que la SQL contenga SELECT/CREATE, la palabra
   * clave del tema y que (normalizada) coincida con la solución esperada.
   * `filter(...).length` cuenta cuántas comprobaciones pasaron para calcular
   * `score` y decidir si `correct` es true.
   */
  private mockFeedback(exerciseId: string, sql: string): Feedback {
    const seed = this.seedById(exerciseId);
    const expectedSql = seed?.solutionSql ?? '';
    const token = seed ? TOKEN_BY_TOPIC[seed.exercise.topicId] ?? 'SELECT' : 'SELECT';
    const upper = sql.toUpperCase();
    const checks = [
      { label: 'Sentencia SQL válida', passed: /SELECT|CREATE/i.test(sql), detail: 'La consulta debe empezar con SELECT o CREATE.' },
      { label: `Usa la cláusula ${token}`, passed: upper.includes(token), detail: `La solución correcta utiliza ${token}.` },
      { label: 'Coincide con la solución esperada', passed: this.normalize(sql) === this.normalize(expectedSql), detail: 'Compara tu consulta con la solución esperada.' }
    ];
    const passed = checks.filter(item => item.passed).length;
    return {
      correct: passed === checks.length,
      score: Math.round(passed / checks.length * 100),
      expectedSql,
      explanation: seed?.explanation ?? 'Revisa la solución esperada.',
      checks,
      hints: seed?.exercise.hints ?? []
    };
  }

  /** Localiza la semilla (datos privados del ejercicio) por su id; puede no existir. */
  private seedById(exerciseId: string): ExerciseSeed | undefined {
    return EXERCISE_SEEDS.find(item => item.exercise.id === exerciseId);
  }

  /**
   * Normaliza la SQL antes de compararla: quita espacios de los extremos, pasa a
   * minúsculas, elimina el `;` final y reduce los espacios múltiples a uno solo.
   * Así "SELECT  *  ;" y "select *" se consideran iguales.
   */
  private normalize(sql: string): string {
    return sql.trim().toLowerCase().replace(/;\s*$/, '').replace(/\s+/g, ' ');
  }
}
