# 5. Crear recursos educativos con IA

*¿Cómo produzco materiales de calidad?*

**Objetivo.** Que el docente diseñe, verifique y adapte recursos educativos con IA, garantizando calidad académica, accesibilidad y uso ético en coherencia con el resultado de aprendizaje.

## El ciclo de producción: describir, generar, verificar y adaptar

La inteligencia artificial generativa (IA) agiliza la preparación de guías, organizadores visuales y materiales multimediales. Ahora bien, en educación superior, la intención pedagógica decide el uso de la IA: la herramienta ofrece un punto de partida, mientras usted conserva el criterio disciplinar y la responsabilidad formativa (Instituto de Docencia Universitaria, s. f.). Dado lo anterior, y con la actividad ya planeada según el apartado 3, conviene seguir un ciclo de cuatro pasos para convertir un borrador en un recurso confiable. Si la verificación falla, vuelva a generar; si el problema está en lo que pidió, vuelva a describir.

| Paso | Qué hacer |
| --- | --- |
| **1. Describir** | Redacte la instrucción (*prompt*) con sus cinco partes (apartado 1): rol, contexto de la asignatura y del grupo, tarea, formato esperado y criterios, incluidas las fuentes de partida y el resultado de aprendizaje. |
| **2. Generar** | Pida primero un esquema y desarrolle el contenido por partes. Si falta rigor, reformule la instrucción o aporte un ejemplo breve. |
| **3. Verificar** | Contraste conceptos, datos y referencias con fuentes académicas confiables, identifique errores o sesgos y confirme su pertinencia. Nunca asuma que un texto bien redactado es exacto. |
| **4. Adaptar** | Reescriba fragmentos genéricos, agregue ejemplos de su campo profesional y simplifique la estructura para evitar sobrecarga cognitiva en su grupo. |

## Cinco ejemplos paso a paso

Los siguientes ejemplos se pueden adaptar a cualquier asistente conversacional de IA; lo que se obtiene (video, HTML o diagrama) depende de las funciones de cada herramienta. Cada uno termina con la instrucción completa —rol, contexto, tarea, formato y criterios— aplicada a una asignatura; cambie la asignatura, el semestre y el tema por los de su curso.

### 1. Video corto explicativo

- **Describir.** Defina el tema, la duración (entre uno y dos minutos) y el resultado de aprendizaje que apoya el video.
- **Generar.** Pida el guion por escenas: narración, texto en pantalla e imagen sugerida. Con ese guion, cree el video en una herramienta de generación de video o en un editor sencillo, o grábelo usted mismo.
- **Verificar.** Revise la exactitud de la narración, la pronunciación de los términos técnicos y que las imágenes no reproduzcan estereotipos.
- **Adaptar.** Agregue subtítulos, su voz o su imagen si lo desea, y una pregunta final para trabajar en clase.

> **Así quedaría el prompt:**
> Actúe como productor de contenidos educativos. En el curso de Psicología Organizacional, de cuarto semestre, los estudiantes deben reconocer los factores de riesgo psicosocial en el trabajo. Escriba el guion de un video de 90 segundos dividido en cinco escenas. Para cada escena indique la narración (máximo 40 palabras), el texto en pantalla (máximo seis palabras) y la imagen o animación sugerida. Use un ejemplo cotidiano de un lugar de trabajo, lenguaje claro y un cierre con una pregunta de reflexión. No incluya datos estadísticos que yo no pueda verificar.

> **Así podría verse el resultado:**

![Guion gráfico de un video generado con IA sobre los factores de riesgo psicosocial](img/ejemplo-1-video.png "Figura 5.1. Guion gráfico de un video generado con IA sobre los factores de riesgo psicosocial. Recurso generado a partir del prompt anterior.")

### 2. Actividad interactiva en HTML

- **Describir.** Defina el tema, el nivel de los estudiantes y qué deben demostrar.
- **Generar.** Pida una actividad interactiva en un solo archivo HTML, con retroalimentación inmediata. Las herramientas con espacio de edición (Canvas de ChatGPT o Gemini, artefactos de Claude) la muestran funcionando; en las demás, copie el código, guárdelo con la extensión .html y ábralo en el navegador.
- **Verificar.** Pruebe todas las respuestas, correctas e incorrectas, y confirme que la retroalimentación sea exacta.
- **Adaptar.** Ajuste el vocabulario al de su clase y súbala al aula virtual como archivo o recurso.

> **Así quedaría el prompt:**
> Actúe como diseñador de actividades interactivas. En el curso de Contabilidad General, de segundo semestre, los estudiantes deben clasificar cuentas en activo, pasivo y patrimonio. Cree una actividad en un solo archivo HTML, sin conexión a internet, con seis situaciones breves. En cada una, el estudiante elige si la cuenta es activo, pasivo o patrimonio y recibe de inmediato una retroalimentación que explique por qué. Al final, muestre el puntaje y permita reintentar. Use colores sobrios, letra legible y botones grandes que funcionen en el celular.

> **Así podría verse el resultado:**

![Actividad interactiva en HTML generada con IA para clasificar cuentas contables](img/ejemplo-2-actividad-html.png "Figura 5.2. Una de las seis situaciones de la actividad interactiva en HTML, con su retroalimentación inmediata. Recurso generado con IA a partir del prompt anterior.")

### 3. Caso o situación problema

- **Describir.** Indique el programa, el concepto que se debe aplicar y el contexto local.
- **Generar.** Pida un caso breve, situado en su región, con un dilema y preguntas de análisis.
- **Verificar.** Revise que los datos sean verosímiles y que el caso no reproduzca estereotipos.
- **Adaptar.** Use nombres ficticios y ajuste las condiciones a la realidad de sus estudiantes.

> **Así quedaría el prompt:**
> Actúe como docente de Administración de Empresas. Mis estudiantes de quinto semestre deben aplicar el análisis DOFA (debilidades, oportunidades, fortalezas y amenazas) para tomar una decisión. Escriba un caso de 200 palabras sobre una pequeña empresa de alimentos en Cali que debe decidir si abre un punto de venta en línea. Incluya un dilema sin respuesta única, datos verosímiles y personajes con nombres ficticios. Termine con tres preguntas de análisis que exijan usar el DOFA. Evite estereotipos y no use datos de empresas reales.

### 4. Mapa conceptual

- **Describir.** Liste los conceptos de la unidad que quiere relacionar.
- **Generar.** Pida un mapa conceptual. Si la herramienta no dibuja, pida el código Mermaid y péguelo en un editor de diagramas gratuito.
- **Verificar.** Compruebe que las relaciones entre conceptos sean correctas y que no falte ninguno clave.
- **Adaptar.** Ajuste colores y tamaños, y úselo como punto de partida para que sus estudiantes lo completen.

> **Así quedaría el prompt:**
> Actúe como docente de Ingeniería Ambiental. Mis estudiantes de tercer semestre confunden los tipos de contaminación. Elabore un mapa conceptual con el concepto central «contaminación ambiental» y cinco ramas: aire, agua, suelo, acústica y lumínica. En cada rama incluya la fuente principal, un efecto en la salud y un ejemplo en Colombia, con frases de máximo ocho palabras y conectores entre los conceptos. Si no puede dibujarlo, entréguelo en código Mermaid. Marque cualquier dato que yo deba verificar.

> **Así podría verse el resultado:**

![Mapa conceptual generado con IA sobre los tipos de contaminación ambiental](img/ejemplo-4-mapa-conceptual.png "Figura 5.3. Mapa conceptual generado con IA sobre los tipos de contaminación ambiental. Recurso generado a partir del prompt anterior.")

### 5. Infografía en lenguaje claro

- **Describir.** Comparta las instrucciones de una actividad o un texto denso de su curso.
- **Generar.** Pida una versión en lenguaje claro organizada como infografía de pasos, sin cambiar los requisitos.
- **Verificar.** Compare ambas versiones y confirme que no cambió ningún requisito ni fecha.
- **Adaptar.** Ofrezca las dos versiones a sus estudiantes, en coherencia con el Diseño Universal para el Aprendizaje (DUA) que define el Decreto 1421 de 2017.

> **Así quedaría el prompt:**
> Actúe como especialista en lenguaje claro y diseño de materiales. Le comparto las instrucciones del trabajo final de mi curso de Derecho Constitucional, de primer semestre. Conviértalas en una infografía vertical de una página para estudiantes que recién ingresan a la universidad: un título, una ruta de cinco pasos numerados con frases cortas, un recuadro con los criterios de evaluación y un glosario de tres términos. No cambie los requisitos, los criterios ni las fechas. Si no puede generar la imagen, entregue el texto organizado por bloques para diseñarla.

> **Así podría verse el resultado:**

![Infografía generada con IA con los pasos del trabajo final en lenguaje claro](img/ejemplo-5-infografia.png "Figura 5.4. Infografía generada con IA con los pasos del trabajo final en lenguaje claro. Recurso generado a partir del prompt anterior.")

Si su herramienta tiene funciones de investigación profunda o de trabajo sobre fuentes propias, puede ir más allá: documentar un tema con fuentes enlazadas o crear resúmenes en audio y mapas mentales a partir de sus documentos. En ambos casos, abra cada fuente citada y revise el producto completo antes de compartirlo.

## Recurso práctico: lista de verificación de calidad

Antes de compartir un material producido con IA, responda estas cinco preguntas. Una sola respuesta negativa obliga a corregir el recurso antes de compartirlo. La accesibilidad sigue el DUA. Para declarar el uso, puede pedir evidencia de las instrucciones y citar la herramienta en APA 7 (Universidad Galileo, Departamento GES, s. f.), o incluir una nota breve al inicio o al final; por ejemplo: «Este material se elaboró con apoyo de [herramienta] para generar el primer borrador del mapa mental; el contenido fue revisado y ajustado por el docente».

| Criterio | Pregunta de verificación | Sí | No |
| --- | --- | --- | --- |
| **Exactitud** | ¿Comprobé conceptos, datos, citas y enlaces en fuentes confiables, y revisé que no haya sesgos? | ☐ | ☐ |
| **Alineación** | ¿El recurso apoya el resultado de aprendizaje y se ajusta al nivel y al tiempo del grupo? | ☐ | ☐ |
| **Accesibilidad** | ¿Usa lenguaje claro y buen contraste, y si tiene audio, video o imágenes, incluye subtítulos, transcripción o texto alternativo? | ☐ | ☐ |
| **Derechos de uso** | ¿Las fuentes son propias, abiertas o autorizadas, y el material no incluye datos personales ni confidenciales? | ☐ | ☐ |
| **Declaración de uso de IA** | ¿Incluí una nota visible que indica qué herramienta usé, para qué y cómo la revisé? | ☐ | ☐ |

> **Para su clase.** Elija uno de los cinco ejemplos y aplíquelo a una lectura de su asignatura con permisos de uso académico. Aplique la lista de verificación antes de publicar el recurso en el aula virtual y agregue la declaración de uso de IA.

> **Puede probarlo en…** Funciones de investigación profunda de ChatGPT, Claude o Gemini; NotebookLM para audio, video, mapas mentales y guías desde fuentes propias; Canvas (ChatGPT o Gemini) o artefactos de Claude para editar borradores y diagramas. La disponibilidad depende del plan.

> **Recuadro ético.** Ninguna herramienta de IA asume autoría ni responsabilidad académica: quien selecciona, verifica y entrega el recurso es el docente. Respete los derechos de autor de terceros, evite cargar datos personales o confidenciales y declare abiertamente el uso de IA como modelo de transparencia para sus estudiantes.
