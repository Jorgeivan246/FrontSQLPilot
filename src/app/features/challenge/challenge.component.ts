import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { filter } from 'rxjs';
import { AnimationStep, Exercise, Feedback } from '../../core/models/app.models';
import { CatalogService } from '../../core/services/catalog.service';
import { ExerciseService } from '../../core/services/exercise.service';
import { TrainingService } from '../../core/services/training.service';
import { AnimationPlayerComponent } from '../animation/animation-player.component';
import { ChatPanelComponent } from '../chat/chat-panel.component';

@Component({
  selector: 'app-challenge',
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatProgressBarModule, MatTabsModule, AnimationPlayerComponent, ChatPanelComponent],
  templateUrl: './challenge.component.html',
  styleUrl: './challenge.component.css'
})
/**
 * Pantalla de práctica: editor SQL, envío al backend, feedback, animaciones y chat.
 *
 * Claves Angular 19 frente a Angular 15:
 * - `toObservable(signal)` convierte un signal en Observable para poder usar
 *   operadores RxJS con él (antes se usaba directamente un BehaviorSubject).
 * - `takeUntilDestroyed()` cancela la suscripción al destruir el componente;
 *   sustituye el `ngOnDestroy` con `Subscription.unsubscribe()`.
 */
export class ChallengeComponent {
  /** Público porque la plantilla lee `loading`, `error` y `exercise` del servicio. */
  readonly training = inject(TrainingService);
  private readonly exerciseService = inject(ExerciseService);
  private readonly catalog = inject(CatalogService);
  /** Referencia al ciclo de vida, necesaria para `takeUntilDestroyed(this.destroyRef)`. */
  private readonly destroyRef = inject(DestroyRef);

  /** Estado local del componente, todo con signals. */
  readonly sql = signal('');
  readonly feedback = signal<Feedback | null>(null);
  readonly animations = signal<AnimationStep[]>([]);
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);

  /**
   * Reacciona cada vez que llega un ejercicio nuevo (por ejemplo al pulsar
   * "Siguiente"). El `filter` con type guard `(exercise): exercise is Exercise`
   * elimina los `null` y además le dice a TypeScript que dentro del `subscribe`
   * el valor ya es un `Exercise`, no `Exercise | null`.
   * `takeUntilDestroyed()` sin argumentos funciona aquí porque el constructor
   * es un contexto de inyección; en otros métodos hay que pasar `destroyRef`.
   */
  constructor() {
    toObservable(this.training.exercise).pipe(
      filter((exercise): exercise is Exercise => exercise !== null),
      takeUntilDestroyed()
    ).subscribe(exercise => this.prepare(exercise));

    /** Si se entra directamente por URL (sin pasar por Setup), se pide un ejercicio. */
    if (!this.training.exercise()) {
      this.training.loadNext();
    }
  }

  /**
   * Guarda en el signal el texto del `<textarea>`.
   * `event.target` llega como `Event` genérico, por eso se hace un *type
   * assertion* (`as HTMLTextAreaElement`) para acceder a `.value`.
   */
  onSqlInput(event: Event): void {
    this.sql.set((event.target as HTMLTextAreaElement).value);
  }

  /**
   * Envía la consulta para que la evaluen. No hace nada si no hay ejercicio o
   * si el editor está vacío. Durante la petición `submitting` deshabilita el botón.
   * Esta suscripción sí necesita `takeUntilDestroyed(this.destroyRef)` porque
   * `submit()` no es el constructor y no tiene contexto de inyección.
   */
  submit(): void {
    const exercise = this.training.exercise();
    if (!exercise || !this.sql().trim()) {
      return;
    }
    this.submitting.set(true);
    this.error.set(null);
    this.exerciseService.feedback(exercise.id, this.sql())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: feedback => {
          this.feedback.set(feedback);
          this.submitting.set(false);
        },
        error: () => {
          this.error.set('No se pudo evaluar la consulta. Inténtalo de nuevo.');
          this.submitting.set(false);
        }
      });
  }

  /** Limpia editor y mensajes y pide otro ejercicio al servicio compartido. */
  next(): void {
    this.sql.set('');
    this.feedback.set(null);
    this.error.set(null);
    this.training.loadNext();
  }

  /**
   * Prepara la pantalla para un ejercicio recién llegado: reinicia editor y
   * feedback y pide sus fotogramas de animación. El resultado se guarda en el
   * signal `animations`, que el reproductor recibe como input.
   */
  private prepare(exercise: Exercise): void {
    this.sql.set('');
    this.feedback.set(null);
    this.animations.set([]);
    this.exerciseService.animations(exercise.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(steps => this.animations.set(steps));
  }

  /** Delegados en CatalogService para mostrar nombres en la plantilla. */
  engineName(id: string): string {
    return this.catalog.engineName(id);
  }

  /** Igual que `engineName`, para el tema del ejercicio. */
  topicName(id: string): string {
    return this.catalog.topicName(id);
  }

  /** Igual que `engineName`, para la dificultad del ejercicio. */
  difficultyName(id: string): string {
    return this.catalog.difficultyName(id);
  }
}
