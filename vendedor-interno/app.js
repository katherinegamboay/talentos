/* ==========================================================================
   KLEVAM · Guía accionable interactiva
   --------------------------------------------------------------------------
   Estructura de este archivo (pensada para reutilizarse como plantilla):
     1. CONFIGURACIÓN   → webhook, clave de almacenamiento, marca.
     2. CONTENIDO       → todo el texto de la guía (lo único que cambia entre apps).
     3. ESTADO          → LocalStorage + valores por defecto.
     4. CÁLCULOS        → puntajes de diagnóstico, análisis y reflexión.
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
const STORAGE_KEY = 'klevam:vendedor-interno:v1';
const JSPDF_FALLBACK_URL = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js';

/* ==========================================================================
   2. CONTENIDO DE LA GUÍA
   ========================================================================== */

// Las 22 acciones del Plan de acción (se numeran del 1 al 22, como en la guía).
const ACTIONS = [
  'Reconoce que eres un vendedor: cambia tu mentalidad y dilo en voz alta.',
  'Planea tus interacciones importantes antes de reuniones o eventos.',
  'Busca oportunidades de conectar en eventos sociales y profesionales.',
  'Practica la escucha activa en cada conversación: escucha antes de hablar.',
  'Haz preguntas abiertas para descubrir las necesidades de los demás.',
  'Genera confianza mostrando interés genuino por las personas.',
  'Presenta lo que haces en tu vida diaria de manera natural.',
  'Aprovecha las redes sociales para hablar de tu trabajo y tus logros.',
  'Pide lo que quieres: una reunión, una oportunidad, un feedback.',
  'Da seguimiento a cada conexión que hagas, aunque sea breve.',
  'Haz un inventario de las habilidades que puedes ofrecer a otros.',
  'Viste de forma profesional y coherente con tu mensaje.',
  'Muestra gratitud en cada oportunidad que recibas.',
  'Sé voluntario en tu comunidad para expandir tu red de contactos.',
  'Comparte tus éxitos y aprendizajes en tus redes sociales.',
  'En reuniones sociales, menciona qué haces de manera breve y natural.',
  'Haz una lista de cinco personas a las que puedas ayudar en tu entorno actual.',
  'Sé auténtico: nunca finjas un interés que no sientes realmente.',
  'Agrega amabilidad a tu día: sonríe, escucha y agradece.',
  'Refuerza la confianza de los demás: reconoce públicamente sus logros.',
  'Cuando termines un trabajo o proyecto, pregunta por el siguiente.',
  'Acepta las solicitudes de contacto en redes sociales y envía un mensaje de bienvenida a cada nueva conexión.'
];

const GUIDE = {
  slug: 'vendedor-interno',
  eyebrow: 'Guía accionable',
  title: 'Ya eres vendedor',
  book: 'Todos los trabajos son de ventas',
  author: 'Cindy McGovern',
  leadName: 'Diagnostico Ya Eres Vendedor', // content_name de la conversión Lead (Meta)

  // Nombres fijos de las etapas en la plantilla maestra (no cambiar entre apps).
  steps: ['Diagnóstico', 'Concepto', 'Análisis', 'Plan', 'Reflexión'],

  /* ---------- Sección 1 · Diagnóstico inicial ---------- */
  diagnostic: {
    title: '¿Estás dejando pasar oportunidades por creer que «no eres vendedor»?',
    intro: 'Responde con sinceridad a las siguientes preguntas para descubrir cómo te relacionas hoy con la idea de vender.',
    options: [{ value: 'si', label: 'Sí' }, { value: 'no', label: 'No' }],
    questions: [
      '¿Sientes incomodidad o vergüenza cuando tienes que pedir algo, como un aumento, un cliente, una reunión o un favor?',
      '¿Piensas que vender es cosa de «vendedores» y que no tiene nada que ver con tu trabajo o tu forma de ser?',
      '¿Cuando alguien te pregunta a qué te dedicas, respondes con una frase rápida y cambias de tema?',
      '¿Terminas un trabajo o proyecto y esperas a que te llamen otra vez, en lugar de preguntar por el siguiente?',
      '¿Conoces a gente interesante en reuniones o eventos, pero casi nunca vuelves a contactarla después?'
    ],
    threshold: 2, // Nº de "Sí" a partir del cual se muestra la alerta
    results: {
      warn: {
        title: 'Vendes sin darte cuenta, pero sin propósito',
        text: 'Es probable que estés vendiendo sin darte cuenta, pero sin propósito, y que por eso se te escapen oportunidades que ya tienes al alcance de la mano. No es falta de talento: es una creencia que te dice que vender es algo ajeno a ti. Cindy McGovern lo deja claro desde el inicio: «Eres un vendedor, todos lo son, les guste o no». La buena noticia es que, si sabes escuchar, te interesa la gente y tienes una habilidad que resuelve problemas, ya tienes lo necesario para vender.'
      },
      ok: {
        title: 'Ya vendes con bastante naturalidad',
        text: 'Tus respuestas muestran pocas señales de las creencias que alejan de vender: pides lo que necesitas, hablas de lo que haces y das seguimiento. Probablemente ya vendes a propósito, aunque no lo llames así. Esta guía te ayudará a hacerlo con más intención, confianza y constancia.'
      }
    }
  },

  /* ---------- Sección 2 · Concepto clave ---------- */
  concept: {
    title: 'Todos somos vendedores',
    paragraphs: [
      'Vender no es presionar ni convencer: es descubrir lo que el otro necesita y ofrecerle una solución. Cada vez que pides un aumento, propones una idea en una reunión, buscas un nuevo cliente o recomiendas a alguien, estás vendiendo. La mayoría lo hace de manera informal y casi sin darse cuenta.',
      'Cindy McGovern propone dar el siguiente paso: aceptar a tu vendedor interno y empezar a vender a propósito, aunque la palabra «ventas» no aparezca en tu tarjeta de presentación. Si ya haces un buen trabajo, ya estás vendiendo; ahora se trata de hacerlo de forma consciente.',
      'El enfoque del libro es la venta consultiva: nace del interés genuino por las personas, de escuchar antes de hablar y de dar antes de recibir. No necesitas cambiar tu personalidad ni volverte insistente; necesitas ser auténtico, amable, coherente con lo que dices y tener el valor de pedir.'
    ],
    truths: [
      { n: '1', name: 'Eres un vendedor', desc: 'Todos lo son, les guste o no.' },
      { n: '2', name: 'Siempre estás vendiendo', desc: 'Todo el tiempo deberías estar vendiendo, al menos de manera informal.' },
      { n: '3', name: 'Vender impulsa tu carrera', desc: 'Vender, aunque sea de manera informal, ayudará a tu carrera y a tu negocio.' }
    ],
    salesSteps: [
      { name: 'Planear', desc: 'Antes de pedir, responde cinco preguntas: ¿Qué quieres? ¿Quién puede ayudarte? ¿Sabes cómo obtener lo que quieres? ¿Cuáles son tus debilidades? ¿Cuánta confianza tienes?' },
      { name: 'Buscar oportunidades', desc: 'Acepta las solicitudes de las redes sociales, sé voluntario en tu comunidad, habla de trabajo en momentos sociales y cuenta a las personas qué haces.' },
      { name: 'Generar confianza', desc: 'Empieza con un interés genuino en la otra persona y se construye con cuatro cosas: escuchar con atención, observar, hablar y comportarte.' },
      { name: 'Pedir lo que quieres', desc: 'Pide, no exijas. Ten el valor de pedir una reunión, un aumento, un cliente o una oportunidad, después de haber dado algo de valor.' },
      { name: 'Dar seguimiento', desc: 'Vuelve a contactar a cada persona que conoces y, cuando termines un trabajo, pregunta por el siguiente.' }
    ],
    practices: ['Dar, después recibir', 'Pedir, no exigir', 'Primero escuchar, luego responder', 'Ser auténtico', 'Generar confianza'],
    quotes: [
      'Tres verdades importantes: primero, eres un vendedor, todos lo son, les guste o no. Segundo, todo el tiempo deberías estar vendiendo, al menos de manera informal. Y tercero, vender, aunque sea de manera informal, ayudará a tu carrera y negocio.',
      'Los cinco pasos para vender son: primero, planear; segundo, buscar oportunidades; tercero, generar confianza; cuarto, pedir lo que quieres; y quinto, dar seguimiento.',
      'Todo aquel que se relaciona con otras personas como parte de su rutina está en posición perfecta de venderles productos y servicios.',
      'Si estás bien vestido, eres agradable, bueno con las pláticas breves y te interesa lo que las personas tienen que decir, entonces puedes vender.',
      'Si tienes una habilidad que resuelve los problemas de otros, puedes vender.',
      'Acepta tu vendedor interno, comprende que tu trabajo es ventas, incluso si esa palabra no aparece en tu tarjeta de presentación.',
      'Considera toda interacción una transacción y cada transacción una venta.',
      'Al hacer un buen trabajo ya vendes; ahora que lo identificas, empieza a vender a propósito.',
      'Las ventas consultivas son una manera de vender que descubre las necesidades de las personas. Se trata de ayudar a otros y ofrecer soluciones a sus necesidades.',
      'Para crear oportunidades de venta, acepta las solicitudes de las redes sociales, sé voluntario en tu comunidad, habla de trabajo en momentos sociales y cuenta a las personas qué haces en el trabajo.',
      'Cuando termines un trabajo, pregunta por el siguiente.',
      'Planear es la clave del éxito: es la clave para hacer las cosas, para empezar, terminar y sentirnos productivos, y también es la clave para vender.',
      'Planear te da la oportunidad de descubrir qué necesitas para ser exitoso. Estas son las cinco preguntas importantes que debes responder mientras haces tu plan: ¿Qué quieres? ¿Quién puede ayudarte? ¿Sabes cómo obtener lo que quieres? ¿Cuáles son tus debilidades? y ¿Cuánta confianza tienes?',
      'Demostrar a otras personas tu interés genuino por algo, solo porque sabes que es importante para ellos, te llevará lejos, siempre y cuando sea auténtico.',
      'Ocho secretos para conectar: asiste y preséntate a las reuniones; diviértete, aunque tengas que fingir; habla; cuida lo que dices; escucha las pistas; toma descansos; retírate cuando lo estimes conveniente; decide una hora límite para quedarte.',
      'Generar confianza inicia con un interés genuino en la otra persona. Necesitas escuchar en serio cuando comparte información y sentimientos contigo, y observarla para determinar si tienes algo que ofrecerle que pueda mejorar su situación.',
      'Generar confianza se trata de hacer cuatro cosas: escuchar con atención, observar, hablar y comportarte.',
      'Escuchar es el secreto de vender lo que sea. Debes hacerlo antes de siquiera pronunciar una palabra, antes de pedir lo que quieres, antes de saltar a cualquier conclusión.',
      'Las mejores prácticas son: dar, después recibir; pedir, no exigir; primero escuchar, luego responder; ser auténtico y generar confianza.',
      'Cinco formas de agregar más amabilidad a tu personalidad: sé más accesible, muestra tu personalidad, haz lo que dijiste, esfuérzate y muestra tu gratitud.'
    ]
  },

  /* ---------- Sección 3 · Análisis (un solo ejercicio: Ejercicio D) ---------- */
  workzone: {
    // Regla de la plantilla maestra: el Análisis tiene SIEMPRE un solo ejercicio.
    title: 'De «yo no vendo» a «vendo ayudando»',
    intro: 'Ya eres vendedor; ahora toca hacerlo a propósito, y eso empieza por cambiar las creencias que te alejan de vender. Tu Plan de acción se arma con estos resultados.',
    beliefsTitle: 'Cambia tus creencias',
    beliefsIntro: 'Lee cada pensamiento limitante y responde con sinceridad si lo piensas. Después compáralo con la mentalidad que propone Cindy McGovern y escribe qué harás distinto a partir de hoy.',
    options: [{ value: 'si', label: 'Sí, lo pienso' }, { value: 'no', label: 'No' }],
    example: {
      belief: 'Yo no soy vendedor, eso no es lo mío',
      mindset: 'Todos somos vendedores; al hacer un buen trabajo ya vendo, ahora lo haré a propósito.',
      action: 'Contar a mi equipo los resultados de mi último proyecto.'
    },
    // actions: números (1-22) de las acciones del Plan que se recomiendan si la creencia aparece.
    beliefs: [
      { text: 'Vender es presionar o convencer a la gente',
        mindset: 'Vender es ayudar: descubrir lo que el otro necesita y ofrecerle una solución. Primero escucho, luego respondo.',
        placeholder: 'Ej.: En mi próxima reunión haré dos preguntas abiertas antes de proponer algo.',
        actions: [4, 5, 6] },
      { text: 'Pedir lo que quiero me hace ver interesado',
        mindset: 'Pedir lo que quiero es uno de los cinco pasos para vender. Si doy antes de recibir y pido sin exigir, pedir es natural.',
        placeholder: 'Ej.: Esta semana pediré una reunión de 20 minutos para presentar mi propuesta.',
        actions: [9, 2] },
      { text: 'Si hago bien mi trabajo, me buscarán solos',
        mindset: 'Al hacer un buen trabajo ya vendo; ahora lo haré a propósito: cuando termine un trabajo, preguntaré por el siguiente.',
        placeholder: 'Ej.: Al entregar este proyecto preguntaré en qué más puedo ayudar.',
        actions: [21, 10, 15] },
      { text: 'No me gustan los eventos, no sirvo para hacer contactos',
        mindset: 'No necesito cambiar mi personalidad: asisto, escucho las pistas, me intereso por la gente y decido una hora límite para retirarme.',
        placeholder: 'Ej.: Iré al próximo evento de mi sector y hablaré con tres personas.',
        actions: [3, 14, 22] },
      { text: 'Hablar de trabajo en reuniones sociales es de mal gusto',
        mindset: 'Hablar de trabajo en momentos sociales y contar a las personas qué hago crea oportunidades, si lo hago de forma breve y natural.',
        placeholder: 'Ej.: Prepararé una frase breve para contar a qué me dedico.',
        actions: [16, 7, 8] }
    ],
    own: {
      title: 'Tu creencia propia (opcional)',
      beliefPlaceholder: 'Ej.: «Me da miedo recibir un no»',
      actionPlaceholder: 'Ej.: Pediré feedback a un cliente esta semana y tomaré el «no» como información.'
    },
    trust: {
      title: 'Test rápido: ¿Generas confianza?',
      intro: 'Responde pensando en tus conversaciones de esta semana.',
      options: [{ value: 'si', label: 'Sí' }, { value: 'no', label: 'Aún no' }],
      statements: [
        { text: 'Escuché con atención antes de hablar o de proponer algo.', actions: [4] },
        { text: 'Hice preguntas abiertas para descubrir lo que la otra persona necesitaba.', actions: [5] },
        { text: 'Di algo de valor antes de pedir algo a cambio.', actions: [17, 11] },
        { text: 'Cumplí lo que dije que iba a hacer.', actions: [10] },
        { text: 'Mostré mi personalidad y fui auténtico, sin fingir interés.', actions: [18, 6] },
        { text: 'Agradecí de forma explícita el tiempo o la ayuda que recibí.', actions: [13, 19] }
      ],
      threshold: 5, // Nº de "Sí" a partir del cual el resultado es positivo
      results: {
        ok: { title: '¡Vas muy bien!', text: 'Generas confianza en tus conversaciones: escuchas, aportas valor y cumples lo que dices. Sigue así y úsalo para pedir lo que quieres.' },
        warn: { title: 'Elige tu reto de la semana', text: 'Elige una de las afirmaciones que aún no cumples y conviértela en tu reto de la próxima semana.' }
      }
    },
    // Si no aparece ninguna creencia ni falta ningún punto de confianza, se recomiendan estas.
    fallbackActions: [21, 15, 20]
  },

  /* ---------- Sección 4 · Plan de acción ---------- */
  plan: {
    title: 'Tu plan para vender ayudando',
    intro: 'Marca al menos una acción que vas a poner en práctica y ordénalas por prioridad. Lo ideal es avanzar semana a semana para que vender se vuelva parte natural de tu forma de trabajar.',
    weeks: [
      { name: 'Semana 1', actions: [1, 11] },
      { name: 'Semana 2', actions: [2, 17] },
      { name: 'Semana 3', actions: [4, 3] },
      { name: 'Semana 4', actions: [9, 10] }
    ]
  },

  /* ---------- Sección 5 · Reflexión de cierre ---------- */
  quiz: {
    title: '¿Ya te reconoces como vendedor?',
    intro: 'Lee las siguientes afirmaciones y marca Verdadero o Falso. El objetivo es evaluar si has interiorizado los conceptos clave de la guía.',
    options: [{ value: true, label: 'Verdadero', short: 'V' }, { value: false, label: 'Falso', short: 'F' }],
    questions: [
      { text: 'Vender es una habilidad exclusiva de quienes trabajan en el área comercial.', answer: false,
        explanation: 'La primera verdad del libro es que todos somos vendedores, nos guste o no. Cualquier persona que se relaciona con otras como parte de su rutina está en posición perfecta de vender.' },
      { text: 'Si haces un buen trabajo, ya estás vendiendo, aunque no te des cuenta.', answer: true,
        explanation: 'Al hacer un buen trabajo ya vendes. La propuesta de la autora es que, ahora que lo sabes, empieces a vender a propósito.' },
      { text: 'El primer paso para vender es pedir lo que quieres lo antes posible.', answer: false,
        explanation: 'El primer paso es planear. Antes de pedir necesitas saber qué quieres, quién puede ayudarte, cómo obtenerlo, cuáles son tus debilidades y cuánta confianza tienes.' },
      { text: 'La venta consultiva consiste en descubrir las necesidades de las personas y ofrecerles soluciones.', answer: true,
        explanation: 'Las ventas consultivas se basan en ayudar a otros: descubrir lo que necesitan y ofrecer soluciones reales a esas necesidades.' },
      { text: 'Para generar confianza lo más importante es hablar mucho y demostrar todo lo que sabes.', answer: false,
        explanation: 'Generar confianza empieza por un interés genuino en la otra persona. Escuchar es el secreto de vender lo que sea, y debes hacerlo antes de pronunciar una palabra.' },
      { text: 'Hablar de tu trabajo en reuniones sociales es una forma válida de crear oportunidades.', answer: true,
        explanation: 'El libro recomienda hablar de trabajo en momentos sociales, contar a las personas qué haces y ser voluntario en tu comunidad para crear oportunidades.' },
      { text: 'Si terminas bien un proyecto, lo correcto es esperar a que te vuelvan a llamar.', answer: false,
        explanation: 'La autora es clara: cuando termines un trabajo, pregunta por el siguiente. Las oportunidades rara vez llegan solas; hay que pedirlas y dar seguimiento.' },
      { text: 'Las mejores prácticas de venta son dar antes de recibir y pedir, no exigir.', answer: true,
        explanation: 'Dar, después recibir; pedir, no exigir; escuchar antes de responder; ser auténtico y generar confianza son las mejores prácticas que propone el libro.' }
    ],
    scoring: [
      { min: 7, tone: 'ok',   title: '¡Excelente!',   text: 'Has comprendido la esencia de la guía, basada en el libro «Todos los trabajos son de ventas». Ya sabes que vender es ayudar y que tienes todo para hacerlo con naturalidad. Tu próximo paso: elige la primera acción de tu plan y pide eso que quieres esta misma semana.' },
      { min: 4, tone: 'warn', title: 'Buen camino',   text: 'Has captado las ideas principales, pero algunas creencias todavía te alejan de vender a propósito. Te convendría repasar el Análisis (paso 3) para practicar cómo generar confianza, pedir sin miedo y dar seguimiento.' },
      { min: 0, tone: 'warn', title: '¡Alerta roja!', text: 'Tus respuestas indican que todavía ves la venta como algo ajeno a ti o como una forma de presionar a otros. No te preocupes, es justo el mito que el libro viene a derribar. Vuelve a leer el Concepto clave (paso 2) y aplica de inmediato la Semana 1 del Plan de acción. Recuerda: si tienes una habilidad que resuelve los problemas de otros, puedes vender.' }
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
const WORK = GUIDE.workzone;

function defaultState() {
  return {
    step: 0,
    diag: GUIDE.diagnostic.questions.map(() => null),   // 'si' | 'no' | null
    quote: 0,
    beliefs: WORK.beliefs.map(() => null),                  // 'si' | 'no' | null
    beliefNotes: WORK.beliefs.map(() => ''),                // ¿Qué haré distinto?
    ownBelief: '',
    ownAction: '',
    trust: WORK.trust.statements.map(() => null),           // 'si' | 'no' | null
    challenge: null,                                     // índice de la afirmación elegida como reto
    plan: [],                                            // ids de acciones seleccionadas, en orden de prioridad
    customTasks: [],                                     // acciones propias: { id, text }
    quiz: GUIDE.quiz.questions.map(() => null),          // true | false | null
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
    ['diag', 'beliefs', 'trust', 'quiz'].forEach((k) => {
      merged[k] = defaultState()[k].map((_, i) => (saved[k] || [])[i] ?? null);
    });
    merged.beliefNotes = base.beliefNotes.map((_, i) => String((saved.beliefNotes || [])[i] || ''));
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

const analysisComplete = () => isComplete(state.beliefs) && isComplete(state.trust);

function analysisResult() {
  const t = WORK.trust;
  const active = WORK.beliefs.map((b, i) => i).filter((i) => state.beliefs[i] === 'si');
  const trustYes = state.trust.filter((v) => v === 'si').length;
  const missing = t.statements.map((s, i) => i).filter((i) => state.trust[i] === 'no');
  const tone = trustYes >= t.threshold ? 'ok' : 'warn';
  const challenge = missing.includes(state.challenge) ? state.challenge : null;
  // Acciones recomendadas: las de cada creencia que aparece + las de cada punto de confianza pendiente.
  const rec = [];
  active.forEach((i) => WORK.beliefs[i].actions.forEach((n) => { if (!rec.includes(n)) rec.push(n); }));
  missing.forEach((i) => t.statements[i].actions.forEach((n) => { if (!rec.includes(n)) rec.push(n); }));
  if (!rec.length) WORK.fallbackActions.forEach((n) => rec.push(n));
  return {
    active, beliefsTotal: WORK.beliefs.length,
    trustYes, trustTotal: t.statements.length, missing, tone, challenge,
    recommended: rec, ...t.results[tone]
  };
}

function quizResult() {
  const q = GUIDE.quiz;
  const correct = q.questions.filter((item, i) => state.quiz[i] === item.answer).length;
  const level = q.scoring.find((s) => correct >= s.min);
  return { correct, total: q.questions.length, ...level };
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

// Acciones del Plan válidas (las 22 del libro + las propias que sigan existiendo).
function allowedPlanIds() {
  if (!analysisComplete()) return [];
  const items = planItems();
  return state.plan.filter((id) => items[id]);
}

const planReady = () => allowedPlanIds().length > 0;

function canVisit(i) {
  if (i === 0) return true;
  if (!isComplete(state.diag)) return false;
  if (i >= 3 && !analysisComplete()) return false;   // Plan: requiere el Análisis completo
  if (i >= 4 && !planReady()) return false;          // Reflexión: al menos 1 acción marcada
  return true;
}

function stepDone(i) {
  switch (i) {
    case 0: return isComplete(state.diag);
    case 1: return state.step > 1;
    case 2: return analysisComplete();
    case 3: return planReady();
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
  const hints = {
    0: !isComplete(state.diag) && `Responde las ${GUIDE.diagnostic.questions.length} preguntas para continuar.`,
    2: !analysisComplete() && `Responde las ${WORK.beliefs.length} creencias y las ${WORK.trust.statements.length} afirmaciones del test para continuar.`,
    3: !planReady() && 'Marca al menos una acción para ir a la reflexión.'
  };
  $('#navHint').textContent = hints[s] || '';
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
      <h3 class="block__title">Tres verdades importantes</h3>
      <p class="block__sub">El punto de partida del libro: ya eres vendedor, aunque no lo llames así.</p>
      <div class="types">
        ${c.truths.map((t) => `
          <div class="type">
            <span class="type__n">${esc(t.n)}</span>
            <div><p class="type__name">${esc(t.name)}</p><p class="type__desc">${esc(t.desc)}</p></div>
          </div>`).join('')}
      </div>
    </div>

    <div class="block">
      <h3 class="block__title">Los 5 pasos para vender</h3>
      <p class="block__sub">Toca cada paso para ver en qué consiste.</p>
      <div class="talents">
        ${c.salesSteps.map((s, i) => `
          <details class="talent">
            <summary><span><span class="chip__tag">Paso ${i + 1} ·</span> ${esc(s.name)}</span></summary>
            <p class="talent__body">${esc(s.desc)}</p>
          </details>`).join('')}
      </div>
    </div>

    <div class="block">
      <h3 class="block__title">Las mejores prácticas</h3>
      <p class="block__sub">Así se vende ayudando, sin presionar.</p>
      <div class="chips">${c.practices.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>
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

/* ---------- Sección 3 · Análisis (un solo ejercicio: Ejercicio D) ---------- */
function renderWorkzone() {
  const ex = WORK.example;
  sections[2].innerHTML = `
    ${stepHead(2, WORK.title, WORK.intro)}

    <div class="block">
      <h3 class="block__title">${esc(WORK.beliefsTitle)}</h3>
      <p class="block__sub">${esc(WORK.beliefsIntro)}</p>
      <div class="surface" style="margin-bottom:12px">
        <span class="group-label mono" style="margin-top:0">Ejemplo</span>
        <p class="question__text" style="margin-bottom:6px">«${esc(ex.belief)}»</p>
        <p class="muted" style="font-size:15px"><strong>Mentalidad del libro:</strong> «${esc(ex.mindset)}»</p>
        <p class="muted" style="font-size:15px;margin-top:4px"><strong>Qué haré distinto:</strong> ${esc(ex.action)}</p>
      </div>
      <div class="q-list">
        ${WORK.beliefs.map((_, i) => beliefHtml(i)).join('')}
        <div class="question">
          <span class="question__num mono">${esc(WORK.own.title)}</span>
          <label class="field-label" for="ownBelief">Mentalidad limitante</label>
          <input class="input" id="ownBelief" type="text" maxlength="140" data-field="own-belief" value="${esc(state.ownBelief)}" placeholder="${esc(WORK.own.beliefPlaceholder)}">
          <label class="field-label" for="ownAction" style="margin-top:12px">¿Qué haré distinto a partir de hoy?</label>
          <textarea class="input" id="ownAction" maxlength="300" data-field="own-action" placeholder="${esc(WORK.own.actionPlaceholder)}">${esc(state.ownAction)}</textarea>
        </div>
      </div>
    </div>

    <div class="block">
      <h3 class="block__title">${esc(WORK.trust.title)}</h3>
      <p class="block__sub">${esc(WORK.trust.intro)}</p>
      <div class="q-list">
        ${WORK.trust.statements.map((s, i) => `
          <div class="question" role="group" aria-labelledby="trust-q-${i}">
            <span class="question__num mono">Afirmación ${pad(i + 1)}</span>
            <p class="question__text" id="trust-q-${i}">${esc(s.text)}</p>
            <div class="options options--2">
              ${WORK.trust.options.map((o) => optionBtn({ action: 'trust', index: i, value: o.value, label: o.label, pressed: state.trust[i] === o.value })).join('')}
            </div>
          </div>`).join('')}
      </div>
    </div>

    <div id="analysisResult">${analysisResultHtml()}</div>`;
}

function beliefHtml(i) {
  const b = WORK.beliefs[i];
  const ans = state.beliefs[i];
  let extra = '';
  if (ans === 'si') {
    extra = `
      <div class="surface mindset">
        <span class="group-label mono" style="margin-top:0">Mentalidad del libro</span>
        <p class="mindset__text">«${esc(b.mindset)}»</p>
        <label class="field-label" for="belief-note-${i}">¿Qué haré distinto a partir de hoy?</label>
        <textarea class="input" id="belief-note-${i}" maxlength="300" data-field="belief-note" data-index="${i}" placeholder="${esc(b.placeholder)}">${esc(state.beliefNotes[i])}</textarea>
      </div>`;
  } else if (ans === 'no') {
    extra = `<div class="feedback state-ok"><strong>¡Bien! Esta creencia no te frena</strong>Ya piensas como propone el libro: «${esc(b.mindset)}»</div>`;
  }
  return `
    <div class="question" role="group" aria-labelledby="belief-q-${i}" id="belief-${i}">
      <span class="question__num mono">Creencia ${pad(i + 1)}</span>
      <p class="question__text" id="belief-q-${i}">«${esc(b.text)}»</p>
      <div class="options options--2">
        ${WORK.options.map((o) => optionBtn({ action: 'belief', index: i, value: o.value, label: o.label, pressed: ans === o.value })).join('')}
      </div>
      ${extra}
    </div>`;
}

function analysisResultHtml() {
  const missingCount = (state.beliefs.length - countAnswered(state.beliefs)) + (state.trust.length - countAnswered(state.trust));
  if (!analysisComplete()) {
    return `<div class="pending">Te faltan ${missingCount} respuestas. Al terminar verás cuántas creencias te alejan de vender y cuánta confianza generas.</div>`;
  }
  const r = analysisResult();
  const t = WORK.trust;
  return `
    <div class="block" id="analysisSummary">
      <h3 class="block__title">Tu resultado</h3>
      <div class="summary-grid">
        <div class="stat"><span class="stat__value">${r.active.length} / ${r.beliefsTotal}</span><span class="stat__label">Creencias limitantes por transformar</span></div>
        <div class="stat"><span class="stat__value">${r.trustYes} / ${r.trustTotal}</span><span class="stat__label">Puntos de confianza que ya cumples</span></div>
      </div>
      <div class="result state-${r.active.length ? 'warn' : 'ok'}" style="margin-top:12px">
        <span class="result__score">Creencias</span>
        <h4 class="result__title">${r.active.length ? `Tienes ${r.active.length} ${r.active.length === 1 ? 'creencia' : 'creencias'} por transformar` : 'Ninguna creencia limitante te frena'}</h4>
        <p class="result__text">${r.active.length
          ? `Las que más te alejan de vender: ${esc(r.active.map((i) => `«${WORK.beliefs[i].text}»`).join(', '))}. Tu Plan de acción incluye acciones para cada una.`
          : 'Ya piensas como propone el libro. Tu Plan de acción te ayudará a vender a propósito y con constancia.'}</p>
      </div>
      <div class="result state-${r.tone}" style="margin-top:12px">
        <span class="result__score">Confianza · ${r.trustYes} / ${r.trustTotal}</span>
        <h4 class="result__title">${esc(r.title)}</h4>
        <p class="result__text">${esc(r.text)}</p>
      </div>
      ${r.missing.length ? `
        <h3 class="block__title" style="margin-top:20px">Tu reto de la próxima semana</h3>
        <p class="block__sub">${r.tone === 'ok' ? 'Opcional: elige la afirmación que aún no cumples para trabajarla.' : 'Elige una de las afirmaciones que aún no cumples.'}</p>
        <div class="options options--list">
          ${r.missing.map((i) => optionBtn({ action: 'challenge', index: i, value: i, label: t.statements[i].text, pressed: r.challenge === i })).join('')}
        </div>` : ''}
    </div>`;
}

/* ---------- Sección 4 · Plan de acción ---------- */
function planItems() {
  const items = {};
  const rec = analysisComplete() ? analysisResult().recommended : [];
  ACTIONS.forEach((t, i) => (items[`a-${i + 1}`] = { text: t, phase: rec.includes(i + 1) ? 'Recomendada para ti' : 'Acción del libro' }));
  state.customTasks.forEach((c) => (items[c.id] = { text: c.text, phase: 'Acción propia' }));
  return items;
}

function priorityListHtml(items = planItems()) {
  const ids = allowedPlanIds().filter((id) => items[id]);
  if (!ids.length) return `<div class="pending">Aún no has seleccionado acciones.</div>`;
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
  if (!analysisComplete()) {   // respaldo: el paso 4 exige el Análisis completo
    sections[3].innerHTML = `${stepHead(3, p.title, p.intro)}<div class="pending">Completa el Análisis del paso 3 para ver tu plan.</div>`;
    return;
  }
  const r = analysisResult();
  const items = planItems();
  const rest = ACTIONS.map((_, i) => i + 1).filter((n) => !r.recommended.includes(n));
  const checkbox = (id, label) => `
    <label class="check">
      <input type="checkbox" data-action="plan-toggle" data-id="${id}" ${state.plan.includes(id) ? 'checked' : ''}>
      <span class="check__text">${esc(label)}</span>
    </label>`;
  const challengeText = r.challenge !== null ? WORK.trust.statements[r.challenge].text : '';

  sections[3].innerHTML = `
    ${stepHead(3, p.title, p.intro)}
    <div class="result state-ok">
      <span class="result__score">Según tu análisis</span>
      <h3 class="result__title">${r.active.length} ${r.active.length === 1 ? 'creencia' : 'creencias'} por transformar · Confianza ${r.trustYes} / ${r.trustTotal}</h3>
      <p class="result__text">Las acciones recomendadas salen de tus creencias limitantes y de los puntos de confianza que aún no cumples.${challengeText ? ` Tu reto de la semana: ${esc(challengeText)}` : ''}</p>
    </div>

    <div class="block">
      <h3 class="block__title">Tus acciones inmediatas</h3>
      <p class="block__sub">Las acciones que marques aparecerán aquí. Usa las flechas para ordenarlas de mayor a menor prioridad.</p>
      <div id="priorityList">${priorityListHtml(items)}</div>
    </div>

    <div class="card phase-plan is-recommended">
      <div class="phase-plan__head">
        <h3 class="phase-plan__name">Recomendadas para ti</h3>
        <span class="badge">${r.recommended.length} acciones</span>
      </div>
      <p class="phase-plan__talents">Según las creencias y los puntos de confianza que marcaste en el Análisis.</p>
      ${r.recommended.map((n) => checkbox(`a-${n}`, ACTIONS[n - 1])).join('')}
    </div>

    <div class="card phase-plan">
      <h3 class="phase-plan__name">Más acciones del libro</h3>
      <p class="phase-plan__talents">Las ${rest.length} acciones restantes del Plan de acción de la guía.</p>
      <details class="talent">
        <summary><span>Ver las ${rest.length} acciones</span></summary>
        <div style="padding:0 12px 12px">${rest.map((n) => checkbox(`a-${n}`, ACTIONS[n - 1])).join('')}</div>
      </details>
    </div>

    <div class="card phase-plan">
      <h3 class="phase-plan__name">Ejemplo de plan en 4 semanas</h3>
      <p class="phase-plan__talents">Implementa tus acciones semana a semana. Puedes seguir este ejemplo de la guía.</p>
      ${p.weeks.map((w) => `
        <div class="week">
          <span class="group-label mono" style="margin:0">${esc(w.name)}</span>
          <ul>${w.actions.map((n) => `<li>${esc(ACTIONS[n - 1])}</li>`).join('')}</ul>
        </div>`).join('')}
    </div>

    <div class="card phase-plan">
      <h3 class="phase-plan__name">Agrega tus propias acciones</h3>
      <p class="phase-plan__talents">¿Hay algo concreto que quieras pedir, a alguien a quien dar seguimiento o una oportunidad que quieras buscar? Agrégalo a tu plan.</p>
      ${state.customTasks.map((c) => checkbox(c.id, c.text)).join('')}
      <form data-action="custom-add" class="custom-add">
        <input class="input" id="customText" type="text" name="custom" maxlength="120" placeholder="Ej.: Escribirle a Andrés el martes por WhatsApp" aria-label="Nueva acción propia">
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

    case 'belief': {
      const wasDone = analysisComplete();
      state.beliefs[index] = value;
      save();
      // Re-render parcial para no perder la posición de scroll
      $(`#belief-${index}`).outerHTML = beliefHtml(index);
      $('#analysisResult').innerHTML = analysisResultHtml();
      renderChrome();
      if (!wasDone && analysisComplete()) $('#analysisSummary').scrollIntoView({ behavior: 'smooth', block: 'start' });
      break;
    }
    case 'trust': {
      const wasDone = analysisComplete();
      state.trust[index] = value;
      save();
      el.parentElement.querySelectorAll('.option').forEach((b) => b.setAttribute('aria-pressed', b === el));
      $('#analysisResult').innerHTML = analysisResultHtml();
      renderChrome();
      if (!wasDone && analysisComplete()) $('#analysisSummary').scrollIntoView({ behavior: 'smooth', block: 'start' });
      break;
    }
    case 'challenge':
      state.challenge = index;
      save();
      el.parentElement.querySelectorAll('.option').forEach((b) => b.setAttribute('aria-pressed', b === el));
      break;

    case 'plan-move': {
      const ids = allowedPlanIds();
      const i = ids.indexOf(el.dataset.id);
      const j = i + Number(value);
      if (i < 0 || j < 0 || j >= ids.length) return;
      [ids[i], ids[j]] = [ids[j], ids[i]];
      state.plan = ids;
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
    // La misma acción puede aparecer en dos listas: sincroniza las casillas
    document.querySelectorAll(`input[data-action="plan-toggle"][data-id="${id}"]`).forEach((c) => { c.checked = el.checked; });
    save(); $('#priorityList').innerHTML = priorityListHtml(); renderChrome();
    return;
  }
  const { field } = el.dataset;
  if (field === 'consent') {
    state.consent = el.checked;
    save(); updateLeadButton();
  }
});

document.addEventListener('input', (e) => {
  const el = e.target;
  const { field } = el.dataset;
  if (field === 'email') {
    state.email = el.value.trim();
    save();
    $('#emailError').textContent = '';
    updateLeadButton();
  } else if (field === 'belief-note') {
    state.beliefNotes[Number(el.dataset.index)] = el.value;
    save();
  } else if (field === 'own-belief') {
    state.ownBelief = el.value;
    save();
  } else if (field === 'own-action') {
    state.ownAction = el.value;
    save();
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
    if (!text) { form.custom.focus(); return; }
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
    fbq('track', 'Lead', { content_name: GUIDE.leadName });
  }
  if (typeof gtag === 'function') {
    gtag('event', 'generate_lead', { event_category: 'conversion', event_label: `${GUIDE.slug}_pdf` });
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
    font('bold', 13, pal[2]);
    const hl = lines(title, 13, CW - pad * 2);
    const tl = lines(text, 10.5, CW - pad * 2);
    const h = pad + 10 + 6 + hl.length * 15 + 6 + tl.length * 10.5 * 1.45 + pad;
    ensure(h);
    doc.setFillColor(...pal[0]); doc.setDrawColor(...pal[1]);
    doc.roundedRect(M, y, CW, h, 6, 6, 'FD');
    let yy = y + pad + 9;
    font('bold', 8.5, pal[2]); doc.text(pdfText(score).toUpperCase(), M + pad, yy);
    yy += 18;
    font('bold', 13, pal[2]); doc.text(hl, M + pad, yy, { lineHeightFactor: 15 / 13 });
    yy += (hl.length - 1) * 15 + 10;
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
  if (analysisComplete()) {
    const a = analysisResult();
    const text = a.challenge !== null
      ? `Tu reto de la próxima semana: ${WORK.trust.statements[a.challenge].text}`
      : (a.tone === 'ok' ? a.text : 'Elige una de las afirmaciones del test de confianza que aún no cumples y conviértela en tu reto de la próxima semana.');
    box(a.active.length || a.tone === 'warn' ? 'warn' : 'ok',
      `${a.active.length} ${a.active.length === 1 ? 'creencia' : 'creencias'} por transformar · Confianza ${a.trustYes} / ${a.trustTotal}`,
      'Según tu análisis', text);
  }
  const items = planItems();
  const chosen = allowedPlanIds().filter((id) => items[id]);
  if (chosen.length) {
    write('Tus acciones inmediatas, en orden de prioridad:', { size: 10.5, color: C.text2, gap: 8 });
    chosen.forEach((id, i) => answerRow(i + 1, items[id].text, items[id].phase));
  } else {
    write('No seleccionaste acciones en el Plan de acción.', { size: 10.5, color: C.text2, gap: 8 });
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
while (state.step > 0 && !canVisit(state.step)) state.step -= 1;
render();
