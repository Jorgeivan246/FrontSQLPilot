# CSS y animaciones: guía práctica (enfoque backend)

Este documento responde a tres preguntas: **dónde vive cada estilo**, **qué clases existen** y **cómo crear tus propias animaciones**. Cada apartado empieza por la regla práctica y termina con código copiable.

Cada archivo `.css` también está documentado **in situ** con comentarios sobre sus clases, estados y reglas no obvias; esta guía es el índice y el manual de animaciones.

Complemento: [ANIMACIONES.md](./ANIMACIONES.md) explica el flujo de datos, el modelo `AnimationStep` y el reproductor. Aquí nos centramos en **CSS** y en las **transiciones**.

---

## 1. Modelo mental: tres capas

El proyecto no usa Tailwind ni Svelte: es **CSS puro + Angular Material**. Hay tres capas con ámbitos distintos.

| Capa | Archivo | Ámbito | Editarla cuando… |
| --- | --- | --- | --- |
| 1. Tema | `node_modules/@angular/material/prebuilt-themes/azure-blue.css` | Global, lo declara Angular | Nunca (es dependencia) |
| 2. Global | `src/styles.css` | Toda la app, **incluidos los nodos SVG creados por D3** | Estilos SVG (`.viz-*`), variables, `@keyframes`, utilidades de animación, reset |
| 3. Componente | `*.component.css` | Solo la plantilla de ese componente | Layout, colores y estados de los elementos HTML del componente |

El orden de carga está en `angular.json:58-61`: primero el tema de Material y después `src/styles.css`, así que **lo global puede sobrescribir a Material**.

**Regla de oro:** si el elemento está en un `.html`, pon el estilo en el `.css` de ese componente. Si el elemento lo crea D3 con JavaScript, pon el estilo en `src/styles.css`.

### Por qué los estilos de componente no afectan al SVG

Angular usa *encapsulación emulada*: al compilar, añade un atributo tipo `_ngcontent-abc` a cada elemento de la plantilla y a cada selector del CSS del componente (`h3` → `h3[_ngcontent-abc]`). Los nodos que D3 crea en tiempo de ejecución **no llevan ese atributo**, por lo que el CSS del componente no los ve. Es el motivo por el que las clases `.viz-*` están en global (`src/styles.css`).

Otra consecuencia: el selector de un componente suele ganar en especificidad a uno global. Si una regla global no se aplica a un elemento HTML, revisa primero si el componente ya define esa misma propiedad.

---

## 2. Paleta y variables

Todavía no hay un *design system* formal: los colores están repetidos en los CSS de componentes. En `src/styles.css` hay un conjunto de variables en `:root` para código nuevo y para los estilos SVG. Los componentes actuales usan literals; **no hace falta migrarlos** para trabajar.

| Variable | Valor | Uso principal |
| --- | --- | --- |
| `--ink` | `#17324f` | Títulos, barra superior, texto SVG principal |
| `--text` | `#34485f` | Texto de cuerpo, celdas y valores SVG |
| `--muted` | `#708197` | Descripciones, pistas, textos secundarios |
| `--primary` | `#1a4b8c` | Botones activos, enlaces, resaltados, líneas de tabla |
| `--line` | `#e2e8f0` | Bordes de tarjetas, tablas y lienzos |
| `--surface` | `#fbfdff` | Fondo del editor SQL y del lienzo SVG |
| `--dur-fast` / `--dur-base` / `--dur-slow` | `150ms` / `300ms` / `600ms` | Duraciones de las utilidades de animación |

Colores del resto de la app, agrupados por papel:

| Papel | Valores |
| --- | --- |
| Fondo general / paneles | `#f4f7fb`, `#f7fafd`, `#f2f6fb`, `#eef4fc`, `#f5f8fc` |
| Azules de acento | `#4c9aff` (marca), `#e6f0ff` (badge), `#f1f7ff` (selección/tarjetas), `#c9dff7`, `#d6e9ff` (fila resaltada) |
| Verde / éxito | `#2e7d32`, `#2c6b36`, `#d9ead9` |
| Rojo / error | `#c62828`, `#b71c1c`, `#ffebee` |
| Alerta / pendiente | `#f0a500` (borde izquierdo de feedback) |
| Desactivado / tenue | `#90a0b4`, `#cbd8e8`, `#e9eef5`, `#d6e0ec`, `#dde6f1` |
| Sombras | `rgba(25,52,90,0.14)`, `rgba(24,58,96,0.1)`, `rgba(0,0,0,0.15)` |

Los colores de los diagramas de Venn no están en CSS: vienen de `d3.schemeTableau10` (`animation-player.component.ts:166`).

### Forma y espaciado

- **Radios** usados: `9px` (marca), `10px` (botones/alertas), `12px` (step, inputs), `14px` (tarjetas, lienzo), `16px` (panel), `18px`/`20px` (tarjetas grandes y de login), `50%` (círculos y puntos).
- **Espaciado**, múltiplos de 4: `4`, `6`, `8`, `10`, `12`, `14`, `16`, `18`, `24`, `36` px.
- **Fuentes**: `Roboto` para interfaz, `Consolas`/`'Cascadia Code'` para SQL, `font: inherit` en botones personalizados para no perder la fuente del tema.
- **Breakpoints**: `680px` (setup), `800px` (shell), `1050px` (challenge). Por debajo, las rejillas se apilan y los textos secundarios se ocultan.

---

## 3. Mapa de clases por archivo

### `src/styles.css` (global)

| Selector | Qué hace |
| --- | --- |
| `html, body { height: 100% }` | Alto completo para layouts `height: 100%` |
| `body` | Reset de margen, fuente Roboto, fondo y color de texto |
| `.viz-label`, `.viz-value`, `.viz-header`, `.viz-cell`, `.viz-number`, `.viz-clause`, `.viz-sql`, `.viz-note` | Tipografía de los textos SVG. Usan `fill`, no `color` |
| `.viz-cell.highlighted` | Celda resaltada en la tabla de iteración |
| `.anim-*` | Utilidades de animación (sección 6.4) |

### `src/app/app.component.css`

Vacío. El layout se resuelve en `shell.component.css` y en los estilos globales.

### `src/app/features/shell/shell.component.css`

| Selector | Qué hace |
| --- | --- |
| `.topbar` | Barra `sticky` arriba (`z-index: 10`), fondo azul oscuro, sombra |
| `.brand`, `.brand-mark`, `.brand-name` | Logo y nombre de la app |
| `.nav`, `.nav a`, `.nav a.active` | Enlaces de ruta; `.active` añade fondo translúcido |
| `.actions`, `.actions button`, `.user` | Zona derecha de la barra |
| `.content` | Contenedor centrado, `max-width: 1440px`, padding 24px |
| `@media (max-width: 800px)` | Oculta `.action-label` y `.user`, reduce padding |

### `src/app/features/setup/setup.component.css`

| Selector | Qué hace |
| --- | --- |
| `.setup`, `.page-heading` | Contenedor y cabecera del asistente |
| `.progress`, `.step` | Indicador de los 3 pasos |
| `.step.active` / `.step.done` | Paso actual (azul) / completado (verde) |
| `.step-number` | Círculo con el número |
| `.options-card`, `.options` | Tarjeta y rejilla `auto-fill, minmax(210px, 1fr)` |
| `.option`, `:hover`, `.option.selected` | Tarjeta seleccionable con `transition` de borde, elevación y sombra |
| `.option-name`, `.option-desc`, `.option-check` | Contenido de la tarjeta |
| `.wizard-actions`, `.summary` | Botones inferior y resumen |
| `@media (max-width: 680px)` | El progreso pasa a columna |

### `src/app/features/challenge/challenge.component.css`

| Selector | Qué hace |
| --- | --- |
| `.page-heading` | Título y descripción del ejercicio |
| `.grid`, `.left-column`, `.right-column` | Dos columnas; la derecha es `sticky` (`top: 84px`) |
| `.panel`, `.panel h2`, `.panel h3` | Tarjetas de enunciado, esquema, editor, feedback y animación |
| `.statement`, `.table-scroll`, `table`, `th`, `td` | Enunciado y esquema de tablas |
| `textarea` | Editor SQL monoespacio |
| `.editor-actions`, `.hint`, `.score` | Barra inferior del editor |
| `.feedback`, `.feedback.success`, `.checks`, `.check`, `.feedback pre` | Resultado de la corrección |
| `.alert` | Mensaje de error |
| `@media (max-width: 1050px)` | Una sola columna y columna derecha no `sticky` |

### `src/app/features/animation/animation-player.component.css`

| Selector | Qué hace |
| --- | --- |
| `.player`, `.player-head` | Columna flex con separación de 14px |
| `.type-selector`, `.type-button`, `.type-button.active` | Selector de Venn / Iteración / Orden de ejecución |
| `.step-info`, `.badge`, `.description` | contador `Paso X de N`, título y explicación del fotograma |
| `.canvas`, `.canvas.hidden` | Lienzo con `aspect-ratio: 800 / 340`; `.hidden` lo oculta cuando no hay pasos |
| `.step-dots`, `.dot`, `.dot.active` | Puntos de navegación; el activo crece con `transform: scale(1.25)` |
| `.controls`, `.empty` | Botones de reproducción y mensaje sin datos |

Detalle importante: `#canvas` **siempre está en el DOM** (`animation-player.component.html:43`). `@ViewChild(static: true)` lo necesita y D3 vacía su contenido en cada `render()`.

### `src/app/features/chat/chat-panel.component.css`

| Selector | Qué hace |
| --- | --- |
| `.chat`, `.messages` | Columna con historial scrolleable (`max-height: 420px`) |
| `.welcome` | Estado vacío centrado |
| `.message`, `.message.user` | Burbujas alineadas a izquierda / derecha |
| `.role`, `.message.user .role` | Etiqueta del emisor |
| `.suggestions button` | Preguntas sugeridas; `:disabled` baja opacidad |
| `.composer textarea`, `.composer-actions`, `.mode-hint` | Caja de escritura y modo streaming |

### `src/app/features/auth/auth.component.css`

| Selector | Qué hace |
| --- | --- |
| `.auth-page` | Pantalla completa con degradado radial + lineal |
| `.auth-card` | Tarjeta `min(440px, 100%)` con sombra |
| `.brand`, `.brand-mark`, `.brand-name` | Logo en la pantalla de login |
| `h1`, `.subtitle`, `.full-width`, `.submit` | Tipografía y formulario |
| `.error`, `.switch`, `.demo-note` | Error, enlace a la otra pantalla y nota demo |

### `src/app/shared/settings-dialog/settings-dialog.component.css`

`.settings`, `.row`, `.hint`, `.full-width`: layout del diálogo de ajustes.

---

## 4. Cómo se dibuja el SVG (D3)

`render()` (`animation-player.component.ts:134`) borra el lienzo y crea un `<svg viewBox="0 0 800 340">`. Eso significa:

- Trabajas en un **sistema de coordenadas fijo de 800×340**; el CSS solo lo escala con `aspect-ratio` y `width: 100%`. Fuera de ese rango, el contenido se recorta.
- En SVG, el color del texto se pone con **`fill`**, no con `color`. Por eso `.viz-*` usan `font:` (atajo) + `fill`.
- Las clases se asignan con `.attr('class', 'viz-value ...')`, no con `classList` directamente (aunque también funcionaría sobre el nodo DOM).

Los tres métodos de dibujo y sus retardos están en la tabla de [ANIMACIONES.md, sección 5](./ANIMACIONES.md#5-dibujo-con-d3).

---

## 5. Los dos motores de animación

| | **CSS** (`transition` / `@keyframes`) | **D3** (`.transition()`) |
| --- | --- | --- |
| Dónde se escribe | `styles.css` o `.component.css` | `*.component.ts` |
| Qué controla | Elementos HTML del template y nodos SVG con clase global | Atributos SVG (`opacity`, `height`, `x`, `y`…) |
| Cuándo usarlo | Feedback visual simple: hover, activar/desactivar, entrada de tarjetas, pulsos | Fotogramas de la animación SQL que dependen de los datos del backend |
| Ventaja | No toca TypeScript; respeta `prefers-reduced-motion` automáticamente | Se sincroniza con el índice del reproductor y con escalonamientos por fila |

Ya hay ejemplos de ambos en el proyecto:

- **CSS:** `.option` en `setup.component.css:18-21` (`transition: border-color .15s, transform .15s, box-shadow .15s` y `:hover` con `translateY(-2px)`), `.dot.active` en `animation-player.component.css:23`, `.type-button` en `:6-12`.
- **D3:** Venn (`animation-player.component.ts:168`, `delay(i*180)`, `duration(500)`), iteración (`:212`, `delay(i*130)`, `duration(350)`) y orden de ejecución (`:235`, `delay(i*220)`, `duration(420)`).

---

## 6. Crear tus propias animaciones

### 6.1 Utilidades ya disponibles

Definidas en `src/styles.css` (globales, así que funcionan también en SVG):

| Clase | Efecto |
| --- | --- |
| `.anim-fade-in` | Opacidad 0 → 1 |
| `.anim-rise-in` | Opacidad 0 → 1 + subida de 10px |
| `.anim-pop-in` | Opacidad 0 → 1 + escala 0.9 → 1 |
| `.anim-pulse` | Pulso de opacidad infinito (útil para «atención aquí») |
| `.anim-delay-1/2/3` | Retardo de 180 / 360 / 540 ms para escalonar |

Todas usan `animation-fill-mode: both`, por lo que el elemento queda en el estado inicial durante el retardo y en el final al terminar. Además llevan `transform-box: fill-box; transform-origin: center;` para que `scale`/`translate` se comporten igual en nodos SVG que en HTML.

### 6.2 Receta A: animar un elemento del template

No hace falta tocar TypeScript. Añade la clase global en el HTML:

```html
<div class="panel anim-rise-in">
  <h2>Resultado</h2>
</div>
```

Escalonar varios elementos:

```html
@for (item of items(); track item.id; let i = $index) {
  <div class="panel anim-rise-in" [class.anim-delay-1]="i === 1" [class.anim-delay-2]="i === 2">
    {{ item.name }}
  </div>
}
```

Si quieres un efecto nuevo, define el `@keyframes` y la clase en `src/styles.css`, **no en el CSS del componente**, para poder reutilizarla en SVG:

```css
@keyframes sp-slide-left {
  from { opacity: 0; transform: translateX(-12px); }
  to   { opacity: 1; transform: translateX(0); }
}

.anim-slide-left { animation: sp-slide-left var(--dur-base) ease-out both; }
```

> Poner los `@keyframes` en global evita además el límite de tamaño por componente (`anyComponentStyle`: aviso a 4 kB, error a 8 kB, `angular.json:72-76`).

### 6.3 Receta B: animar un nodo creado por D3

Basta con incluir la clase global en el `class` del nodo:

```ts
group.append('text')
  .attr('class', 'viz-value anim-rise-in anim-delay-1')
  .text(value);
```

Como `render()` **recrea el SVG en cada fotograma**, la animación se reinicia sola en cada paso del reproductor. Si en cambio reutilizas nodos, hay que forzar el reinicio:

```ts
node.classList.remove('anim-fade-in');
void node.getBoundingClientRect(); // reflow: obliga al navegador a «olvidar» la animación
node.classList.add('anim-fade-in');
```

En D3 equivaldría a limpiar y volver a poner el atributo `class` antes de la transición.

### 6.4 Receta C: animar un atributo con D3

Cuando el valor depende de los datos del paso (alturas de barras, posiciones, colores), usa una transición D3 dentro de tu método `drawXxx`:

```ts
private drawBars(svg: Svg, step: BarStep): void {
  svg.selectAll<SVGRectElement, number>('rect.bar')
    .data(step.values)
    .join('rect')
    .attr('class', 'bar')
    .attr('x', (_, i) => 40 + i * 70)
    .attr('y', 300)
    .attr('width', 50)
    .attr('height', 0)
    .attr('rx', 6)
    .attr('fill', '#1a4b8c')
    .transition()
    .delay((_, i) => i * 120)
    .duration(400)
    .attr('height', value => value * 2)
    .attr('y', value => 300 - value * 2);
}
```

Patrones-copy/paste:

- **Entrada escalonada:** `.attr('opacity', 0)` → `.transition().delay(i * 130).duration(350).attr('opacity', 1)`.
- **Resaltar un elemento:** cambia `.attr('fill', ...)` o `.attr('stroke', ...)` dentro de la transición; no olvides el valor original para el siguiente fotograma.
- **Movimiento:** `translate` se anima con `.attr('transform', 'translate(x, y)')`, nunca con `style('left', ...)` en SVG.

### 6.5 Velocidades y accesibilidad

| Parámetro | Valor | Dónde |
| --- | --- | --- |
| Avance entre fotogramas | 1800 ms | `animation-player.component.ts:112` |
| Replay de un solo fotograma | 1500 ms | `:99` |
| Retardos D3 | 180 / 130 / 220 ms | `:168`, `:212`, `:235` |
| Duraciones utilidades CSS | 150 / 300 / 600 ms | `:root` en `src/styles.css` |
| Retardos utilidades CSS | 180 / 360 / 540 ms | `.anim-delay-*` |

`src/styles.css` incluye un bloque `@media (prefers-reduced-motion: reduce)` que reduce a `0.01ms` las animaciones y transiciones CSS del sistema. **Las transiciones D3 no se ven afectadas** porque se implementan en JavaScript; si quieres respetar la preferencia, hazlo explícitamente:

```ts
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const duration = reduced ? 0 : 500;
group.transition().duration(duration).attr('opacity', 1);
```

### 6.6 Checklist: añadir un tipo de animación nuevo

1. Define el modelo en `src/app/core/models/app.models.ts` y añádelo a la unión `AnimationStep` ([detalles](./ANIMACIONES.md#7-cómo-añadir-otro-tipo-de-animación)).
2. Añade el botón en `types` (`animation-player.component.ts:24`) y el `case` en el `switch` de `render()` (`:146`).
3. Escribe `drawXxx(svg, step)` con datos acotados al `viewBox` 800×340.
4. Si creas texto SVG, pon sus clases en `src/styles.css`. Si usas `@keyframes`, ponlos ahí también.
5. Añade estados visuales nuevos como clases (`activo`, `resaltado`, `terminado`) y combínalas con `[class.mi-estado]="condicion"` en la plantilla o con `.attr('class', ...)` en D3.
6. Enseña al backend (o a `buildAnimationSteps()` en modo mock) a emitir **varios pasos** de ese tipo; si solo hay uno, el botón *Reproducir* solo rehace la transición ([detalles](./ANIMACIONES.md#6-bug-corregido)).
7. Verifica con `npm run build` y con la prueba manual de la [sección 10](./ANIMACIONES.md#10-verificación).

---

## 7. Problemas típicos

| Síntoma | Causa | Solución |
| --- | --- | --- |
| El CSS del componente no afecta al SVG | Los nodos D3 no tienen el atributo `_ngcontent` | Mover la regla a `src/styles.css` |
| La animación solo se ve la primera vez | La clase sigue puesta, así que no se reinicia | Recrear el nodo (ya lo hace `render()`) o quitar/volver a añadir la clase con un reflow |
| El texto SVG no cambia de fuente o color | Se está usando `color` | Usar `font:` y `fill:` en la clase `.viz-*` |
| La tarjeta aparece invisible al inicio | `animation-fill-mode: both` aplica el estado `from` durante el retardo | Revisar `.anim-delay-*` o cambiar el `from` |
| `translate`/`scale` se ven desplazados en SVG | Origen de transformación distinto | Añadir `transform-box: fill-box; transform-origin: center;` |
| Aviso de tamaño de estilo al compilar | Límite `anyComponentStyle` de 4/8 kB | Sacar los `@keyframes` a `src/styles.css` |
| El autoplay no avanza | Solo hay un fotograma del tipo seleccionado | Emitir al menos 2 pasos desde el backend o el mock |

---

## 8. Verificación

```bash
npm run build
```

Comprueba plantillas y tamaños de estilos. Prueba manual: inicia sesión → **Configurar** → **Practicar** → pestaña **Animación** → elige un tipo → **Reproducir**; el contador debe avanzar y los puntos deben marcar el paso activo. Para una animación nueva, repite la prueba con tu tipo y verifica también con *Preferir movimiento reducido* activado en el sistema.
