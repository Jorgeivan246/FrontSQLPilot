import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { Selection } from '../../core/models/app.models';
import { CatalogService } from '../../core/services/catalog.service';
import { TrainingService } from '../../core/services/training.service';

/** Formato común con el que la plantilla pinta las tarjetas de cada paso. */
interface Option {
  id: string;
  name: string;
  description: string;
}

@Component({
  selector: 'app-setup',
  imports: [MatButtonModule, MatCardModule, MatIconModule],
  templateUrl: './setup.component.html',
  styleUrl: './setup.component.css'
})
/**
 * Asistente de tres pasos (motor -> tema -> dificultad) antes de empezar a
 * practicar. Toda la interactividad se resuelve con signals y `computed()`.
 */
export class SetupComponent {
  private readonly catalog = inject(CatalogService);
  private readonly training = inject(TrainingService);
  private readonly router = inject(Router);

  readonly steps = ['Motor de BD', 'Tema', 'Dificultad'];
  /** Signal con el índice del paso actual (0, 1 o 2). */
  readonly step = signal(0);
  /**
   * Signal con la selección completa. Se inicializa con la primera opción de
   * cada catálogo para que siempre haya una elección válida.
   */
  readonly selection = signal<Selection>({
    engineId: this.catalog.engines()[0].id,
    topicId: this.catalog.topics()[0].id,
    difficultyId: this.catalog.difficulties()[0].id
  });

  /**
   * Estado derivado: en Angular 15 sería un `getter` que recalcula en cada
   * detección de cambios. `computed()` recuerda el resultado y solo vuelve a
   * ejecutarse cuando cambian los signals que lee (`step()` y los catálogos).
   * Devuelve las opciones correspondientes al paso activo.
   */
  readonly options = computed<Option[]>(() => {
    switch (this.step()) {
      case 0:
        return this.catalog.engines().map(item => ({ id: item.id, name: item.name, description: 'Motor sobre el que practicarás.' }));
      case 1:
        return this.catalog.topics().map(item => ({ id: item.id, name: item.name, description: item.description }));
      default:
        return this.catalog.difficulties().map(item => ({ id: item.id, name: item.name, description: `Nivel ${item.level} de complejidad.` }));
    }
  });

  /** Id ya elegido para el paso actual; sirve para marcar la tarjeta activa. */
  readonly selectedId = computed(() => {
    const selection = this.selection();
    switch (this.step()) {
      case 0: return selection.engineId;
      case 1: return selection.topicId;
      default: return selection.difficultyId;
    }
  });

  /** Resumen legible de los tres ids seleccionados, recalculado solo si cambian. */
  readonly summary = computed(() => {
    const selection = this.selection();
    return `${this.catalog.engineName(selection.engineId)} · ${this.catalog.topicName(selection.topicId)} · ${this.catalog.difficultyName(selection.difficultyId)}`;
  });

  /**
   * Guarda la opción elegida en el campo que corresponde al paso actual.
   * El spread (`...current`) conserva las elecciones de los otros dos pasos;
   * si se hiciera `this.selection.set({ engineId: id })` se perderían.
   */
  select(id: string): void {
    const current = this.selection();
    switch (this.step()) {
      case 0: this.selection.set({ ...current, engineId: id }); break;
      case 1: this.selection.set({ ...current, topicId: id }); break;
      default: this.selection.set({ ...current, difficultyId: id });
    }
  }

  /**
   * Retrocede un paso. `update()` deriva el nuevo valor del anterior y
   * `Math.max(0, ...)` evita índices negativos en el primer paso.
   */
  back(): void {
    this.step.update(value => Math.max(0, value - 1));
  }

  /**
   * Avanza al paso siguiente; si ya estamos en el último, guarda la selección
   * en TrainingService (estado compartido con la ruta siguiente) y navega a
   * `/app/challenge`. `void` ignora la Promise de `navigate()`.
   */
  next(): void {
    if (this.step() < this.steps.length - 1) {
      this.step.update(value => value + 1);
      return;
    }
    this.training.configure(this.selection());
    void this.router.navigate(['/app', 'challenge']);
  }
}
