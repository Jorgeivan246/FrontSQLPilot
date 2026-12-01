import { Component, ElementRef, OnDestroy, ViewChild, afterNextRender, computed, effect, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import * as d3 from 'd3';
import { AnimationStep, AnimationType, ExecutionOrderStep, IterationStep, VennStep } from '../../core/models/app.models';

/** Selección SVG de D3 compartida por los métodos de dibujo. */
type Svg = d3.Selection<SVGSVGElement, unknown, null, undefined>;

/**
 * Reproductor de animaciones SVG.
 * No interpreta SQL: solo dibuja los `AnimationStep[]` que envía el backend.
 *
 * Equivalencia con Angular 15: el input se declara con `input()` en vez de
 * `@Input()`, y el redibujado con `effect()` en vez de `ngOnChanges()`. El
 * interfaz `OnDestroy` sigue existiendo para limpiar el temporizador.
 */
@Component({
  selector: 'app-animation-player',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './animation-player.component.html',
  styleUrl: './animation-player.component.css'
})
export class AnimationPlayerComponent implements OnDestroy {
  /**
   * Pasos devueltos por el backend; cada uno equivale a un fotograma.
   * `input<T>(valorInicial)` reemplaza a `@Input() steps: AnimationStep[] = []`.
   * Se lee como función (`this.steps()`) y es de solo lectura desde el hijo.
   */
  readonly steps = input<AnimationStep[]>([]);
  /** Botones del selector: añadir una entrada aquí habilita un nuevo tipo en la UI. */
  readonly types: { id: AnimationType; label: string; icon: string }[] = [
    { id: 'venn', label: 'Venn', icon: 'donut_large' },
    { id: 'iteration', label: 'Iteración', icon: 'table_rows' },
    { id: 'execution-order', label: 'Orden de ejecución', icon: 'account_tree' }
  ];

  /** Tipo activo, índice del fotograma y estado de reproducción. */
  readonly selectedType = signal<AnimationType>('venn');
  readonly index = signal(0);
  readonly playing = signal(false);
  /** Solo los pasos del tipo elegido; el autoplay recorre esta lista. */
  readonly visibleSteps = computed(() => this.steps().filter(step => step.type === this.selectedType()));
  /** Índice siempre dentro del rango, aunque cambie el número de pasos al cargar otro ejercicio. */
  readonly safeIndex = computed(() => Math.min(this.index(), Math.max(0, this.visibleSteps().length - 1)));
  /** Fotograma que se está mostrando ahora mismo. */
  readonly current = computed<AnimationStep | null>(() => this.visibleSteps()[this.safeIndex()] ?? null);

  @ViewChild('canvas', { static: true }) private canvas?: ElementRef<HTMLDivElement>;
  private timer?: number;

  /**
   * `effect()` ejecuta `render()` cada vez que cambia el signal `current()`;
   * es el reemplazo moderno de `ngOnChanges()` cuando se trabaja con signals.
   * `afterNextRender()` cubre el primer dibujo: el efecto se ejecuta antes de
   * que `@ViewChild` tenga el elemento del DOM, así que se reprograma tras el
   * primer render (equivalente a `ngAfterViewInit`, pero solo se ejecuta en el
   * navegador y una sola vez).
   */
  constructor() {
    effect(() => {
      const step = this.current();
      if (step) {
        this.render(step);
      }
    });
    afterNextRender(() => {
      const step = this.current();
      if (step) {
        this.render(step);
      }
    });
  }

  /** Cambia el tipo de animación, detiene la reproducción y vuelve al primer paso. */
  selectType(type: AnimationType): void {
    this.stop();
    this.selectedType.set(type);
    this.index.set(0);
  }

  /** Salta al paso indicado por los puntos situados bajo el SVG. */
  goTo(position: number): void {
    this.index.set(position);
  }

  /** Avanza o retrocede un paso, limitado siempre al rango disponible. */
  move(delta: number): void {
    const max = Math.max(0, this.visibleSteps().length - 1);
    this.index.set(Math.min(Math.max(this.safeIndex() + delta, 0), max));
  }

  /**
   * Reproduce o pausa la secuencia de pasos.
   * Con varios pasos avanza cada 1800 ms y para al llegar al final;
   * con un solo paso repite la transición D3 y se detiene a los 1500 ms.
   */
  togglePlay(): void {
    if (this.playing()) {
      this.stop();
      return;
    }
    const total = this.visibleSteps().length;
    if (total === 0) {
      return;
    }
    this.playing.set(true);

    if (total === 1) {
      const step = this.current();
      if (step) {
        this.render(step);
      }
      this.timer = window.setTimeout(() => this.stop(), 1500);
      return;
    }

    if (this.safeIndex() >= total - 1) {
      this.index.set(0);
    }
    this.timer = window.setInterval(() => {
      if (this.safeIndex() >= this.visibleSteps().length - 1) {
        this.stop();
        return;
      }
      this.move(1);
    }, 1800);
  }

  /** Cancela el temporizador cuando se destruye el componente. */
  ngOnDestroy(): void {
    this.stop();
  }

  /** Detiene el temporizador; `setInterval` y `setTimeout` comparten id en el navegador. */
  private stop(): void {
    if (this.timer !== undefined) {
      window.clearInterval(this.timer);
      this.timer = undefined;
    }
    this.playing.set(false);
  }

  /**
   * Limpia el contenedor, crea el SVG de 800x340 y delega en el dibujo correspondiente
   * según el campo `type` del paso.
   * @param step Fotograma que se va a dibujar.
   */
  private render(step: AnimationStep): void {
    const host = this.canvas?.nativeElement;
    if (!host) {
      return;
    }
    d3.select(host).selectAll('*').remove();
    const svg = d3.select(host)
      .append('svg')
      .attr('viewBox', '0 0 800 340')
      .attr('preserveAspectRatio', 'xMidYMid meet')
      .attr('role', 'img');

    switch (step.type) {
      case 'venn': this.drawVenn(svg, step); break;
      case 'iteration': this.drawIteration(svg, step); break;
      case 'execution-order': this.drawExecution(svg, step);
    }
  }

  /**
   * Dibuja hasta tres conjuntos como círculos traslúcidos con sus valores.
   * Las posiciones son fijas y los colores salen de `d3.schemeTableau10`.
   */
  private drawVenn(svg: Svg, step: VennStep): void {
    const sets = step.sets.slice(0, 3);
    const positions = sets.length === 1
      ? [[400, 180]]
      : sets.length === 2 ? [[305, 175], [495, 175]] : [[330, 145], [470, 145], [400, 245]];
    const radius = sets.length === 1 ? 125 : 105;

    sets.forEach((set, i) => {
      const [x, y] = positions[i];
      const color = d3.schemeTableau10[i % d3.schemeTableau10.length];
      const group = svg.append('g').attr('opacity', 0);
      group.transition().delay(i * 180).duration(500).attr('opacity', 1);
      group.append('circle')
        .attr('cx', x).attr('cy', y).attr('r', radius)
        .attr('fill', color).attr('fill-opacity', 0.25)
        .attr('stroke', color).attr('stroke-width', 2);
      group.append('text')
        .attr('x', x).attr('y', y - radius - 12)
        .attr('text-anchor', 'middle').attr('class', 'viz-label')
        .text(set.label);
      set.values.slice(0, 4).forEach((value, position) => {
        group.append('text')
          .attr('x', x).attr('y', y + 10 + position * 20)
          .attr('text-anchor', 'middle').attr('class', 'viz-value')
          .text(value);
      });
    });
  }

  /**
   * Dibuja la tabla del paso: cabecera, filas acumuladas y resaltado de fila/columna.
   * Cada fila aparece con un retardo escalonado mediante transiciones D3.
   */
  private drawIteration(svg: Svg, step: IterationStep): void {
    const rows = step.rows.slice(0, 6);
    const columns = Object.keys(rows[0] ?? {});
    const columnWidth = Math.min(170, 740 / Math.max(columns.length, 1));
    const startX = 40;
    const startY = 70;

    svg.append('text').attr('x', startX).attr('y', 30).attr('class', 'viz-label').text(step.table);

    columns.forEach((column, columnIndex) => {
      svg.append('rect')
        .attr('x', startX + columnIndex * columnWidth).attr('y', startY)
        .attr('width', columnWidth - 4).attr('height', 38).attr('rx', 6)
        .attr('fill', '#1a4b8c');
      svg.append('text')
        .attr('x', startX + columnIndex * columnWidth + 10).attr('y', startY + 25)
        .attr('class', 'viz-header')
        .text(column);
    });

    rows.forEach((row, rowIndex) => {
      const group = svg.append('g').attr('opacity', 0);
      group.transition().delay(rowIndex * 130).duration(350).attr('opacity', 1);
      const y = startY + 44 + rowIndex * 40;
      group.append('rect')
        .attr('x', startX).attr('y', y).attr('width', columns.length * columnWidth - 4).attr('height', 34).attr('rx', 6)
        .attr('fill', rowIndex === step.highlightRow ? '#d6e9ff' : rowIndex % 2 ? '#f5f8fc' : '#ffffff')
        .attr('stroke', rowIndex === step.highlightRow ? '#1a4b8c' : '#e2e8f0');
      columns.forEach((column, columnIndex) => {
        group.append('text')
          .attr('x', startX + columnIndex * columnWidth + 10).attr('y', y + 22)
          .attr('class', column === step.highlightColumn ? 'viz-cell highlighted' : 'viz-cell')
          .text(String(row[column] ?? ''));
      });
    });
  }

  /**
   * Dibuja las cláusulas reveladas hasta el paso actual como tarjetas numeradas.
   * Cada tarjeta muestra el orden, la cláusula, el SQL y su explicación.
   */
  private drawExecution(svg: Svg, step: ExecutionOrderStep): void {
    step.clauses.slice(0, 4).forEach((clause, index) => {
      const y = 14 + index * 80;
      const group = svg.append('g').attr('opacity', 0).attr('transform', `translate(0, ${index * 6})`);
      group.transition().delay(index * 220).duration(420).attr('opacity', 1);
      group.append('rect')
        .attr('x', 36).attr('y', y).attr('width', 728).attr('height', 66).attr('rx', 12)
        .attr('fill', '#f1f7ff').attr('stroke', '#c9dff7');
      group.append('circle')
        .attr('cx', 72).attr('cy', y + 33).attr('r', 20).attr('fill', '#1a4b8c');
      group.append('text')
        .attr('x', 72).attr('y', y + 39).attr('text-anchor', 'middle').attr('class', 'viz-number')
        .text(String(clause.order));
      group.append('text').attr('x', 106).attr('y', y + 26).attr('class', 'viz-clause').text(clause.clause);
      group.append('text').attr('x', 106).attr('y', y + 48).attr('class', 'viz-sql').text(clause.sql);
      group.append('text').attr('x', 500).attr('y', y + 39).attr('class', 'viz-note').text(clause.explanation);
    });
  }
}
