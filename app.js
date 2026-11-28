/* ==========================================================================
   KLEVAM · Guía accionable interactiva
   --------------------------------------------------------------------------
   Estructura de este archivo (pensada para reutilizarse como plantilla):
     1. CONFIGURACIÓN   → webhook, clave de almacenamiento, marca.
     2. CONTENIDO       → todo el texto de la guía (lo único que cambia entre apps).
     3. ESTADO          → LocalStorage + valores por defecto.
     4. CÁLCULOS        → puntajes de diagnóstico, test y reflexión.
     5. RENDER          → una función por sección.
     6. EVENTOS         → delegación de clics / cambios.
     7. LEADS Y PDF     → validación, webhook y generación del reporte.
   ========================================================================== */
'use strict';

/* ==========================================================================
   1. CONFIGURACIÓN
   ========================================================================== */

// URL del webhook (Make / Zapier / Google Apps Script). Si está vacía, el PDF
// se descarga igual y simplemente no se envían datos.
const WEBHOOK_URL = "https://script.google.com/macros/s/AKfycby-d5QLeBSB9HWVEcig5BX-HYiOftiygeTodnQ26X0QgLOTLgWqAgKX4edcCHMrbG7AJA/exec";

const BRAND = { name: 'klevam', url: 'klevam.com' };
const STORAGE_KEY = 'klevam:talentos-laborales:v1';
const JSPDF_FALLBACK_URL = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js';
const TEST_PAGE_SIZE = 10; // preguntas por página en el test largo (Ejercicio B)

/* ==========================================================================
   2. CONTENIDO DE LA GUÍA
   ========================================================================== */

const TALENTS = {
  pensamiento:    { name: 'Pensamiento',    phase: 'ideacion',       kind: 'Receptivo',  desc: 'La capacidad de reflexionar, especular y preguntarse por el estado de las cosas, haciendo las preguntas que provocan respuestas y acción.' },
  creatividad:    { name: 'Creatividad',    phase: 'ideacion',       kind: 'Disruptivo', desc: 'Crear nuevas ideas y soluciones. Estas personas se sienten atraídas por el origen, la creatividad y el ingenio en el sentido más estricto.' },
  discernimiento: { name: 'Discernimiento', phase: 'activacion',     kind: 'Receptivo',  desc: 'Instinto, intuición y un juicio asombroso para evaluar una idea o situación, incluso sin muchos datos.' },
  influencia:     { name: 'Influencia',     phase: 'activacion',     kind: 'Disruptivo', desc: 'Reunir, estimular y provocar a las personas para que pasen a la acción en torno a una idea o iniciativa.' },
  facilitacion:   { name: 'Facilitación',   phase: 'implementacion', kind: 'Receptivo',  desc: 'Proporcionar a las personas el apoyo y la asistencia que necesitan, respondiendo a sus necesidades sin condiciones ni restricciones.' },
  tenacidad:      { name: 'Tenacidad',      phase: 'implementacion', kind: 'Disruptivo', desc: 'La satisfacción de llevar las cosas hasta la línea de meta y asegurarse de que se completen.' }
};

const GUIDE = {
  slug: 'talentos-laborales',
  eyebrow: 'Guía accionable',
  title: 'Descubre tus talentos laborales',
  book: 'Los 6 talentos laborales',
  author: 'Patrick Lencioni',

  // Nombres fijos de las etapas en la plantilla maestra (no cambiar entre apps).
  steps: ['Diagnóstico', 'Concepto', 'Análisis', 'Plan', 'Reflexión'],

  /* ---------- Sección 1 · Diagnóstico inicial ---------- */
  diagnostic: {
    title: '¿Cuál es tu nivel de satisfacción actual en el trabajo?',
    intro: 'Responde con sinceridad a las siguientes preguntas para descubrir tu situación actual.',
    options: [{ value: 'si', label: 'Sí' }, { value: 'no', label: 'No' }],
    questions: [
      '¿Sientes con frecuencia «la tristeza de los domingos» al pensar en que debes volver a trabajar el lunes?',
      '¿Te sientes constantemente agotado, fastidiado o aburrido al finalizar tu jornada laboral, independientemente de la cantidad de horas trabajadas?',
      '¿Sientes que pasas gran parte de tu día realizando tareas que te quitan energía en lugar de dártela?',
      '¿Sientes que estás atrapado haciendo un trabajo que no está alineado con tus verdaderas capacidades o preferencias?',
      '¿Te cuesta encontrar momentos de alegría y pasión en las actividades de tu día a día laboral?'
    ],
    threshold: 2, // Nº de "Sí" a partir del cual se muestra la alerta
    results: {
      warn: {
        title: 'Señales de agotamiento laboral',
        text: 'Es muy probable que estés dedicando demasiado tiempo a tus «frustraciones» laborales. Cuando las personas quedan atrapadas en un trabajo que no está alineado con sus talentos, el problema que aparece es el agotamiento. Esta guía te ayudará a identificar qué tareas te dan energía y cuáles te la quitan.'
      },
      ok: {
        title: 'Satisfacción laboral saludable',
        text: 'Tus respuestas muestran pocas señales de agotamiento: buena parte de tu trabajo parece estar alineado con lo que te da energía. Identificar tus talentos te ayudará a proteger ese equilibrio y a enfocar aún más tu tiempo en ellos.'
      }
    }
  },

  /* ---------- Sección 2 · Concepto clave ---------- */
  concept: {
    title: 'Tu trabajo ideal empieza por tus talentos',
    paragraphs: [
      'El verdadero secreto para tener un trabajo mucho más satisfactorio no reside únicamente en la empresa o el sueldo, sino en cómo tus tareas diarias se alinean con tus inclinaciones naturales.',
      'La clave del éxito y de la felicidad laboral consiste en identificar tus talentos para enfocar la mayor parte de tu tiempo en ellos, buscando al mismo tiempo un equipo que complemente tus debilidades.'
    ],
    phases: [
      { id: 'ideacion',       name: 'Ideación',       talents: ['pensamiento', 'creatividad'] },
      { id: 'activacion',     name: 'Activación',     talents: ['discernimiento', 'influencia'] },
      { id: 'implementacion', name: 'Implementación', talents: ['facilitacion', 'tenacidad'] }
    ],
    types: [
      { n: '2', name: 'Talentos naturales', desc: 'Actividades que te dan alegría y energía.' },
      { n: '2', name: 'Competencias', desc: 'Cosas que haces bien, pero que no te apasionan.' },
      { n: '2', name: 'Frustraciones', desc: 'Tareas que te agotan y te aburren.' }
    ],
    quotes: [
      'El trabajo no es la vida, pero es gran parte de ella.',
      'Si la tristeza de los domingos ha vuelto, no hay suficiente dinero en el mundo que lo compense.',
      'Cada uno de nosotros disfruta con distintos tipos de trabajo y debemos averiguar cuál es el que más nos conviene.',
      'Con nuestros talentos identificados y alineados a nuestras tareas hacíamos más cosas en menos tiempo y nos divertíamos más de lo que creíamos posible.',
      'El talento del pensamiento implica la capacidad de reflexionar, especular y preguntarse por el estado de las cosas, haciendo las preguntas que provocan respuestas y acción.',
      'El talento de la creatividad consiste en crear nuevas ideas y soluciones. [...] Se sienten atraídas por el origen y la creatividad y el ingenio en el sentido más estricto.',
      'El talento del discernimiento está relacionado con el instinto, la intuición y el juicio asombroso para evaluar una idea o situación, incluso sin muchos datos.',
      'El talento de la influencia consiste en reunir, estimular y provocar a las personas para que pasen a la acción en torno a una idea o iniciativa.',
      'El talento de la facilitación consiste en proporcionar a las personas el apoyo y la asistencia que necesitan. Son expertas en responder a las necesidades de los demás sin condiciones ni restricciones.',
      'El talento de la tenacidad tiene que ver con la satisfacción de llevar las cosas hasta la línea de meta y asegurarse de que se completen.',
      'Ninguna persona puede reclamar los 6 como sus talentos individuales, todos tenemos áreas en las que sobresalimos y áreas en las que nos cuesta más.',
      'Los talentos receptivos (pensamiento, discernimiento y facilitación) y los disruptivos (creatividad, influencia y tenacidad) se alternan en el curso del trabajo creando una especie de equilibrio y sinergia que es necesaria.'
    ]
  },

  /* ---------- Sección 3 · Zona de trabajo ---------- */
  workzone: {
    title: 'Identifica tus fortalezas y frustraciones',
    intro: 'Dos ejercicios prácticos: primero audita tus tareas reales de la semana y después descubre tus 6 talentos laborales con el test.',
    exA: {
      tab: 'A · Auditoría de tareas',
      title: 'Ejercicio A · Auditoría de tareas diarias',
      intro: 'Haz una lluvia de ideas sobre las tareas que realizas habitualmente en tu semana. Luego evalúa honestamente si te dan energía o te agotan.',
      example: { task: 'Generar reportes analíticos mensuales', energy: 'Me agota', skill: 'Bueno' },
      energyOptions: ['Me da energía', 'Me agota'],
      skillOptions: ['Excelente', 'Bueno', 'Malo'],
      minRows: 3
    },
    exB: {
      tab: 'B · Test de talentos',
      title: 'Ejercicio B · Identificando tus 6 talentos laborales',
      intro: 'Lee cada una de las siguientes 50 situaciones o tareas laborales. No pienses en si eres «capaz» de hacerlas (todos podemos hacer cosas que no nos gustan), sino en cómo te hacen sentir cuando te toca hacerlas. Elige solo una opción por afirmación.',
      options: [
        { value: 'A', label: 'Me da energía', hint: 'Me emociona y el tiempo se me pasa volando. (Talento natural)' },
        { value: 'B', label: 'Me da igual',   hint: 'Lo hago bien si me lo piden, no me entusiasma ni me drena. (Competencia)' },
        { value: 'C', label: 'Me agota',      hint: 'Me aburre profundamente y busco evitarlo a toda costa. (Frustración)' }
      ],
      questions: [
        'Cuestionar el status quo y preguntarte constantemente «¿por qué hacemos las cosas de esta manera?».',
        'Crear una idea original desde cero frente a una página en blanco.',
        'Escuchar una propuesta de proyecto y saber instintivamente cuáles son sus fallas ocultas.',
        'Motivar y contagiar de energía a un grupo de personas que están desanimadas.',
        'Dejar lo que estás haciendo para brindar asistencia inmediata a un compañero que no sabe cómo avanzar.',
        'Cumplir con un cronograma estricto sin desviarte hasta terminar la tarea.',
        'Observar tu entorno de trabajo y notar problemas estructurales que nadie más ha visto.',
        'Participar en sesiones de lluvia de ideas (brainstorming) para buscar soluciones novedosas.',
        'Evaluar diferentes opciones complejas y elegir la mejor basándote en tu intuición.',
        'Reclutar e inspirar personas para que se sumen a una nueva iniciativa dentro de la empresa.',
        'Adaptarte voluntariamente a las necesidades de otro para que su trabajo sea más fácil.',
        'Sentir satisfacción al tachar los pendientes finales de una lista extensa de tareas.',
        'Pensar profundamente y a largo plazo sobre el futuro de tu industria o departamento.',
        'Diseñar un nuevo proceso, campaña o producto que no existía antes en tu equipo.',
        'Filtrar docenas de ideas «malas» para encontrar la única que realmente tiene potencial.',
        'Transmitir sentido de urgencia a tu equipo para que dejen de planear y comiencen a actuar rápido.',
        'Ser el apoyo moral y logístico incondicional para el líder de un proyecto.',
        'Asegurarte de que cada pequeño detalle de un entregable se complete antes de la fecha límite.',
        'Detenerte a reflexionar antes de saltar a la acción, evaluando el panorama completo.',
        'Disfrutar el caos y la ambigüedad inicial de un proyecto donde todo está por inventarse.',
        'Dar retroalimentación (feedback) honesta, precisa y constructiva sobre el trabajo de alguien más.',
        'Hablar en público o en reuniones para convencer a la audiencia de adoptar tu visión.',
        'Sentir alegría al responder «sí, claro que te ayudo con eso» cuando alguien te pide un favor laboral.',
        'Empujar un proyecto estancado, insistiendo a los demás para asegurar que no se abandone.',
        'Sentir curiosidad constante sobre cómo se podrían mejorar las rutinas de tu día a día.',
        'Encontrar una forma creativa y completamente distinta de hacer una tarea que es habitualmente aburrida.',
        'Notar patrones, riesgos y conexiones que otros pasan por alto al evaluar un plan.',
        'Persuadir a colegas reacios para que cambien de opinión y colaboren en una meta común.',
        'Anticipar lo que tu equipo o tu jefe necesitará y tenerlo listo antes de que siquiera lo pidan.',
        'Hacer un esfuerzo final exhaustivo con tal de ver un proyecto cruzar la línea de meta.',
        'Pasar tiempo a solas, en silencio, simplemente pensando en las posibilidades de mejora.',
        'Improvisar una solución brillante en el momento cuando no hay un plan previo que seguir.',
        'Ser la persona a la que todos acuden para saber si su idea «suena bien o suena mal».',
        'Organizar y dirigir activamente las reuniones iniciales para arrancar un proyecto de cero.',
        'Realizar las tareas «invisibles» o de soporte que mantienen al equipo unido y funcionando sin fricciones.',
        'Mantener el estándar de calidad alto, revisando que todo esté perfecto, incluso cuando el equipo ya está cansado.',
        'Preguntar recurrentemente «¿qué pasaría si...?» durante las reuniones estratégicas.',
        'Construir el primer borrador o prototipo de algo que nadie en el equipo sabe cómo hacer.',
        'Ajustar, criticar y refinar una idea que es «buena» para convertirla en una idea «excelente».',
        'Asumir el rol de vendedor interno de una idea para conseguir presupuesto o aprobación.',
        'Dejar tu ego de lado con alegría para que la idea de otra persona brille y se ejecute.',
        'Lidiar con los tediosos trámites finales o burocracia para asegurar que algo por fin se implemente.',
        'Leer, investigar y contemplar tendencias del mercado mucho antes de que se vuelvan problemas urgentes.',
        'Combinar dos conceptos aparentemente no relacionados para crear una solución innovadora.',
        'Detectar inmediatamente cuando un equipo se está desviando del propósito original del proyecto.',
        'Disfrutar el reto de debatir y superar la resistencia inicial de un grupo frente al cambio.',
        'Ser el «pegamento» humano que mantiene la armonía, la comunicación y la fluidez en las operaciones diarias.',
        'Superar obstáculos y bloqueos administrativos por pura fuerza de voluntad y persistencia.',
        'Sentarte a imaginar escenarios futuros sin tener la presión de tener que ejecutarlos tú mismo.',
        'Dejar de hablar y ejecutar el trabajo duro y operativo hasta terminarlo.'
      ],
      // Números de pregunta (1-50) que suman a cada talento, tal como en la guía.
      groups: {
        pensamiento:    [1, 7, 13, 19, 25, 31, 37, 43, 49],
        creatividad:    [2, 8, 14, 20, 26, 32, 38, 44],
        discernimiento: [3, 9, 15, 21, 27, 33, 39, 45],
        influencia:     [4, 10, 16, 22, 28, 34, 40, 46],
        facilitacion:   [5, 11, 17, 23, 29, 35, 41, 47],
        tenacidad:      [6, 12, 18, 24, 30, 36, 42, 48, 50]
      },
      results: {
        natural:     { label: 'Talento natural', title: 'Tus 2 talentos naturales', text: '¡Estas son las tareas que debes buscar hacer más seguido en tu rol!' },
        competencia: { label: 'Competencia',     title: 'Tus 2 competencias',       text: 'Son cosas que haces bien, pero no deben ocupar el 100 % de tu día o terminarás aburriéndote.' },
        frustracion: { label: 'Frustración',     title: 'Tus 2 frustraciones',      text: 'Estas son las tareas que te causan agotamiento y que deberías tratar de delegar, automatizar o pedir ayuda.' }
      }
    }
  },

  /* ---------- Sección 4 · Plan de acción ---------- */
  plan: {
    title: 'Potenciando tus talentos',
    intro: 'Una vez identificados tus talentos y frustraciones, el objetivo es rediseñar tu trabajo. Marca las tareas que vas a hacer más o a delegar y ordénalas por prioridad.',
    phases: [
      {
        id: 'ideacion', name: 'Ideación', talents: 'Pensamiento y Creatividad',
        doMore: ['Lluvia de ideas', 'Análisis profundo de problemas', 'Creación de estrategias desde cero', 'Diseño de soluciones'],
        delegate: ['La ejecución rutinaria', 'El soporte continuo de detalles técnicos', 'La persecución del cumplimiento'],
        roles: ['Investigador', 'Diseñador', 'Especialista en Innovación', 'Planificación Estratégica', 'Creador de Contenido']
      },
      {
        id: 'activacion', name: 'Activación', talents: 'Discernimiento e Influencia',
        doMore: ['Evaluar ideas mediante intuición', 'Inspirar a los equipos', 'Liderar presentaciones', 'Negociar', 'Impulsar proyectos estancados'],
        delegate: ['El trabajo meticuloso detrás de escena', 'La fase inicial de crear algo sin bases frente a una página en blanco'],
        roles: ['Liderazgo y Dirección', 'Ventas', 'Consultoría', 'Product Manager', 'Relaciones Públicas', 'Gestión de Talento']
      },
      {
        id: 'implementacion', name: 'Implementación', talents: 'Facilitación y Tenacidad',
        doMore: ['Dar apoyo logístico y de recursos al equipo', 'Asegurar métricas', 'Tachar pendientes de la lista', 'Cerrar proyectos'],
        delegate: ['La reinvención constante de los procesos desde cero', 'Las sesiones eternas de discusión abstracta'],
        roles: ['Operaciones', 'Finanzas', 'Soporte al Cliente', 'Administración', 'Gestión de Calidad', 'Logística']
      }
    ]
  },

  /* ---------- Sección 5 · Reflexión de cierre ---------- */
  quiz: {
    title: '¿Has entendido la esencia de la guía?',
    intro: 'Lee las siguientes afirmaciones y marca Verdadero o Falso. El objetivo es evaluar si has interiorizado los conceptos del libro.',
    options: [{ value: true, label: 'Verdadero', short: 'V' }, { value: false, label: 'Falso', short: 'F' }],
    questions: [
      { text: 'Todo profesional exitoso debería dominar y ser sobresaliente en los 6 talentos laborales para no depender de nadie.', answer: false,
        explanation: 'El libro afirma tajantemente que ninguna persona puede reclamar los 6 talentos; todos tenemos 2 áreas geniales, 2 competencias y 2 frustraciones. Tratar de ser el mejor en todo solo lleva al tedio y la saturación.' },
      { text: 'Los talentos disruptivos (como la creatividad y la influencia) son naturalmente más valiosos que los talentos receptivos (como la facilitación y el pensamiento).', answer: false,
        explanation: 'Es un error común y peligroso valorar más los talentos disruptivos. Los talentos receptivos (pensamiento, discernimiento y facilitación) son igual de cruciales y se alternan generando una sinergia perfecta.' },
      { text: 'La fase inicial de «Ideación» de un proyecto requiere principalmente de los talentos de Pensamiento y Creatividad.', answer: true,
        explanation: 'Según las 3 etapas del trabajo, la etapa de Ideación demanda Pensamiento y Creatividad; la de Activación usa Discernimiento e Influencia; y la de Implementación requiere Facilitación y Tenacidad.' },
      { text: 'Tus «competencias» son aquellas tareas que detestas hacer y que te generan agotamiento rápido.', answer: false,
        explanation: 'Las competencias son tareas que ni te apasionan ni te desagradan, pero las realizas bien. Las tareas que aborreces y te agotan se denominan frustraciones.' },
      { text: 'El talento de la «Tenacidad» se caracteriza por sentir alegría al lograr cerrar y cruzar la línea de meta de los proyectos.', answer: true,
        explanation: 'Las personas con el talento de la tenacidad se energizan superando obstáculos, asegurando que se cumplan las especificaciones y logrando terminar las tareas.' }
    ],
    scoring: [
      { min: 4, tone: 'ok',   title: '¡Excelente!',     text: 'Has comprendido completamente la esencia de los 6 talentos laborales. Estás listo para rediseñar tus tareas, maximizar tu productividad y disfrutar más tu jornada diaria.' },
      { min: 2, tone: 'warn', title: 'Buen camino',     text: 'Entiendes la base, pero valdría la pena repasar las diferencias entre tus competencias y tus frustraciones para que empieces a delegar eficientemente lo que te agota.' },
      { min: 0, tone: 'warn', title: '¡Alerta roja!',   text: 'Tus respuestas muestran que podrías seguir atrapado en el modelo tradicional que provoca agotamiento crónico. Vuelve a revisar la sección 2 («Concepto clave») para entender por qué la satisfacción importa.' }
    ]
  },

  /* ---------- Módulo de conversión ---------- */
  lead: {
    title: 'Descarga tu reporte personalizado',
    text: 'Recibe en PDF los resultados de tu Diagnóstico, tu Plan de acción y tu Reflexión de cierre.',
    consent: 'Acepto recibir una encuesta de satisfacción de seguimiento posterior por parte de Klevam.',
    button: 'Descargar reporte en PDF'
  }
};

/* ==========================================================================
   3. ESTADO (persistente en LocalStorage)
   ========================================================================== */

const TOTAL_STEPS = GUIDE.steps.length;

function defaultState() {
  return {
    step: 0,
    diag: GUIDE.diagnostic.questions.map(() => null),          // 'si' | 'no' | null
    quote: 0,
    workTab: 'A',
    tasks: Array.from({ length: GUIDE.workzone.exA.minRows }, () => ({ task: '', energy: '', skill: '' })),
    test: GUIDE.workzone.exB.questions.map(() => null),          // 'A' | 'B' | 'C' | null
    testPage: 0,
    plan: [],                                                    // ids de tareas seleccionadas, en orden de prioridad
    customTasks: [],                                             // { id, text }
    quiz: GUIDE.quiz.questions.map(() => null),                  // true | false | null
    quizSubmitted: false,
    email: '',
    consent: false
  };
}

function loadState() {
  const base = defaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    const merged = Object.assign(base, saved);
    // Garantiza longitudes correctas si el contenido cambia entre versiones
    merged.diag = base.diag.map((_, i) => (saved.diag || [])[i] ?? null);
    merged.test = base.test.map((_, i) => (saved.test || [])[i] ?? null);
    merged.quiz = base.quiz.map((_, i) => (saved.quiz || [])[i] ?? null);
    merged.step = Math.min(Math.max(0, merged.step | 0), TOTAL_STEPS - 1);
    return merged;
  } catch (e) {
    return base;
  }
}

let state = loadState();

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* modo privado: se ignora */ }
}

/* ==========================================================================
   4. CÁLCULOS
   ========================================================================== */

const isComplete = (arr) => arr.every((v) => v !== null);
const countAnswered = (arr) => arr.filter((v) => v !== null).length;

function diagnosticResult() {
  const d = GUIDE.diagnostic;
  const yes = state.diag.filter((v) => v === 'si').length;
  const tone = yes >= d.threshold ? 'warn' : 'ok';
  return { yes, total: d.questions.length, tone, ...d.results[tone] };
}

function talentResult() {
  const exB = GUIDE.workzone.exB;
  const scores = Object.keys(exB.groups).map((id) => {
    const nums = exB.groups[id];
    const ans = nums.map((n) => state.test[n - 1]);
    return {
      id,
      name: TALENTS[id].name,
      total: nums.length,
      A: ans.filter((v) => v === 'A').length,
      B: ans.filter((v) => v === 'B').length,
      C: ans.filter((v) => v === 'C').length
    };
  });
  // Talentos naturales: más (A); desempate: menos (C).
  const natural = [...scores].sort((x, y) => (y.A - x.A) || (x.C - y.C)).slice(0, 2);
  // Frustraciones: más (C) entre los restantes; desempate: menos (A).
  const rest = scores.filter((s) => !natural.includes(s));
  const frustracion = [...rest].sort((x, y) => (y.C - x.C) || (x.A - y.A)).slice(0, 2);
  const competencia = rest.filter((s) => !frustracion.includes(s));
  const category = {};
  natural.forEach((s) => (category[s.id] = 'natural'));
  competencia.forEach((s) => (category[s.id] = 'competencia'));
  frustracion.forEach((s) => (category[s.id] = 'frustracion'));
  const phases = [...new Set(natural.map((s) => TALENTS[s.id].phase))];
  return { scores, natural, competencia, frustracion, category, phases };
}

function quizResult() {
  const q = GUIDE.quiz;
  const correct = q.questions.filter((item, i) => state.quiz[i] === item.answer).length;
  const level = q.scoring.find((s) => correct >= s.min);
  return { correct, total: q.questions.length, ...level };
}

function auditSummary() {
  const rows = state.tasks.filter((t) => t.task.trim());
  const gives = rows.filter((t) => t.energy === 'Me da energía');
  const drains = rows.filter((t) => t.energy === 'Me agota');
  return {
    rows,
    gives,
    drains,
    genius: gives.filter((t) => t.skill === 'Excelente' || t.skill === 'Bueno'),
    toDelegate: drains,
    toDevelop: gives.filter((t) => t.skill === 'Malo')
  };
}

/* ==========================================================================
   5. RENDER
   ========================================================================== */

const $ = (sel, root = document) => root.querySelector(sel);
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const sections = [...document.querySelectorAll('.step')];

function stepHead(i, title, intro) {
  return `
    <header class="step__head">
      <span class="step__label mono">Paso ${pad(i + 1)} · ${esc(GUIDE.steps[i])}</span>
      <h2 class="step__title" id="step-${i + 1}-title" tabindex="-1">${esc(title)}</h2>
      ${intro ? `<p class="step__intro">${esc(intro)}</p>` : ''}
    </header>`;
}

function optionBtn({ action, index, value, label, pressed, disabled = false, key = '' }) {
  return `<button type="button" class="option" data-action="${action}" data-index="${index}" data-value="${esc(String(value))}"
    aria-pressed="${pressed}" ${disabled ? 'disabled' : ''}>${key ? `<span class="option__key">${esc(key)}</span>` : ''}${esc(label)}</button>`;
}

/* ---------- Shell: intro, stepper, progreso, navegación ---------- */
function renderShell() {
  $('#guideIntro').innerHTML = `
    <p class="intro__eyebrow mono">${esc(GUIDE.eyebrow)}</p>
    <h1 class="intro__title">${esc(GUIDE.title)}</h1>
    <p class="intro__book">Basado en el libro «${esc(GUIDE.book)}» de ${esc(GUIDE.author)}</p>`;
  $('#footerBrand').textContent = `${BRAND.url} · ${GUIDE.title}`;
}

function canVisit(i) {
  return i === 0 || isComplete(state.diag);
}

function stepDone(i) {
  switch (i) {
    case 0: return isComplete(state.diag);
    case 1: return state.step > 1;
    case 2: return isComplete(state.test);
    case 3: return state.plan.length > 0;
    case 4: return state.quizSubmitted;
    default: return false;
  }
}

function renderChrome() {
  const s = state.step;
  $('#stepIndicator').textContent = `PASO ${pad(s + 1)} / ${pad(TOTAL_STEPS)}`;
  $('#progressFill').style.width = `${((s + 1) / TOTAL_STEPS) * 100}%`;
  $('#progressBar').setAttribute('aria-valuenow', s + 1);

  $('#stepper').innerHTML = GUIDE.steps.map((name, i) => `
    <button type="button" class="stepper__item ${stepDone(i) ? 'is-done' : ''}" data-action="goto" data-index="${i}"
      ${i === s ? 'aria-current="step"' : ''} ${canVisit(i) ? '' : 'disabled'}>
      <span class="stepper__num">${i + 1}.</span> ${esc(name)}
    </button>`).join('');

  sections.forEach((el, i) => { el.hidden = i !== s; });

  const prev = $('#prevBtn');
  const next = $('#nextBtn');
  prev.style.visibility = s === 0 ? 'hidden' : 'visible';
  next.hidden = s === TOTAL_STEPS - 1;
  next.textContent = s === TOTAL_STEPS - 2 ? 'Ir a la reflexión final' : 'Siguiente';
  next.disabled = !canVisit(s + 1);
  $('#navHint').textContent = (s === 0 && !isComplete(state.diag))
    ? `Responde las ${GUIDE.diagnostic.questions.length} preguntas para continuar.` : '';
}

/* ---------- Sección 1 · Diagnóstico ---------- */
function renderDiagnostic() {
  const d = GUIDE.diagnostic;
  const done = isComplete(state.diag);
  let resultHtml = `<div class="pending">Llevas ${countAnswered(state.diag)} de ${d.questions.length} respuestas. Tu resultado aparecerá aquí al terminar.</div>`;
  if (done) {
    const r = diagnosticResult();
    resultHtml = `
      <div class="result state-${r.tone}" id="diagResult">
        <span class="result__score">${r.yes} / ${r.total} respuestas «Sí»</span>
        <h3 class="result__title">${esc(r.title)}</h3>
        <div class="meter" aria-hidden="true">${Array.from({ length: r.total }, (_, i) => `<span class="${i < r.yes ? 'on' : ''}"></span>`).join('')}</div>
        <p class="result__text">${esc(r.text)}</p>
      </div>`;
  }
  sections[0].innerHTML = `
    ${stepHead(0, d.title, d.intro)}
    <div class="q-list">
      ${d.questions.map((q, i) => `
        <div class="question" role="group" aria-labelledby="diag-q-${i}">
          <span class="question__num mono">Pregunta ${pad(i + 1)}</span>
          <p class="question__text" id="diag-q-${i}">${esc(q)}</p>
          <div class="options options--2">
            ${d.options.map((o) => optionBtn({ action: 'diag', index: i, value: o.value, label: o.label, pressed: state.diag[i] === o.value })).join('')}
          </div>
        </div>`).join('')}
    </div>
    ${resultHtml}`;
}

/* ---------- Sección 2 · Concepto clave ---------- */
function renderConcept() {
  const c = GUIDE.concept;
  const qi = state.quote;
  sections[1].innerHTML = `
    ${stepHead(1, c.title)}
    <div class="block">
      ${c.paragraphs.map((p) => `<p class="lead-text">${esc(p)}</p>`).join('')}
    </div>

    <div class="block">
      <h3 class="block__title">Las 3 fases del trabajo y sus 6 talentos</h3>
      <p class="block__sub">Cada fase necesita dos talentos: uno receptivo y uno disruptivo.</p>
      <div class="phases">
        ${c.phases.map((p, i) => `
          <div class="phase">
            <span class="phase__num mono">Fase ${pad(i + 1)}</span>
            <h4 class="phase__name">${esc(p.name)}</h4>
            <div class="chips">${p.talents.map((t) => `<span class="chip">${esc(TALENTS[t].name)}</span>`).join('')}</div>
          </div>`).join('')}
      </div>
    </div>

    <div class="block">
      <h3 class="block__title">Así se reparten tus 6 talentos</h3>
      <p class="block__sub">Toca cada talento para ver en qué consiste.</p>
      <div class="types">
        ${c.types.map((t) => `
          <div class="type">
            <span class="type__n">${esc(t.n)}</span>
            <div><p class="type__name">${esc(t.name)}</p><p class="type__desc">${esc(t.desc)}</p></div>
          </div>`).join('')}
      </div>
      <div class="talents block">
        ${Object.values(TALENTS).map((t) => `
          <details class="talent">
            <summary><span>${esc(t.name)} <span class="chip__tag">· ${esc(t.kind)}</span></span></summary>
            <p class="talent__body">${esc(t.desc)}</p>
          </details>`).join('')}
      </div>
    </div>

    <div class="block">
      <h3 class="block__title">Citas del libro para recordar</h3>
      <figure class="quotes" aria-roledescription="carrusel" aria-label="Citas del libro">
        <span class="quote__n mono">Cita ${pad(qi + 1)} / ${pad(c.quotes.length)}</span>
        <blockquote class="quote__text" aria-live="polite">«${esc(c.quotes[qi])}»</blockquote>
        <figcaption class="quote__cite">— ${esc(GUIDE.author)}, ${esc(GUIDE.book)}</figcaption>
        <div class="quotes__nav">
          <button type="button" class="icon-btn" data-action="quote" data-value="-1" aria-label="Cita anterior">←</button>
          <div class="quotes__dots">
            ${c.quotes.map((_, i) => `<button type="button" class="quotes__dot" data-action="quote-go" data-index="${i}" aria-label="Ir a la cita ${i + 1}" ${i === qi ? 'aria-current="true"' : ''}></button>`).join('')}
          </div>
          <button type="button" class="icon-btn" data-action="quote" data-value="1" aria-label="Cita siguiente">→</button>
        </div>
      </figure>
    </div>`;
}

/* ---------- Sección 3 · Zona de trabajo ---------- */
function renderWorkzone() {
  const w = GUIDE.workzone;
  const tab = state.workTab;
  sections[2].innerHTML = `
    ${stepHead(2, w.title, w.intro)}
    <div class="tabs" role="tablist">
      <button type="button" class="tab" role="tab" data-action="tab" data-value="A" aria-selected="${tab === 'A'}">${esc(w.exA.tab)}</button>
      <button type="button" class="tab" role="tab" data-action="tab" data-value="B" aria-selected="${tab === 'B'}">${esc(w.exB.tab)}</button>
    </div>
    <div id="workPanel">${tab === 'A' ? exerciseAHtml() : exerciseBHtml()}</div>`;
}

function exerciseAHtml() {
  const a = GUIDE.workzone.exA;
  const opts = (list, val, ph) => `<option value="" ${val ? '' : 'selected'} disabled>${ph}</option>` +
    list.map((o) => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('');
  return `
    <h3 class="block__title">${esc(a.title)}</h3>
    <p class="block__sub">${esc(a.intro)}</p>
    <p class="example-row"><span class="mono">Ejemplo</span> · ${esc(a.example.task)} → ${esc(a.example.energy)} · ${esc(a.example.skill)}</p>
    <div class="task-table" id="taskTable">
      ${state.tasks.map((t, i) => `
        <div class="task-row">
          <div class="task-row__top">
            <input class="input" id="task-${i}" type="text" maxlength="120" placeholder="Tarea habitual ${i + 1}"
              value="${esc(t.task)}" data-field="task" data-index="${i}" aria-label="Tarea habitual ${i + 1}">
            <button type="button" class="icon-btn" data-action="task-del" data-index="${i}" aria-label="Eliminar tarea ${i + 1}">×</button>
          </div>
          <div class="task-row__selects">
            <div>
              <span class="field-label">¿Me da energía o me agota?</span>
              <select class="select" data-field="energy" data-index="${i}" aria-label="Energía de la tarea ${i + 1}">${opts(a.energyOptions, t.energy, 'Elegir')}</select>
            </div>
            <div>
              <span class="field-label">Nivel de destreza</span>
              <select class="select" data-field="skill" data-index="${i}" aria-label="Destreza en la tarea ${i + 1}">${opts(a.skillOptions, t.skill, 'Elegir')}</select>
            </div>
          </div>
        </div>`).join('')}
    </div>
    <button type="button" class="btn btn--ghost btn--block" data-action="task-add" style="margin-top:10px">+ Agregar tarea</button>
    <div id="auditSummary">${auditSummaryHtml()}</div>`;
}

function auditSummaryHtml() {
  const s = auditSummary();
  if (!s.rows.length) return `<div class="pending">Escribe al menos una tarea para ver tu balance de energía.</div>`;
  const list = (arr) => arr.map((t) => `<li>${esc(t.task)}</li>`).join('');
  return `
    <div class="summary-grid">
      <div class="stat"><span class="stat__value">${s.rows.length}</span><span class="stat__label">Tareas evaluadas</span></div>
      <div class="stat state-ok"><span class="stat__value">${s.gives.length}</span><span class="stat__label">Me dan energía</span></div>
      <div class="stat state-warn"><span class="stat__value">${s.drains.length}</span><span class="stat__label">Me agotan</span></div>
    </div>
    ${s.genius.length ? `<div class="result state-ok"><h4 class="result__title">Haz más de esto</h4><p class="result__text">Te dan energía y además las haces bien:</p><ul class="insight-list">${list(s.genius)}</ul></div>` : ''}
    ${s.toDelegate.length ? `<div class="result state-warn"><h4 class="result__title">Candidatas a delegar o automatizar</h4><p class="result__text">Te quitan energía, aunque las hagas bien:</p><ul class="insight-list">${list(s.toDelegate)}</ul></div>` : ''}
    ${s.toDevelop.length ? `<div class="result" style="border-color:var(--border)"><h4 class="result__title">Disfrutas, pero aún puedes mejorar</h4><ul class="insight-list">${list(s.toDevelop)}</ul></div>` : ''}`;
}

function exerciseBHtml() {
  const b = GUIDE.workzone.exB;
  const total = b.questions.length;
  const answered = countAnswered(state.test);
  const pages = Math.ceil(total / TEST_PAGE_SIZE);
  const page = Math.min(state.testPage, pages - 1);
  const start = page * TEST_PAGE_SIZE;
  const slice = b.questions.slice(start, start + TEST_PAGE_SIZE);

  return `
    <h3 class="block__title">${esc(b.title)}</h3>
    <p class="block__sub">${esc(b.intro)}</p>
    <div class="legend surface">
      ${b.options.map((o) => `<div class="legend__item"><span class="legend__key">(${o.value})</span><span><strong>${esc(o.label)}:</strong> ${esc(o.hint)}</span></div>`).join('')}
    </div>

    <div class="test-progress">
      <span class="mono">${pad(answered)} / ${total}</span>
      <div class="test-progress__bar"><span style="width:${(answered / total) * 100}%"></span></div>
      <span class="mono">Pág. ${page + 1}/${pages}</span>
    </div>

    <div class="q-list" id="testList">
      ${slice.map((q, k) => {
        const i = start + k;
        return `
        <div class="question" role="group" aria-labelledby="test-q-${i}">
          <span class="question__num mono">${pad(i + 1)} / ${total}</span>
          <p class="question__text" id="test-q-${i}">${esc(q)}</p>
          <div class="options options--3">
            ${b.options.map((o) => optionBtn({ action: 'test', index: i, value: o.value, label: o.label, key: o.value, pressed: state.test[i] === o.value })).join('')}
          </div>
        </div>`;
      }).join('')}
    </div>

    <div class="pager">
      <button type="button" class="btn btn--ghost" data-action="test-page" data-value="-1" ${page === 0 ? 'disabled' : ''}>← Anteriores</button>
      <button type="button" class="btn btn--ghost" data-action="test-page" data-value="1" ${page === pages - 1 ? 'disabled' : ''}>Siguientes →</button>
    </div>

    <div id="testResult">${testResultHtml()}</div>`;
}

function testResultHtml() {
  const b = GUIDE.workzone.exB;
  const answered = countAnswered(state.test);
  if (answered < b.questions.length) {
    const firstMissing = state.test.findIndex((v) => v === null);
    return `<div class="pending">Te faltan ${b.questions.length - answered} afirmaciones. Al responder las ${b.questions.length} verás tus talentos naturales, competencias y frustraciones.
      ${answered > 0 ? `<br><button type="button" class="link-btn" data-action="test-jump" data-index="${firstMissing}">Ir a la primera sin responder (nº ${firstMissing + 1})</button>` : ''}</div>`;
  }
  const r = talentResult();
  const tagClass = { natural: 'state-ok', competencia: '', frustracion: 'state-warn' };
  const names = (arr) => arr.map((s) => s.name).join(' y ');
  return `
    <div class="block" id="talentResults">
      <h3 class="block__title">Tu diagnóstico final</h3>
      <p class="block__sub">Respuestas por talento: (A) energía · (B) igual · (C) agota.</p>
      <div class="bars">
        ${r.scores.map((s) => `
          <div class="bar">
            <div class="bar__head">
              <span class="bar__name">${esc(s.name)}</span>
              <span class="bar__tag ${tagClass[r.category[s.id]]}">${esc(b.results[r.category[s.id]].label)}</span>
            </div>
            <div class="bar__track" aria-hidden="true">
              <span class="bar__a" style="width:${(s.A / s.total) * 100}%"></span>
              <span class="bar__b" style="width:${(s.B / s.total) * 100}%"></span>
              <span class="bar__c" style="width:${(s.C / s.total) * 100}%"></span>
            </div>
            <div class="bar__nums">A ${s.A} · B ${s.B} · C ${s.C} <span class="muted">de ${s.total}</span></div>
          </div>`).join('')}
      </div>
      <div class="result-groups">
        <div class="result state-ok"><span class="result__score">${esc(b.results.natural.title)}</span><h4 class="result__title">${esc(names(r.natural))}</h4><p class="result__text">${esc(b.results.natural.text)}</p></div>
        <div class="result" style="border-color:var(--border)"><span class="result__score muted">${esc(b.results.competencia.title)}</span><h4 class="result__title">${esc(names(r.competencia))}</h4><p class="result__text muted">${esc(b.results.competencia.text)}</p></div>
        <div class="result state-warn"><span class="result__score">${esc(b.results.frustracion.title)}</span><h4 class="result__title">${esc(names(r.frustracion))}</h4><p class="result__text">${esc(b.results.frustracion.text)}</p></div>
      </div>
    </div>`;
}

/* ---------- Sección 4 · Plan de acción ---------- */
function planItems() {
  const items = {};
  GUIDE.plan.phases.forEach((p) => {
    p.doMore.forEach((t, i) => (items[`${p.id}-do-${i}`] = { text: `Hacer más: ${t}`, phase: p.name }));
    p.delegate.forEach((t, i) => (items[`${p.id}-del-${i}`] = { text: `Delegar: ${t}`, phase: p.name }));
  });
  state.customTasks.forEach((c) => (items[c.id] = { text: c.text, phase: 'Tarea propia' }));
  return items;
}

function priorityListHtml(items = planItems()) {
  const ids = state.plan.filter((id) => items[id]);
  if (!ids.length) return `<div class="pending">Aún no has seleccionado tareas.</div>`;
  return `<ol class="priority-list">
    ${ids.map((id, i) => `
      <li class="priority">
        <span class="priority__n">${pad(i + 1)}</span>
        <span class="priority__text">${esc(items[id].text)}<span class="priority__phase">${esc(items[id].phase)}</span></span>
        <span class="priority__actions">
          <button type="button" class="icon-btn" data-action="plan-move" data-id="${id}" data-value="-1" aria-label="Subir prioridad" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="icon-btn" data-action="plan-move" data-id="${id}" data-value="1" aria-label="Bajar prioridad" ${i === ids.length - 1 ? 'disabled' : ''}>↓</button>
        </span>
      </li>`).join('')}
  </ol>`;
}

function renderPlan() {
  const p = GUIDE.plan;
  const testDone = isComplete(state.test);
  const rec = testDone ? talentResult() : null;
  const recommended = rec ? rec.phases : [];
  const items = planItems();
  const checkbox = (id, label) => `
    <label class="check">
      <input type="checkbox" data-action="plan-toggle" data-id="${id}" ${state.plan.includes(id) ? 'checked' : ''}>
      <span class="check__text">${esc(label)}</span>
    </label>`;

  const banner = rec
    ? `<div class="result state-ok"><span class="result__score">Según tu test</span><h3 class="result__title">Tus talentos naturales: ${esc(rec.natural.map((s) => s.name).join(' y '))}</h3><p class="result__text">Te recomendamos empezar por la fase marcada como «Tu zona».</p></div>`
    : `<div class="pending">Completa el test del Ejercicio B (Zona de trabajo) para ver qué fase encaja con tus talentos. <button type="button" class="link-btn" data-action="goto-test">Ir al test</button></div>`;

  const order = rec ? [...p.phases].sort((a, b) => recommended.includes(b.id) - recommended.includes(a.id)) : p.phases;

  sections[3].innerHTML = `
    ${stepHead(3, p.title, p.intro)}
    ${banner}

    <div class="block">
      <h3 class="block__title">Tus tareas inmediatas</h3>
      <p class="block__sub">Las tareas que marques aparecerán aquí. Usa las flechas para ordenarlas de mayor a menor prioridad.</p>
      <div id="priorityList">${priorityListHtml(items)}</div>
    </div>

    ${order.map((ph) => `
      <div class="card phase-plan ${recommended.includes(ph.id) ? 'is-recommended' : ''}">
        <div class="phase-plan__head">
          <h3 class="phase-plan__name">${esc(ph.name)}</h3>
          ${recommended.includes(ph.id) ? '<span class="badge">Tu zona</span>' : ''}
        </div>
        <p class="phase-plan__talents">${esc(ph.talents)}</p>
        <span class="group-label mono">Tareas para hacer más</span>
        ${ph.doMore.map((t, i) => checkbox(`${ph.id}-do-${i}`, t)).join('')}
        <span class="group-label mono">Trata de delegar</span>
        ${ph.delegate.map((t, i) => checkbox(`${ph.id}-del-${i}`, t)).join('')}
        <span class="group-label mono">Roles adecuados</span>
        <div class="chips">${ph.roles.map((r) => `<span class="chip">${esc(r)}</span>`).join('')}</div>
      </div>`).join('')}

    <div class="card phase-plan">
      <h3 class="phase-plan__name">Agrega tu propia tarea</h3>
      <p class="phase-plan__talents">¿Algo concreto de tu trabajo que quieras hacer más o delegar?</p>
      ${state.customTasks.map((c) => checkbox(c.id, c.text)).join('')}
      <form class="custom-add" data-action="custom-add">
        <input class="input" type="text" name="custom" maxlength="120" placeholder="Ej.: Pedir apoyo con los reportes mensuales" aria-label="Nueva tarea propia">
        <button type="submit" class="btn btn--primary">Añadir</button>
      </form>
    </div>`;
}

/* ---------- Sección 5 · Reflexión de cierre + módulo de conversión ---------- */
function renderQuiz() {
  const q = GUIDE.quiz;
  const sub = state.quizSubmitted;
  const done = isComplete(state.quiz);

  let resultHtml = '';
  if (sub) {
    const r = quizResult();
    resultHtml = `
      <div class="result state-${r.tone}" id="quizResult">
        <span class="result__score">Tu puntaje · ${r.correct} / ${r.total} aciertos</span>
        <h3 class="result__title">${esc(r.title)}</h3>
        <p class="result__text">${esc(r.text)}</p>
      </div>
      <button type="button" class="link-btn" data-action="quiz-retry">Repetir el test</button>
      ${leadHtml()}`;
  }

  sections[4].innerHTML = `
    ${stepHead(4, q.title, q.intro)}
    <div class="q-list">
      ${q.questions.map((item, i) => {
        const ok = state.quiz[i] === item.answer;
        const cls = sub ? (ok ? 'is-correct' : 'is-wrong') : '';
        return `
        <div class="question ${cls}" role="group" aria-labelledby="quiz-q-${i}">
          <span class="question__num mono">Afirmación ${pad(i + 1)}</span>
          <p class="question__text" id="quiz-q-${i}">${esc(item.text)}</p>
          <div class="options options--2">
            ${q.options.map((o) => optionBtn({ action: 'quiz', index: i, value: o.value, label: o.label, pressed: state.quiz[i] === o.value, disabled: sub })).join('')}
          </div>
          ${sub ? `<div class="feedback state-${ok ? 'ok' : 'warn'}"><strong>${ok ? 'Correcto' : 'Incorrecto'} · Es ${item.answer ? 'Verdadero' : 'Falso'}</strong>${esc(item.explanation)}</div>` : ''}
        </div>`;
      }).join('')}
    </div>
    ${sub ? '' : `
      <button type="button" class="btn btn--primary btn--block" data-action="quiz-submit" style="margin-top:16px" ${done ? '' : 'disabled'}>Comprobar respuestas</button>
      <p class="nav-hint">${done ? '' : `Responde las ${q.questions.length} afirmaciones para ver tu puntaje.`}</p>`}
    ${resultHtml}`;
}

function leadHtml() {
  const l = GUIDE.lead;
  const diagOk = isComplete(state.diag);
  return `
    <form class="lead" id="leadForm" novalidate>
      <span class="lead__eyebrow mono">Reporte personalizado</span>
      <h3 class="lead__title">${esc(l.title)}</h3>
      <p class="lead__text">${esc(l.text)}</p>
      <label class="field-label" for="leadEmail">Correo electrónico</label>
      <input class="input" id="leadEmail" type="email" inputmode="email" autocomplete="email" placeholder="tu@correo.com"
        value="${esc(state.email)}" data-field="email" required>
      <p class="field-error" id="emailError" aria-live="polite"></p>
      <label class="check">
        <input type="checkbox" id="leadConsent" data-field="consent" ${state.consent ? 'checked' : ''}>
        <span class="check__text">${esc(l.consent)}</span>
      </label>
      <button type="submit" class="btn btn--primary btn--block" id="downloadBtn" style="margin-top:16px" disabled>${esc(l.button)}</button>
      <p class="lead__note">${diagOk ? 'Incluye tu Diagnóstico, tu Plan y tu Reflexión.' : 'Completa primero el Diagnóstico Inicial (paso 1).'}</p>
    </form>`;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const isValidEmail = (v) => EMAIL_RE.test(String(v).trim());

function updateLeadButton() {
  const btn = $('#downloadBtn');
  if (!btn) return;
  btn.disabled = !(isValidEmail(state.email) && state.consent && isComplete(state.diag) && state.quizSubmitted);
}

function renderStep(i) {
  [renderDiagnostic, renderConcept, renderWorkzone, renderPlan, renderQuiz][i]();
  if (i === 4) updateLeadButton();
}

function render() {
  renderChrome();
  renderStep(state.step);
}

function goTo(i, focus = true) {
  if (i < 0 || i >= TOTAL_STEPS || !canVisit(i)) return;
  state.step = i;
  save();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (focus) {
    const h = $(`#step-${i + 1}-title`);
    if (h) h.focus({ preventScroll: true });
  }
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, 2600);
}

/* ==========================================================================
   6. EVENTOS (delegación)
   ========================================================================== */

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.tagName === 'FORM') return;
  const { action } = el.dataset;
  const index = Number(el.dataset.index);
  const value = el.dataset.value;

  switch (action) {
    case 'goto': goTo(index); break;

    case 'diag': {
      const wasDone = isComplete(state.diag);
      state.diag[index] = value;
      save();
      renderDiagnostic();
      renderChrome();
      if (!wasDone && isComplete(state.diag)) $('#diagResult').scrollIntoView({ behavior: 'smooth', block: 'center' });
      break;
    }

    case 'quote': {
      const n = GUIDE.concept.quotes.length;
      state.quote = (state.quote + Number(value) + n) % n;
      save(); renderConcept(); break;
    }
    case 'quote-go': state.quote = index; save(); renderConcept(); break;

    case 'tab': state.workTab = value; save(); renderWorkzone(); break;

    case 'task-add':
      state.tasks.push({ task: '', energy: '', skill: '' });
      save(); renderWorkzone();
      $(`#task-${state.tasks.length - 1}`).focus();
      break;
    case 'task-del':
      state.tasks.splice(index, 1);
      if (!state.tasks.length) state.tasks.push({ task: '', energy: '', skill: '' });
      save(); renderWorkzone(); break;

    case 'test': {
      const wasDone = isComplete(state.test);
      state.test[index] = value;
      save();
      // Re-render parcial para no perder la posición de scroll
      el.parentElement.querySelectorAll('.option').forEach((b) => b.setAttribute('aria-pressed', b === el));
      const answered = countAnswered(state.test);
      const total = state.test.length;
      $('.test-progress .mono').textContent = `${pad(answered)} / ${total}`;
      $('.test-progress__bar span').style.width = `${(answered / total) * 100}%`;
      $('#testResult').innerHTML = testResultHtml();
      renderChrome();
      if (!wasDone && isComplete(state.test)) $('#talentResults').scrollIntoView({ behavior: 'smooth', block: 'start' });
      break;
    }
    case 'test-page':
      state.testPage = Math.max(0, state.testPage + Number(value));
      save(); renderWorkzone();
      $('.test-progress').scrollIntoView({ behavior: 'smooth', block: 'start' });
      break;
    case 'test-jump':
      state.testPage = Math.floor(index / TEST_PAGE_SIZE);
      save(); renderWorkzone();
      document.getElementById(`test-q-${index}`).scrollIntoView({ behavior: 'smooth', block: 'center' });
      break;
    case 'goto-test':
      state.workTab = 'B'; goTo(2); break;

    case 'plan-move': {
      const i = state.plan.indexOf(el.dataset.id);
      const j = i + Number(value);
      if (i < 0 || j < 0 || j >= state.plan.length) return;
      [state.plan[i], state.plan[j]] = [state.plan[j], state.plan[i]];
      save(); $('#priorityList').innerHTML = priorityListHtml(); break;
    }

    case 'quiz':
      if (state.quizSubmitted) return;
      state.quiz[index] = value === 'true';
      save(); renderQuiz(); break;
    case 'quiz-submit':
      if (!isComplete(state.quiz)) return;
      state.quizSubmitted = true;
      save(); renderQuiz(); renderChrome();
      $('#quizResult').scrollIntoView({ behavior: 'smooth', block: 'center' });
      break;
    case 'quiz-retry':
      state.quizSubmitted = false;
      state.quiz = state.quiz.map(() => null);
      save(); renderQuiz(); renderChrome();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      break;
  }
});

document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.action === 'plan-toggle') {
    const id = el.dataset.id;
    state.plan = el.checked ? [...state.plan.filter((x) => x !== id), id] : state.plan.filter((x) => x !== id);
    save(); $('#priorityList').innerHTML = priorityListHtml(); renderChrome();
    return;
  }
  const { field } = el.dataset;
  if (field === 'energy' || field === 'skill') {
    state.tasks[Number(el.dataset.index)][field] = el.value;
    save();
    $('#auditSummary').innerHTML = auditSummaryHtml();
  }
  if (field === 'consent') {
    state.consent = el.checked;
    save(); updateLeadButton();
  }
});

document.addEventListener('input', (e) => {
  const el = e.target;
  const { field } = el.dataset;
  if (field === 'task') {
    state.tasks[Number(el.dataset.index)].task = el.value;
    save();
    $('#auditSummary').innerHTML = auditSummaryHtml();
  }
  if (field === 'email') {
    state.email = el.value.trim();
    save();
    $('#emailError').textContent = '';
    updateLeadButton();
  }
});

document.addEventListener('focusout', (e) => {
  if (e.target.dataset && e.target.dataset.field === 'email' && state.email && !isValidEmail(state.email)) {
    $('#emailError').textContent = 'Introduce un correo electrónico válido.';
  }
});

document.addEventListener('submit', (e) => {
  const form = e.target;
  if (form.dataset.action === 'custom-add') {
    e.preventDefault();
    const text = form.custom.value.trim();
    if (!text) return;
    const id = `custom-${Date.now()}`;
    state.customTasks.push({ id, text });
    state.plan.push(id);
    save(); renderPlan(); renderChrome();
    return;
  }
  if (form.id === 'leadForm') {
    e.preventDefault();
    handleDownload();
  }
});

$('#prevBtn').addEventListener('click', () => goTo(state.step - 1));
$('#nextBtn').addEventListener('click', () => goTo(state.step + 1));
$('#resetBtn').addEventListener('click', () => {
  if (!window.confirm('¿Seguro que quieres borrar todas tus respuestas y empezar de nuevo?')) return;
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
  state = defaultState();
  render();
  window.scrollTo({ top: 0 });
  toast('Diagnóstico reiniciado');
});

/* ==========================================================================
   7. LEADS, WEBHOOK Y PDF
   ========================================================================== */

// Payload estándar de la plantilla maestra: SOLO estos 5 campos (sin resultados).
function buildPayload() {
  return {
    email: state.email,
    consentimiento: state.consent,
    fecha: new Date().toISOString(),
    guia: GUIDE.title,
    slug: GUIDE.slug
  };
}

// Envío "fire and forget": nunca bloquea ni rompe la descarga del PDF.
// Se usa text/plain para evitar el preflight CORS (compatible con Make, Zapier y Google Apps Script).
function sendToWebhook(payload) {
  if (!WEBHOOK_URL) return;
  try {
    fetch(WEBHOOK_URL, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }).catch(() => {});
  } catch (e) { /* ignore */ }
}

// Conversión (Lead): se dispara tras validar los datos y descargar el PDF,
// una sola vez por sesión del navegador aunque el usuario vuelva a descargar.
const LEAD_SESSION_KEY = `klevam:lead-enviado:${GUIDE.slug}`;

function trackLeadOnce() {
  try {
    if (sessionStorage.getItem(LEAD_SESSION_KEY)) return;
    sessionStorage.setItem(LEAD_SESSION_KEY, '1');
  } catch (e) { /* sin sessionStorage: se envía igual */ }

  if (typeof fbq === 'function') {
    fbq('track', 'Lead', { content_name: 'Diagnostico Talentos Laborales' });
  }
  if (typeof gtag === 'function') {
    gtag('event', 'generate_lead', { event_category: 'conversion', event_label: 'talentos_pdf' });
  }
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

async function getJsPDF() {
  if (window.jspdf && window.jspdf.jsPDF) return window.jspdf.jsPDF;
  await loadScript(JSPDF_FALLBACK_URL);
  if (window.jspdf && window.jspdf.jsPDF) return window.jspdf.jsPDF;
  throw new Error('jsPDF no disponible');
}

async function handleDownload() {
  if (!isValidEmail(state.email)) { $('#emailError').textContent = 'Introduce un correo electrónico válido.'; return; }
  if (!state.consent || !isComplete(state.diag) || !state.quizSubmitted) return;

  const btn = $('#downloadBtn');
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Generando PDF…';

  sendToWebhook(buildPayload());

  try {
    const JsPDF = await getJsPDF();
    const doc = buildReport(JsPDF, { email: state.email, date: new Date() });
    doc.save(`klevam-reporte-${GUIDE.slug}.pdf`);
    trackLeadOnce();
    toast('Reporte descargado');
  } catch (err) {
    console.error(err);
    toast('No se pudo generar el PDF. Revisa tu conexión e inténtalo de nuevo.');
  } finally {
    btn.textContent = label;
    updateLeadButton();
  }
}

// Las fuentes estándar de jsPDF usan WinAnsi: normalizamos comillas y guiones.
const pdfText = (s) => String(s)
  .replace(/[«»“”]/g, '"')
  .replace(/[‘’]/g, "'")
  .replace(/[–—]/g, '-')
  .replace(/…/g, '...');

function buildReport(JsPDF, data) {
  const doc = new JsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;               // margen
  const CW = W - M * 2;       // ancho de contenido
  const C = {
    text: [28, 25, 23], text2: [87, 83, 78], border: [231, 229, 228], surface: [245, 245, 244],
    okT: [22, 101, 52], okB: [240, 253, 244], okL: [187, 247, 208],
    warnT: [146, 64, 14], warnB: [255, 251, 235], warnL: [253, 230, 138]
  };
  let y = M;

  const ensure = (h) => { if (y + h > H - M - 20) { doc.addPage(); y = M; } };
  const font = (style, size, color) => { doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(...color); };
  const lines = (txt, size, width = CW) => { doc.setFontSize(size); return doc.splitTextToSize(pdfText(txt), width); };
  const write = (txt, { size = 10.5, style = 'normal', color = C.text, x = M, width = CW, gap = 4, lh = 1.45 } = {}) => {
    font(style, size, color);
    const ls = lines(txt, size, width);
    const h = ls.length * size * lh;
    ensure(h);
    doc.text(ls, x, y + size, { lineHeightFactor: lh });
    y += h + gap;
  };
  const rule = () => { doc.setDrawColor(...C.border); doc.setLineWidth(1); doc.line(M, y, W - M, y); };
  const box = (tone, title, score, text) => {
    const pal = tone === 'ok' ? [C.okB, C.okL, C.okT] : [C.warnB, C.warnL, C.warnT];
    const pad = 14;
    const tl = lines(text, 10.5, CW - pad * 2);
    const h = pad + 10 + 6 + 15 + 6 + tl.length * 10.5 * 1.45 + pad;
    ensure(h);
    doc.setFillColor(...pal[0]); doc.setDrawColor(...pal[1]);
    doc.roundedRect(M, y, CW, h, 6, 6, 'FD');
    let yy = y + pad + 9;
    font('bold', 8.5, pal[2]); doc.text(pdfText(score).toUpperCase(), M + pad, yy);
    yy += 18;
    font('bold', 13, pal[2]); doc.text(pdfText(title), M + pad, yy);
    yy += 10;
    font('normal', 10.5, pal[2]); doc.text(tl, M + pad, yy + 10.5, { lineHeightFactor: 1.45 });
    y += h + 14;
  };
  const sectionTitle = (label, title) => {
    ensure(170); // título + caja de resultado juntos
    font('normal', 8.5, C.text2); doc.text(pdfText(label).toUpperCase(), M, y + 8.5);
    y += 16;
    write(title, { size: 15, style: 'bold', gap: 10 });
  };
  const answerRow = (n, question, answerLabel, extra) => {
    const qLines = lines(question, 10.5, CW - 125);
    const h = Math.max(qLines.length * 10.5 * 1.45, 16) + 14 + (extra ? lines(extra.text, 9.5, CW - 30).length * 9.5 * 1.45 + 6 : 0);
    ensure(h);
    font('normal', 9, C.text2); doc.text(pad2(n), M, y + 10.5);
    font('normal', 10.5, C.text); doc.text(qLines, M + 26, y + 10.5, { lineHeightFactor: 1.45 });
    font('bold', 10.5, C.text); doc.text(pdfText(answerLabel), W - M, y + 10.5, { align: 'right' });
    y += qLines.length * 10.5 * 1.45 + 4;
    if (extra) {
      font(extra.bold ? 'bold' : 'normal', 9.5, extra.color);
      const el = lines(extra.text, 9.5, CW - 30);
      doc.text(el, M + 26, y + 9.5, { lineHeightFactor: 1.45 });
      y += el.length * 9.5 * 1.45 + 6;
    }
    y += 6;
    rule();
    y += 10;
  };
  const pad2 = (n) => String(n).padStart(2, '0');

  /* --- Encabezado --- */
  font('bold', 22, C.text); doc.text(BRAND.name, M, y + 18);
  font('normal', 10, C.text2); doc.text(BRAND.url, W - M, y + 16, { align: 'right' });
  y += 32; rule(); y += 22;

  font('normal', 8.5, C.text2); doc.text('REPORTE PERSONALIZADO DE RESULTADOS', M, y);
  y += 10;
  write(`Guía Accionable: ${GUIDE.title}`, { size: 19, style: 'bold', gap: 4 });
  write(`Basado en el libro "${GUIDE.book}" de ${GUIDE.author}`, { size: 10.5, color: C.text2, gap: 12 });

  const dateStr = new Date(data.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  doc.setFillColor(...C.surface);
  doc.roundedRect(M, y, CW, 42, 6, 6, 'F');
  font('normal', 8.5, C.text2); doc.text('FECHA', M + 14, y + 16); doc.text('CORREO', M + CW / 2, y + 16);
  font('bold', 10.5, C.text); doc.text(pdfText(dateStr), M + 14, y + 31); doc.text(pdfText(data.email), M + CW / 2, y + 31);
  y += 62;

  /* --- 1. Diagnóstico inicial --- */
  const d = diagnosticResult();
  sectionTitle('Sección 1 · Diagnóstico inicial', GUIDE.diagnostic.title);
  box(d.tone, d.title, `${d.yes} / ${d.total} respuestas "Sí"`, d.text);
  GUIDE.diagnostic.questions.forEach((question, i) => answerRow(i + 1, question, state.diag[i] === 'si' ? 'Sí' : 'No'));
  y += 10;

  /* --- 4. Plan de acción --- */
  sectionTitle('Sección 4 · Plan de acción', GUIDE.plan.title);
  if (isComplete(state.test)) {
    const t = talentResult();
    const zones = GUIDE.plan.phases.filter((ph) => t.phases.includes(ph.id)).map((ph) => ph.name).join(' y ');
    box('ok', t.natural.map((x) => x.name).join(' y '), 'Tus talentos naturales',
      `Tu zona: ${zones}. Frustraciones a delegar: ${t.frustracion.map((x) => x.name).join(' y ')}.`);
  }
  const items = planItems();
  const chosen = state.plan.filter((id) => items[id]);
  if (chosen.length) {
    write('Tus tareas inmediatas, en orden de prioridad:', { size: 10.5, color: C.text2, gap: 8 });
    chosen.forEach((id, i) => answerRow(i + 1, items[id].text, items[id].phase));
  } else {
    write('No seleccionaste tareas en el Plan de acción.', { size: 10.5, color: C.text2, gap: 8 });
  }
  y += 10;

  /* --- 5. Reflexión de cierre --- */
  const q = quizResult();
  sectionTitle('Sección 5 · Reflexión de cierre', GUIDE.quiz.title);
  box(q.tone, q.title, `Tu puntaje · ${q.correct} / ${q.total} aciertos`, q.text);
  GUIDE.quiz.questions.forEach((item, i) => {
    const ok = state.quiz[i] === item.answer;
    answerRow(i + 1, item.text, `Tu respuesta: ${state.quiz[i] ? 'V' : 'F'}`, {
      text: `${ok ? 'Correcto' : 'Incorrecto'} · Es ${item.answer ? 'Verdadero' : 'Falso'}. ${item.explanation}`,
      color: ok ? C.okT : C.warnT
    });
  });

  /* --- Pie de página --- */
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...C.border); doc.line(M, H - 40, W - M, H - 40);
    font('normal', 8.5, C.text2);
    doc.text(pdfText(`${BRAND.url} · Guía Accionable: ${GUIDE.title}`), M, H - 26);
    doc.text(`${p} / ${pages}`, W - M, H - 26, { align: 'right' });
  }
  return doc;
}

/* ==========================================================================
   INICIO
   ========================================================================== */
renderShell();
if (!canVisit(state.step)) state.step = 0;
render();