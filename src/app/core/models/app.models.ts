/** Motor de bases de datos disponible en el paso de configuración (PostgreSQL, MySQL...). */
export interface Engine {
  id: string;
  name: string;
  shortName: string;
}

/** Tema de SQL sobre el que se practica (JOINs, GROUP BY, CTEs...). */
export interface Topic {
  id: string;
  name: string;
  description: string;
}

/** Nivel de dificultad. `level` es un literal unions: solo admite 1, 2 o 3. */
export interface Difficulty {
  id: string;
  name: string;
  level: 1 | 2 | 3;
}

/** Los tres ids elegidos por el usuario; se envían al backend para buscar un ejercicio. */
export interface Selection {
  engineId: string;
  topicId: string;
  difficultyId: string;
}

/**
 * Una tabla del esquema del ejercicio.
 * `Record<string, string | number>[]` significa: un array de filas donde cada
 * fila es un objeto con claves arbitrarias (los nombres de columna) y valores
 * texto o número. Es el tipo usado para dibujar la tabla en las animaciones.
 */
export interface SchemaTable {
  table: string;
  columns: string[];
  rows: Record<string, string | number>[];
}

/** Enunciado, esquema y pistas de un ejercicio (sin la solución, que llega en el feedback). */
export interface Exercise {
  id: string;
  engineId: string;
  topicId: string;
  difficultyId: string;
  title: string;
  statement: string;
  schema: SchemaTable[];
  hints: string[];
}

/** Fotograma de diagrama de Venn: conjuntos con sus valores. */
export interface VennStep {
  /** Campo discriminador: permite al reproductor elegir el dibujo con un `switch`. */
  type: 'venn';
  title: string;
  description: string;
  sets: { label: string; values: string[] }[];
}

/** Fotograma de recorrido fila a fila de una tabla. */
export interface IterationStep {
  type: 'iteration';
  title: string;
  description: string;
  table: string;
  rows: Record<string, string | number>[];
  /** Índice (base 0) de la fila resaltada; por eso el dibujo compara con `rowIndex`. */
  highlightRow: number;
  /** Columna resaltada; `?` la hace opcional porque no todas las animaciones la usan. */
  highlightColumn?: string;
}

/** Una cláusula dentro del paso de orden de ejecución. */
export interface ClauseStep {
  order: number;
  clause: string;
  sql: string;
  explanation: string;
}

/** Fotograma que revela las cláusulas en el orden real en que las ejecuta SQL. */
export interface ExecutionOrderStep {
  type: 'execution-order';
  title: string;
  description: string;
  clauses: ClauseStep[];
}

/**
 * Unión discriminada: un paso es de un tipo u otro, nunca varios a la vez.
 * Gracias al campo `type`, al hacer `switch (step.type)` TypeScript sabe qué
 * propiedades existen en cada rama (por eso `step.sets` compila solo en 'venn').
 */
export type AnimationStep = VennStep | IterationStep | ExecutionOrderStep;
/** Extrae los valores literales de `type`: 'venn' | 'iteration' | 'execution-order'. */
export type AnimationType = AnimationStep['type'];

/** Resultado de una comprobación individual de la consulta enviada. */
export interface FeedbackCheck {
  label: string;
  passed: boolean;
  detail: string;
}

/** Corrección devuelta por el backend (o simulada con datos mock). */
export interface Feedback {
  correct: boolean;
  score: number;
  expectedSql: string;
  explanation: string;
  checks: FeedbackCheck[];
  hints: string[];
}

/** Mensaje del chat. `role` solo puede ser 'user' o 'assistant'. */
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** Usuario autenticado que se guarda en localStorage. */
export interface AppUser {
  name: string;
  email: string;
}

/** 'stream' emite tokens poco a poco; 'single' espera una respuesta completa. */
export type ChatMode = 'stream' | 'single';
/** 'memory' conserva el chat solo en memoria; 'local' lo guarda en localStorage. */
export type HistoryMode = 'memory' | 'local';

/** Preferencias del usuario, persistentes en localStorage. */
export interface Settings {
  chatMode: ChatMode;
  historyMode: HistoryMode;
  /** true = respuestas simuladas sin backend; false = llamadas HTTP reales. */
  useMockData: boolean;
  apiBaseUrl: string;
}
