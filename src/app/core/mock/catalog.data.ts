import { Difficulty, Engine, Topic } from '../models/app.models';

/** Catálogo fijo de motores; en una app real vendría de una API. */
export const ENGINES: Engine[] = [
  { id: 'postgresql', name: 'PostgreSQL', shortName: 'PG' },
  { id: 'mysql', name: 'MySQL', shortName: 'MY' },
  { id: 'sqlserver', name: 'SQL Server', shortName: 'SS' },
  { id: 'oracle', name: 'Oracle', shortName: 'OR' }
];

/** Temas disponibles; sus `id` se usan para buscar ejercicios y calcular feedback. */
export const TOPICS: Topic[] = [
  { id: 'subqueries', name: 'Subconsultas', description: 'Consultas anidadas en SELECT, FROM y WHERE.' },
  { id: 'group-by', name: 'GROUP BY', description: 'Agrupación de filas con funciones de agregación.' },
  { id: 'procedures', name: 'Procedimientos almacenados', description: 'Bloques de código reutilizables en la base de datos.' },
  { id: 'joins', name: 'JOINs', description: 'Combinación de tablas con INNER, LEFT y RIGHT.' },
  { id: 'ctes', name: 'CTEs', description: 'Expresiones de tabla comunes con WITH.' },
  { id: 'window', name: 'Funciones de ventana', description: 'ROW_NUMBER, RANK y particiones sobre el resultado.' }
];

/** Niveles de dificultad ordenados por `level` (1 = básico, 3 = avanzado). */
export const DIFFICULTIES: Difficulty[] = [
  { id: 'basico', name: 'Básico', level: 1 },
  { id: 'intermedio', name: 'Intermedio', level: 2 },
  { id: 'avanzado', name: 'Avanzado', level: 3 }
];
