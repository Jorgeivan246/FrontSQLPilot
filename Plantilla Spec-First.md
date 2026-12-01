# **Plantilla Spec-First para IA**

## **Estructura tu proyecto antes de escribir una línea de código o prompt**

### **SECCIÓN 1 — Visión del producto**

Un mvp  app web en angular 19 para  un backend en java 21 de una plataforma educativa de SQL potenciada por IA

### **SECCIÓN 2 — Usuarios y casos de uso**

* **Usuario :** Elije el motor de bd, Si va a estudiar subconsulta , consultas con group by o procedimientos almacenados de una lista de posibles opciones 

* **Usuario:** Poder leer el enunciado de la consulta SQL y escribir la consulta  
* **Usuario**: Poder visualizar una animación en donde se explica el orden de ejecución de la consulta 

* **Usuario**: Poder elegir el tipo de animación para explicar la consulta, si un diagrama de venn, una iteración sobre registro o el orden de ejecución de la consulta  
* **Usuario:** Poder loguearse e iniciar sesión

	

	

### **SECCIÓN 3 — Funcionalidades**

> **Módulo de consultas**  
> El usuario puede entrenar con ayuda de la IA SQl, la ia le puede responder preguntas mediante un chat 

### **SECCIÓN 4 — Flujos de usuario**

*Los pasos exactos que sigue un usuario para completar cada acción principal. Incluye el flujo cuando todo funciona (happy path) y qué pasa cuando algo falla.*

**Entrenar SQL**

1 El usuario inicia sesión

2: Responde un cuestionario sobre el tipo de preguntas en SQL

3: Espera a que cargue

4: Luego de que carga, visualiza la pregunta de acuerdo a las características ingreso, también

5: el usuario además de ver la pregunta puede elegir el tipo de animación para que sea más claro la solución al problema 

6: El usuario puede hablar con el LLM para preguntarle sobre la consulta

7: El usuario puede ingresar la solución al enunciado de la consulta 

7: El usuario recibe feedback de la consulta ingresada

### **SECCIÓN 5 — Arquitectura**

*La estructura técnica del sistema. Qué componentes necesita, cómo se comunican, qué tecnologías usar.* 

> **Frontend:** Angular(web)

> **Autenticación:** KeyCloack (Pero la implementación la haré yo mismo)

> **Hosting:** Sin decidir

> **Backend**: Se conectara a un backend en spring boot con spring IA, y MCP

> **BD**: la bd estará en postgres

### **SECCIÓN 6 — Requisitos no funcionales**

*Las restricciones que el sistema debe cumplir aunque el usuario no las vea directamente. Muchos proyectos los ignoran hasta que el problema aparece en producción.*

> **Rendimiento:** carga inicial \< 3 segundos.

> **Seguridad:** datos de cada usuario privados e inaccesibles para otros.

> **Escalabilidad:** diseñado para hasta 1.000 usuarios en v1.

> **Idioma:** español en la primera versión.

