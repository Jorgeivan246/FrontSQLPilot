import { Injectable, inject, signal } from '@angular/core';
import { Exercise, Selection } from '../models/app.models';
import { ExerciseService } from './exercise.service';

/**
 * Estado compartido de la sesión de práctica. Vive en un servicio singleton para
 * que SetupComponent y ChallengeComponent (rutas distintas) vean los mismos datos.
 * Los cuatro signals son el "store": en Angular 15 se usarían propiedades + un
 * BehaviorSubject, con `async` pipe en la plantilla.
 */
@Injectable({ providedIn: 'root' })
export class TrainingService {
  /** `inject()` sustituye a la inyección por parámetro del constructor (Angular 14+). */
  private readonly exerciseService = inject(ExerciseService);

  readonly selection = signal<Selection | null>(null);
  readonly exercise = signal<Exercise | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  /**
   * Guarda la configuración elegida y pide el primer ejercicio.
   * Se llama desde `SetupComponent.next()` al terminar el asistente.
   */
  configure(selection: Selection): void {
    this.selection.set(selection);
    this.loadNext();
  }

  /**
   * Pide al ExerciseService un nuevo ejercicio con la selección actual.
   * Actualiza `loading` antes de la llamada y lo desactiva tanto en éxito como
   * en error; el objeto con `next`/`error` es la forma moderna de `subscribe`.
   * Si aún no hay selección, no hace nada (por eso el `return` inicial).
   */
  loadNext(): void {
    const selection = this.selection();
    if (!selection) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.exerciseService.search(selection).subscribe({
      next: exercise => {
        this.exercise.set(exercise);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No se pudo cargar la consulta. Revisa la conexión con el backend o usa datos mock.');
        this.loading.set(false);
      }
    });
  }
}
