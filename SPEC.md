# SqlPilot — Especificación (Spec-First)

## SECCIÓN 1 — Visión del producto

MVP de aplicación web en Angular 19 para una plataforma educativa de SQL potenciada por IA, conectada a un backend Java 21 (Spring Boot + Spring AI + MCP) y PostgreSQL. El usuario elige motor, tema y dificultad, resuelve exerciseos con feedback de IA, visualiza animaciones del orden de ejecución y conversa con un LLM.

## SECCIÓN 2 — Usuarios y casos de uso

- Seleccionar motor de BD, tema (subconsultas, GROUP BY, procedimientos almacenados, JOINs, CTEs, funciones de ventana) y nivel de dificultad (básico/intermedio/avanzado).
- Leer el enunciado de una consulta y escribir la solución SQL.
- Elegir el tipo de animación: diagrama de Venn, iteración sobre registros u orden de ejecución.
- Hablar con el LLM sobre la consulta (respuesta en streaming).
- Registrarse e iniciar sesión (la implementación de Keycloak la hace el usuario; el front expone un adapter).
- Recibir feedback del backend, incluida la solución esperada.

## SECCIÓN 3 — Funcionalidades

- **Módulo de configuración**: asistente de 3 pasos (motor, tema, dificultad) sin número fijo de consultas.
- **Módulo de consultas**: enunciado + editor SQL + envío de solución.
- **Módulo de animaciones**: reproductor con pasos enviados por el backend, renderizado con D3.js.
- **Módulo de chat IA**: streaming, historial en memoria con opción de cambiar a localStorage, y opción de cambiar entre streaming y respuesta única desde el panel de ajustes.
- **Módulo de feedback**: el backend devuelve corrección, explicación y consulta esperada.
- **Módulo de autenticación**: pantallas de login/registro sobre un `AuthService` abstracto (adapter de Keycloak por el usuario).
- **Panel de ajustes**: alternar modo de chat, historial, uso de datos mock y URL base de la API.

## SECCIÓN 4 — Flujos de usuario

**Entrenar SQL (happy path)**

1. El usuario inicia sesión (o se registra).
2. Responde el cuestionario: motor, tema, dificultad.
3. Espera a que cargue la consulta generada.
4. Visualiza el enunciado y el esquema de tablas disponible.
5. Elige tipo de animación y reproduce los pasos.
6. Pregunta al LLM por dudas (streaming).
7. Escribe su solución SQL y la envía.
8. Recibe feedback con la solución esperada y puede continuar con otra consulta.

**Flujos de fallo**

- Sin sesión → redirección a `/login` mediante guard.
- Fallo de API → mensaje de error con reintento; los datos mock permiten seguir desarrollando.
- consulta vacía → validación antes de enviar.
- Streaming interrumpido → el fragmento recibido se conserva y se ofrece reintentar.

## SECCIÓN 5 — Arquitectura

- **Frontend**: Angular 19 standalone, Angular Material + CSS puro, rutas lazy-loaded, sin tests unitarios.
- **Estado**: servicios injectables con Signals; sin librería de estado externa.
- **Datos**: capa de repositorios con datos mock en v1; contrato HTTP documentado abajo para conectar el backend real cambiando `useMockData` a `false` y `apiBaseUrl`.
- **Animaciones**: D3.js v7 sobre SVG; los pasos los envía el backend (`AnimationStep[]`).
- **Chat**: transporte `mock` (RxJS token-a-token) o `http` (SSE `fetch`) seleccionable en caliente; historial `memory` o `localStorage` seleccionable en caliente.
- **Autenticación**: `AuthService` abstracto + `MockAuthService` por defecto; sustituir el provider en `app.config.ts` por la implementación Keycloak del usuario.
- **Backend**: Spring Boot 21 / Spring AI / MCP (externo). **BD**: PostgreSQL. **Hosting**: sin decidir.

### Contrato HTTP propuesto (base: `http://localhost:8080/api/v1`)

| Método | Ruta | Request | Response |
| --- | --- | --- | --- |
| POST | `/auth/login` | `{email, password}` | `{token, user}` |
| POST | `/auth/register` | `{name, email, password}` | `{token, user}` |
| POST | `/auth/logout` | — | `204` |
| GET | `/catalog/engines` | — | `Engine[]` |
| GET | `/catalog/topics` | — | `Topic[]` |
| GET | `/catalog/difficulties` | — | `Difficulty[]` |
| POST | `/exercises/search` | `{engineId, topicId, difficultyId}` | `Exercise` |
| GET | `/exercises/{id}/animations` | — | `AnimationStep[]` |
| POST | `/exercises/{id}/feedback` | `{sql}` | `Feedback` |
| POST | `/chat/completions` | `{exerciseId, messages}` | SSE `data: {"token":"..."}` |

### Modelos principales

```ts
type Engine = { id: string; name: string; icon?: string };
type Topic = { id: string; name: string; description: string };
type Difficulty = { id: string; name: string; level: 1 | 2 | 3 };
type Exercise = {
  id: string; engineId: string; topicId: string; difficultyId: string;
  title: string; statement: string; schema: { table: string; columns: string[]; rows: Record<string, string | number>[] }[];
  hints: string[];
};
type AnimationStep =
  | { type: 'venn'; title: string; description: string; sets: { label: string; values: string[] }[] }
  | { type: 'iteration'; title: string; description: string; rows: Record<string, string | number>[]; highlightRow: number; highlightColumn?: string }
  | { type: 'execution-order'; title: string; description: string; clauses: { order: number; clause: string; sql: string; explanation: string }[] };
type Feedback = {
  correct: boolean; score: number; expectedSql: string; explanation: string;
  checks: { label: string; passed: boolean; detail: string }[]; hints: string[];
};
```

## SECCIÓN 6 — Requisitos no funcionales

- **Rendimiento**: carga inicial < 3 s (rutas lazy, animaciones diferidas, sin librerías de estado pesadas).
- **Seguridad**: sesión y datos por usuario; las claves/tokens no se registran en consola; el adapter de Keycloak sustituye al mock sin tocar los componentes.
- **Escalabilidad**: diseño preparado para 1.000 usuarios (servicios stateless en el front, paginación futura en el catálogo).
- **Idioma**: español en la primera versión.
- **Configurabilidad**: modos de chat e historial conmutables desde la UI en cualquier momento.

## Decisiones confirmadas

- Proyecto creado directamente en esta carpeta.
- Angular Material + CSS puro; sin pruebas unitarias; lazy loading.
- Datos mock en v1; endpoints propuestos en esta spec.
- Auth: el usuario implementa Keycloak; el front incluye UI de login/registro sobre un adapter.
- Catálogo inicial editable en `src/app/core/mock/catalog.data.ts`.
- D3.js v7 para animaciones; pasos proporcionados por el backend.
- Chat en streaming con historial en memoria, conmutable a localStorage y a respuesta única.
- El backend entrega todo el feedback y la solución esperada.
