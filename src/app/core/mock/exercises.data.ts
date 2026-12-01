import { AnimationStep, Exercise } from '../models/app.models';

/**
 * Datos privados del ejercicio que el backend real no envía al front: solución, explicación
 * y material con el que se construyen los fotogramas de las animaciones.
 */
export interface ExerciseSeed {
  /** Parte pública: es lo que el backend enviaría al front. */
  exercise: Exercise;
  /** Solución exacta, usada por el feedback mock y para comparar la SQL del usuario. */
  solutionSql: string;
  explanation: string;
  /** Material para los fotogramas de "orden de ejecución". */
  execution: { clause: string; sql: string; explanation: string }[];
  /** Material para los fotogramas de Venn. */
  vennSets: { label: string; values: string[] }[];
  /** Material para los fotogramas de iteración fila a fila. */
  iteration: { description: string; highlightRow: number; highlightColumn?: string };
}

/** Catálogo mock: cada semilla alimenta el enunciado, el feedback y las animaciones. */
export const EXERCISE_SEEDS: ExerciseSeed[] = [
  {
    exercise: {
      id: 'ej-sub-01', engineId: 'postgresql', topicId: 'subqueries', difficultyId: 'basico',
      title: 'Salarios por encima de la media',
      statement: 'Muestra el nombre y el salario de los empleados cuyo salario es mayor que el salario promedio de todos los empleados.',
      schema: [{
        table: 'empleados',
        columns: ['id', 'nombre', 'salario', 'departamento_id'],
        rows: [
          { id: 1, nombre: 'Ana', salario: 3200, departamento_id: 1 },
          { id: 2, nombre: 'Luis', salario: 1800, departamento_id: 2 },
          { id: 3, nombre: 'Marta', salario: 2900, departamento_id: 1 },
          { id: 4, nombre: 'Carlos', salario: 2100, departamento_id: 2 }
        ]
      }],
      hints: ['Calcula primero el promedio con AVG.', 'Compara cada salario con el resultado de la subconsulta.']
    },
    solutionSql: 'SELECT nombre, salario FROM empleados WHERE salario > (SELECT AVG(salario) FROM empleados)',
    explanation: 'La subconsulta calcula un único valor promedio y la consulta exterior filtra las filas que lo superan.',
    execution: [
      { clause: 'Subconsulta', sql: 'SELECT AVG(salario) FROM empleados', explanation: 'Se ejecuta primero y devuelve 2500.' },
      { clause: 'FROM', sql: 'FROM empleados', explanation: 'La consulta exterior lee la tabla empleados.' },
      { clause: 'WHERE', sql: 'WHERE salario > 2500', explanation: 'Compara cada fila con el valor devuelto.' },
      { clause: 'SELECT', sql: 'SELECT nombre, salario', explanation: 'Devuelve las columnas solicitadas de las filas que pasaron el filtro.' }
    ],
    vennSets: [
      { label: 'Todos los empleados', values: ['Ana 3200', 'Luis 1800', 'Marta 2900', 'Carlos 2100'] },
      { label: 'Salario > promedio', values: ['Ana 3200', 'Marta 2900'] }
    ],
    iteration: { description: 'Recorre cada empleado y compara su salario con el promedio (2500).', highlightRow: 0, highlightColumn: 'salario' }
  },
  {
    exercise: {
      id: 'ej-grp-01', engineId: 'postgresql', topicId: 'group-by', difficultyId: 'intermedio',
      title: 'Departamentos con más de dos empleados',
      statement: 'Obtén el identificador de departamento y el número de empleados de aquellos departamentos que tengan más de dos empleados.',
      schema: [{
        table: 'empleados',
        columns: ['id', 'nombre', 'departamento_id'],
        rows: [
          { id: 1, nombre: 'Ana', departamento_id: 1 },
          { id: 2, nombre: 'Luis', departamento_id: 2 },
          { id: 3, nombre: 'Marta', departamento_id: 1 },
          { id: 4, nombre: 'Carlos', departamento_id: 1 },
          { id: 5, nombre: 'Elena', departamento_id: 2 }
        ]
      }],
      hints: ['Agrupa por departamento_id.', 'HAVING filtra después de agrupar.']
    },
    solutionSql: 'SELECT departamento_id, COUNT(*) AS total FROM empleados GROUP BY departamento_id HAVING COUNT(*) > 2',
    explanation: 'GROUP BY agrupa las filas, COUNT(*) cuenta cada grupo y HAVING descarta los grupos pequeños.',
    execution: [
      { clause: 'FROM', sql: 'FROM empleados', explanation: 'Lee todas las filas de la tabla.' },
      { clause: 'GROUP BY', sql: 'GROUP BY departamento_id', explanation: 'Forma un grupo por cada departamento.' },
      { clause: 'HAVING', sql: 'HAVING COUNT(*) > 2', explanation: 'Conserva solo los departamentos 1 (3 empleados).' },
      { clause: 'SELECT', sql: 'SELECT departamento_id, COUNT(*) AS total', explanation: 'Proyecta el identificador y el total de cada grupo.' }
    ],
    vennSets: [
      { label: 'Grupos formados', values: ['Depto 1: 3', 'Depto 2: 2'] },
      { label: 'Más de 2 empleados', values: ['Depto 1: 3'] }
    ],
    iteration: { description: 'Cuenta las filas de cada grupo y conserva las que superan dos empleados.', highlightRow: 2, highlightColumn: 'departamento_id' }
  },
  {
    exercise: {
      id: 'ej-pro-01', engineId: 'postgresql', topicId: 'procedures', difficultyId: 'avanzado',
      title: 'Procedimiento de total de salarios',
      statement: 'Escribe un procedimiento llamado total_salarios que reciba un identificador de departamento y devuelva la suma de salarios de ese departamento.',
      schema: [{
        table: 'empleados',
        columns: ['id', 'nombre', 'salario', 'departamento_id'],
        rows: [
          { id: 1, nombre: 'Ana', salario: 3200, departamento_id: 1 },
          { id: 2, nombre: 'Luis', salario: 1800, departamento_id: 2 }
        ]
      }],
      hints: ['Declara un parámetro de entrada.', ' usa SUM con WHERE por departamento.']
    },
    solutionSql: 'CREATE PROCEDURE total_salarios(p_departamento_id INT) AS SELECT SUM(salario) FROM empleados WHERE departamento_id = p_departamento_id',
    explanation: 'El procedimiento encapsula la lógica y devuelve la suma del departamento indicado por parámetro.',
    execution: [
      { clause: 'CREATE', sql: 'CREATE PROCEDURE total_salarios(...)', explanation: 'Registra el procedimiento en la base de datos.' },
      { clause: 'Parámetro', sql: 'p_departamento_id INT', explanation: 'Recibe el departamento a consultar.' },
      { clause: 'WHERE', sql: 'WHERE departamento_id = p_departamento_id', explanation: 'Filtra las filas del departamento.' },
      { clause: 'RETURN', sql: 'SELECT SUM(salario)', explanation: 'Devuelve el total calculado.' }
    ],
    vennSets: [
      { label: 'Parámetro', values: ['p_departamento_id = 1'] },
      { label: 'Filas del procedimiento', values: ['Ana 3200'] }
    ],
    iteration: { description: 'El procedimiento filtra las filas por el parámetro y acumula el salario.', highlightRow: 0, highlightColumn: 'salario' }
  },
  {
    exercise: {
      id: 'ej-join-01', engineId: 'postgresql', topicId: 'joins', difficultyId: 'basico',
      title: 'Empleados con su departamento',
      statement: 'Lista el nombre de cada empleado junto con el nombre de su departamento usando un INNER JOIN.',
      schema: [
        {
          table: 'empleados',
          columns: ['id', 'nombre', 'departamento_id'],
          rows: [
            { id: 1, nombre: 'Ana', departamento_id: 1 },
            { id: 2, nombre: 'Luis', departamento_id: 2 }
          ]
        },
        {
          table: 'departamentos',
          columns: ['id', 'nombre'],
          rows: [
            { id: 1, nombre: 'Ventas' },
            { id: 2, nombre: 'TI' }
          ]
        }
      ],
      hints: ['Une empleados.departamento_id con departamentos.id.', 'Selecciona empleados.nombre y departamentos.nombre.']
    },
    solutionSql: 'SELECT e.nombre, d.nombre FROM empleados e INNER JOIN departamentos d ON e.departamento_id = d.id',
    explanation: 'INNER JOIN combina las filas cuyo departamento_id coincide con un id de departamentos.',
    execution: [
      { clause: 'FROM', sql: 'FROM empleados e', explanation: 'Tabla izquierda del join.' },
      { clause: 'JOIN', sql: 'INNER JOIN departamentos d', explanation: 'Tabla derecha del join.' },
      { clause: 'ON', sql: 'ON e.departamento_id = d.id', explanation: 'Condición de coincidencia.' },
      { clause: 'SELECT', sql: 'SELECT e.nombre, d.nombre', explanation: 'Muestra el nombre del empleado y del departamento.' }
    ],
    vennSets: [
      { label: 'Empleados', values: ['Ana', 'Luis'] },
      { label: 'Departamentos', values: ['Ventas', 'TI'] }
    ],
    iteration: { description: 'Para cada empleado, busca el departamento con el id coincidente.', highlightRow: 0, highlightColumn: 'departamento_id' }
  },
  {
    exercise: {
      id: 'ej-cte-01', engineId: 'postgresql', topicId: 'ctes', difficultyId: 'intermedio',
      title: 'Empleados bien pagados por departamento',
      statement: 'Usa una CTE para seleccionar empleados con salario mayor o igual que 2500 y cuenta cuántos hay por departamento.',
      schema: [{
        table: 'empleados',
        columns: ['id', 'nombre', 'salario', 'departamento_id'],
        rows: [
          { id: 1, nombre: 'Ana', salario: 3200, departamento_id: 1 },
          { id: 2, nombre: 'Luis', salario: 1800, departamento_id: 2 },
          { id: 3, nombre: 'Marta', salario: 2900, departamento_id: 1 }
        ]
      }],
      hints: ['Define la CTE con WITH.', 'Luego agrupa por departamento_id.']
    },
    solutionSql: 'WITH bien_pagados AS (SELECT * FROM empleados WHERE salario >= 2500) SELECT departamento_id, COUNT(*) FROM bien_pagados GROUP BY departamento_id',
    explanation: 'La CTE crea un resultado temporal legible que después se agrupa para contar empleados.',
    execution: [
      { clause: 'WITH', sql: 'WITH bien_pagados AS (...)', explanation: 'Define el conjunto temporal.' },
      { clause: 'CTE', sql: 'SELECT * FROM empleados WHERE salario >= 2500', explanation: 'Filtra los empleados bien pagados.' },
      { clause: 'GROUP BY', sql: 'GROUP BY departamento_id', explanation: 'Agrupa el resultado de la CTE.' },
      { clause: 'SELECT', sql: 'SELECT departamento_id, COUNT(*)', explanation: 'Devuelve el conteo por departamento.' }
    ],
    vennSets: [
      { label: 'Empleados', values: ['Ana', 'Luis', 'Marta'] },
      { label: 'CTE bien_pagados', values: ['Ana', 'Marta'] }
    ],
    iteration: { description: 'La CTE recorre los empleados y conserva los que cumplen el filtro.', highlightRow: 1, highlightColumn: 'salario' }
  },
  {
    exercise: {
      id: 'ej-win-01', engineId: 'postgresql', topicId: 'window', difficultyId: 'avanzado',
      title: 'Ranking de salarios por departamento',
      statement: 'Muestra nombre, departamento y el puesto de cada empleado ordenado por salario descendente dentro de su departamento.',
      schema: [{
        table: 'empleados',
        columns: ['id', 'nombre', 'salario', 'departamento_id'],
        rows: [
          { id: 1, nombre: 'Ana', salario: 3200, departamento_id: 1 },
          { id: 2, nombre: 'Marta', salario: 2900, departamento_id: 1 },
          { id: 3, nombre: 'Luis', salario: 1800, departamento_id: 2 }
        ]
      }],
      hints: [' usa ROW_NUMBER() OVER.', 'Particiona por departamento_id.']
    },
    solutionSql: 'SELECT nombre, departamento_id, ROW_NUMBER() OVER (PARTITION BY departamento_id ORDER BY salario DESC) AS puesto FROM empleados',
    explanation: 'La función de ventana numera las filas dentro de cada partición sin reducir el número de filas.',
    execution: [
      { clause: 'FROM', sql: 'FROM empleados', explanation: 'Lee los empleados.' },
      { clause: 'PARTITION BY', sql: 'PARTITION BY departamento_id', explanation: 'Separa las filas en particiones.' },
      { clause: 'ORDER BY', sql: 'ORDER BY salario DESC', explanation: 'Ordena cada partición de mayor a menor salario.' },
      { clause: 'SELECT', sql: 'ROW_NUMBER() AS puesto', explanation: 'Asigna el número de fila dentro de la partición.' }
    ],
    vennSets: [
      { label: 'Departamento 1', values: ['Ana', 'Marta'] },
      { label: 'Departamento 2', values: ['Luis'] }
    ],
    iteration: { description: 'Recorre cada partición y asigna un puesto según el salario.', highlightRow: 0, highlightColumn: 'salario' }
  },
  {
    exercise: {
      id: 'ej-sub-02', engineId: 'postgresql', topicId: 'subqueries', difficultyId: 'avanzado',
      title: 'Empleados del departamento con más empleados',
      statement: 'Obtén nombre y departamento_id de los empleados que pertenecen al departamento con más empleados.',
      schema: [{
        table: 'empleados',
        columns: ['id', 'nombre', 'departamento_id'],
        rows: [
          { id: 1, nombre: 'Ana', departamento_id: 1 },
          { id: 2, nombre: 'Marta', departamento_id: 1 },
          { id: 3, nombre: 'Luis', departamento_id: 2 }
        ]
      }],
      hints: ['La subconsulta puede devolver varios departamentos.', ' usa IN en lugar de =.']
    },
    solutionSql: 'SELECT nombre, departamento_id FROM empleados WHERE departamento_id IN (SELECT departamento_id FROM empleados GROUP BY departamento_id ORDER BY COUNT(*) DESC LIMIT 1)',
    explanation: 'La subconsulta devuelve el departamento más numeroso y el filtro IN selecciona sus empleados.',
    execution: [
      { clause: 'Subconsulta', sql: 'SELECT departamento_id ... LIMIT 1', explanation: 'Encuentra el departamento con más empleados.' },
      { clause: 'FROM', sql: 'FROM empleados', explanation: 'Consultas exterior sobre la tabla completa.' },
      { clause: 'WHERE IN', sql: 'WHERE departamento_id IN (...)', explanation: 'Conserva los empleados de ese departamento.' },
      { clause: 'SELECT', sql: 'SELECT nombre, departamento_id', explanation: 'Devuelve las columnas pedidas.' }
    ],
    vennSets: [
      { label: 'Todos', values: ['Ana', 'Marta', 'Luis'] },
      { label: 'Depto más numeroso', values: ['Ana', 'Marta'] }
    ],
    iteration: { description: 'Compara el departamento de cada fila con el resultado de la subconsulta.', highlightRow: 2, highlightColumn: 'departamento_id' }
  }
];

/**
 * Simula el endpoint GET /exercises/{id}/animations del backend.
 * Genera varios fotogramas por tipo para que «Reproducir» pueda avanzar paso a paso.
 * @param seed Ejercicio con la solución, el esquema y el texto explicativo.
 * @returns Pasos ordenados; el reproductor los filtra por su campo `type`.
 */
export function buildAnimationSteps(seed: ExerciseSeed): AnimationStep[] {
  const firstTable = seed.exercise.schema[0];
  /** `slice()` limita el trabajo: como máximo 3 conjuntos y 6 filas por animación. */
  const vennSets = seed.vennSets.slice(0, 3);
  const rows = firstTable.rows.slice(0, 6);
  /** Array tipado como unión discriminada: cada `push` debe cumplir uno de los 3 tipos. */
  const steps: AnimationStep[] = [];

  // Un paso por conjunto: el último muestra todos los conjuntos acumulados.
  // `_set` no se usa (de ahí el guion bajo); solo interesa el índice para hacer
  // `slice(0, index + 1)` y revelar los conjuntos de uno en uno.
  vennSets.forEach((_set, index) => {
    steps.push({
      type: 'venn',
      title: index === vennSets.length - 1 ? 'Conjuntos de la consulta' : `Conjunto ${index + 1} de ${vennSets.length}`,
      description: index === vennSets.length - 1
        ? 'Todos los conjuntos que intervienen y sus elementos.'
        : 'Añadiendo el siguiente conjunto de la consulta.',
      sets: vennSets.slice(0, index + 1)
    });
  });

  // Un paso por fila: las filas se acumulan y la última queda resaltada.
  rows.forEach((row, index) => {
    const detail = firstTable.columns.map(column => `${column}=${row[column]}`).join(', ');
    steps.push({
      type: 'iteration',
      title: `Fila ${index + 1} de ${rows.length}`,
      description: `${seed.iteration.description} Fila actual: ${detail}.`,
      table: firstTable.table,
      rows: rows.slice(0, index + 1),
      highlightRow: index,
      highlightColumn: seed.iteration.highlightColumn
    });
  });

  // Un paso por cláusula: se revelan en el orden real de ejecución.
  seed.execution.forEach((clause, index) => {
    steps.push({
      type: 'execution-order',
      title: `Paso ${index + 1}: ${clause.clause}`,
      description: clause.explanation,
      // Se numeran las cláusulas visibles hasta ahora: `order` = posición + 1.
      clauses: seed.execution.slice(0, index + 1).map((item, position) => ({ order: position + 1, ...item }))
    });
  });

  return steps;
}
