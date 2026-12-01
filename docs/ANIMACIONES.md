# Animación de consultas: cómo está construida y cómo extenderla

Para el CSS, la paleta y las recetas de `@keyframes`/transiciones, consulta [CSS.md](./CSS.md).

## 1. Flujo de datos

1. `ChallengeComponent` carga los pasos con `ExerciseService.animations(exercise.id)` y los guarda en la signal `animations` (`src/app/features/challenge/challenge.component.ts:30`, `:82`).
2. La plantilla pasa esa señal al reproductor: `<app-animation-player [steps]="animations()" />` (`src/app/features/challenge/challenge.component.html:92`).
3. `ExerciseService.animations()` usa datos mock si `useMockData = true`; si no, llama a `GET {apiBaseUrl}/exercises/{id}/animations` (`src/app/core/services/exercise.service.ts:34`).
4. El reproductor **no calcula nada del SQL**: solo dibuja los pasos que recibe. El backend es el dueño de la explicación.

## 2. Modelo de datos

Definido en `src/app/core/models/app.models.ts:42`:

- `VennStep`: `{ type: 'venn', title, description, sets: [{ label, values }] }`
- `IterationStep`: `{ type: 'iteration', title, description, table, rows, highlightRow, highlightColumn? }`
- `ExecutionOrderStep`: `{ type: 'execution-order', title, description, clauses: [{ order, clause, sql, explanation }] }`
- `AnimationStep` es la unión de los tres (`:73`) y `AnimationType` se deriva de ella (`:74`).

**Un `AnimationStep` es un fotograma**, no una animación completa. `title` y `description` son lo que ve el usuario encima del SVG; el resto son los datos del dibujo.

Ejemplo de un fotograma:

```json
{
  "type": "execution-order",
  "title": "Paso 2: WHERE",
  "description": "Compara cada fila con el valor devuelto.",
  "clauses": [
    { "order": 1, "clause": "Subconsulta", "sql": "SELECT AVG(salario) ...", "explanation": "..." },
    { "order": 2, "clause": "WHERE", "sql": "WHERE salario > 2500", "explanation": "..." }
  ]
}
```

## 3. De dónde salen los fotogramas (modo mock)

`buildAnimationSteps()` en `src/app/core/mock/exercises.data.ts:247` convierte la semilla del ejercicio en una secuencia de pasos:

- **Venn** (`:254`): un paso por conjunto, acumulando `sets: vennSets.slice(0, index + 1)`. Máximo 3 conjuntos.
- **Iteración** (`:266`): un paso por fila, con `rows: rows.slice(0, index + 1)` y `highlightRow: index`. Máximo 6 filas.
- **Orden de ejecución** (`:280`): un paso por cláusula, con `clauses` acumuladas y renumeradas.

Cuando conectes el backend real, él debe devolver esta misma forma: varios pasos por tipo para que el botón **Reproducir** recorra la secuencia.

## 4. El reproductor

Archivo: `src/app/features/animation/animation-player.component.ts`.

Estado (signals):

- `steps` es un *input signal* (`:22`); `selectedType`, `index` y `playing` son signals (`:31`).
- `visibleSteps` filtra por el tipo elegido (`:35`).
- `safeIndex` limita el índice al rango válido (`:37`) y `current` devuelve el fotograma activo (`:39`). Esto evita índices fuera de rango cuando cambia de ejercicio.
- `types` (`:24`) es la lista de botones del selector; agregar un tipo aquí lo hace visible en la UI.

Ciclo de vida:

- Un `effect` vuelve a dibujar cada vez que cambia `current` (`:46`); `afterNextRender` garantiza el primer dibujo (`:52`).
- `togglePlay()` (`:83`) tiene tres caminos: si está reproduciendo → `stop()`; si solo hay **un** paso → vuelve a dibujar ese paso y se detiene a los 1500 ms (`:94`); si hay varios → avanza un paso cada 1800 ms hasta el final (`:106`). Si estabas en el último paso, reinicia en el primero (`:103`).
- `stop()` limpia el temporizador (`:121`); `ngOnDestroy()` también lo hace (`:116`).
- `move()` y `goTo()` mueven el índice (`:73`, `:68`); los puntos bajo el SVG permiten saltar a cualquier paso.

Plantilla: `src/app/features/animation/animation-player.component.html`. El `<div #canvas>` está **siempre** en el DOM (`:43`) para que `@ViewChild(static: true)` funcione; se oculta con CSS cuando no hay pasos.

## 5. Dibujo con D3

`render()` (`:134`) borra el contenido del contenedor, crea un `<svg viewBox="0 0 800 340">` (`:142`) y delega en un método por tipo mediante `switch` (`:146`).

| Método | Qué dibuja |
| --- | --- |
| `drawVenn()` `:157` | Círculos con `d3.schemeTableau10`, posiciones según 1/2/3 conjuntos (`:159`), etiqueta arriba y hasta 4 valores dentro. Cada grupo entra con `opacity` 0→1 escalonado (`:168`). |
| `drawIteration()` `:190` | Cabecera azul con las columnas y una fila por registro; `highlightRow` colorea la fila y `highlightColumn` resalta la celda (`:216`, `:221`). Las filas aparecen con retardo de 130 ms (`:212`). |
| `drawExecution()` `:231` | Tarjetas redondeadas con número, cláusula, SQL y explicación; aparecen con retardo de 220 ms (`:235`). |

Los estilos de texto SVG están en `src/styles.css:4` (**globales**, no en el CSS del componente) porque D3 crea los nodos dinámicamente y la encapsulación de Angular no alcanza a esos elementos.

## 6. Bug corregido

**Síntoma:** al pulsar *Reproducir* no pasaba nada.

**Causa:** `buildAnimationSteps()` generaba un único paso por tipo y `togglePlay()` hacía `return` si `visibleSteps().length < 2`. Además, las transiciones D3 solo ocurrían en el render inicial, así que no había ningún fotograma siguiente que mostrar.

**Corrección:** ahora el mock emite varios fotogramas por tipo (sección 3), `togglePlay()` reinicia desde el paso 1 y avanza con un temporizador, y el caso de un solo paso re-renderiza para volver a ver la transición. Se añadieron además los puntos de navegación y `safeIndex`.

## 7. Cómo añadir otro tipo de animación

1. Crea la interfaz en `src/app/core/models/app.models.ts` con un `type` literal nuevo y añádela a la unión `AnimationStep`. `AnimationType` se actualiza solo.
2. Añade la entrada en `types` (`animation-player.component.ts:24`) con `id`, `label` e `icon` de Material.
3. Escribe un método `drawXxx(svg, step)` y un `case` nuevo en el `switch` de `render()` (`:146`).
4. Si usas texto SVG, define sus clases en `src/styles.css`.
5. Enseña al backend (o a `buildAnimationSteps()` en modo mock) a emitir varios pasos con ese `type`.

_Reglas prácticas:_ pocos fotogramas por tipo (2–6), datos pequeños (el viewBox es fijo), y que cada paso tenga `title`/`description` legibles.

## 8. Parámetros ajustables

| Qué | Dónde | Valor actual |
| --- | --- | --- |
| Velocidad de reproducción | `animation-player.component.ts:112` | 1800 ms por paso |
| Duración del replay de un solo paso | `:99` | 1500 ms |
| Retardos internos D3 | `:168`, `:212`, `:235` | 180 / 130 / 220 ms |
| Tamaño del lienzo | `:142` | `0 0 800 340` |
| Límites de datos por paso | `exercises.data.ts:249`, `:250` / `animation-player.component.ts:232` | 3 conjuntos / 6 filas / 4 cláusulas |

## 9. Documentación dentro del código

Además de este documento, las funciones y métodos clave llevan JSDoc en español:

- `src/app/core/mock/exercises.data.ts`: `ExerciseSeed`, `EXERCISE_SEEDS` y `buildAnimationSteps()` (`:241`), con comentarios breves dentro de cada bucle de generación.
- `src/app/core/services/exercise.service.ts`: `animations()` (`:34`) y `mockAnimations()` (`:61`).
- `src/app/features/challenge/challenge.component.ts`: `prepare()` (`:78`).
- `src/app/features/animation/animation-player.component.ts`: clase y signals (`:10`–`:39`), constructor (`:44`), `selectType()`, `goTo()`, `move()`, `togglePlay()`, `stop()`, `render()` y los tres `draw*()`.

## 10. Verificación

- `npm run build` compila y valida plantillas.
- Prueba manual: inicia sesión → **Configurar** → **Practicar** → pestaña **Animación** → elige un tipo → **Reproducir**. El contador `Paso X de N` debe avanzar y los puntos deben marcar el paso activo.
- Si desactivas *datos mock* en Ajustes, comprueba que `GET /exercises/{id}/animations` devuelve al menos 2 pasos del tipo seleccionado para que la reproducción automática se vea completa.
