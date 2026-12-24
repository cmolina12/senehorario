// Senéhorario's changelog, written for students. It feeds both the /novedades
// page (grouped by month) and the three newest items on the landing page.
//
// Add new entries at the TOP. Keep them short, about what changed for the
// student (not how it was built), and skip purely internal work.

export type ChangelogTag = "Hito" | "Nuevo" | "Mejora" | "Corrección";

export interface ChangelogEntry {
  /** "YYYY-MM" */
  date: string;
  tag: ChangelogTag;
  text: string;
}

export const CHANGELOG: ChangelogEntry[] = [
  // ---- diciembre 2026 ----
  {
    date: "2026-12",
    tag: "Mejora",
    text: "Cuando una clase 8A y una 8B van a la misma hora, el calendario muestra el código y el ciclo de cada una.",
  },
  {
    date: "2026-12",
    tag: "Mejora",
    text: "Las clases largas muestran el nombre completo del curso siempre que cabe, y todas las horas van en formato de 12 horas (a. m. y p. m.).",
  },
  {
    date: "2026-12",
    tag: "Nuevo",
    text: "Encuentra tu horario más rápido: arriba del calendario ves en miniatura la semana recomendada, la de menos días, la de menos huecos, la que termina más temprano y la que empieza más tarde. Toca una para verla.",
  },
  {
    date: "2026-12",
    tag: "Corrección",
    text: "Cuando una opción combina dos secciones de un curso en los ciclos 8A y 8B, ves ambos horarios y un aviso para verificar la inscripción en Banner.",
  },
  {
    date: "2026-12",
    tag: "Mejora",
    text: "Con cursos de muchas secciones hay cientos de miles de combinaciones. Antes veías las primeras 2.000, que casi siempre repetían las mismas secciones. Ahora ves las 2.000 mejores según el orden que elijas, y la página no se congela mientras las buscamos.",
  },
  {
    date: "2026-12",
    tag: "Mejora",
    text: "El panel de NRCs ahora sirve para planear en Banner y para inscribir: cada curso tiene su código para pegar en la búsqueda del plan y su NRC para el día de la inscripción, cada uno con su botón de copiar. Trae los pasos en Banner y te avisa qué complementarias van juntas.",
  },
  {
    date: "2026-12",
    tag: "Nuevo",
    text: "Los detalles de cada clase muestran sus prerrequisitos tal como los lista la oferta, con el nombre de cada curso, y si la sección es solo para un nivel o programa.",
  },
  {
    date: "2026-12",
    tag: "Nuevo",
    text: "Cuando una clase reserva cupos por programa, facultad o nivel, sus detalles muestran cuántos quedan en cada grupo y cuántos para otros programas. Elige tu nivel, facultad y programa en Preferencias y el resumen de la opción te avisará si se están acabando los cupos que de verdad puedes usar. En Encajan, los departamentos ahora aparecen con su nombre y los puedes buscar por él.",
  },
  {
    date: "2026-12",
    tag: "Nuevo",
    text: "La pestaña CBUs ahora se llama Encajan y busca más allá de los CBUs: cursos Tipo E, Epsilon, en inglés o de cualquier departamento que caben en los huecos de tu opción. Además, en Buscar y en Encajan puedes filtrar por créditos, mañana o tarde, un día sin clase y sede.",
  },
  {
    date: "2026-12",
    tag: "Corrección",
    text: "En el celular, los botones de arriba del planificador ya no se montan uno encima de otro. Y en el calendario, cuando una clase 8A y una 8B van a la misma hora, la hora ya no se corta.",
  },
  {
    date: "2026-12",
    tag: "Nuevo",
    text: "Arriba del calendario ves un resumen de cada opción: cuántos días vas, cuántos huecos tienes, a qué hora empiezas y terminas, si es la de menos días o menos huecos de todas, y avisos de clases a las 6:30, días sin almuerzo o cupos por acabarse. El orden Recomendado ahora sí equilibra días en la universidad, huecos, clases a las 6:30, tiempo para almorzar y cupos, y los 10 minutos entre clases seguidas ya no cuentan como hueco.",
  },
  {
    date: "2026-12",
    tag: "Corrección",
    text: "Los enlaces a los profesores en Los Estudiantes aciertan más seguido, y si el perfil no es, la lupa junto al nombre lo busca. Los nombres con «de» o «del», o con tres nombres, ya se muestran en el orden correcto.",
  },
  {
    date: "2026-12",
    tag: "Nuevo",
    text: "Nueva página de Privacidad y términos: qué se queda en tu navegador, qué mide Google Analytics y qué no hace Senéhorario. Está en el pie de página.",
  },
  {
    date: "2026-12",
    tag: "Corrección",
    text: "Si la oferta de la Universidad falla y no devuelve alguno de tus cursos, ya no se borra de tu plan. Lo dejamos y te avisamos para que decidas.",
  },
  {
    date: "2026-12",
    tag: "Nuevo",
    text: "Las notas de la oferta oficial aparecen en cada sección: cupos reservados por programa, cursos que debes inscribir al mismo tiempo, cambios de código. Las secciones cerradas, que se inscriben por sisinfo, tienen su propia etiqueta.",
  },
  {
    date: "2026-12",
    tag: "Nuevo",
    text: "Te avisamos cuando un curso tiene complementaria, laboratorio o trabajo asistido, y puedes agregarlo desde Mis cursos. Cada sección se combina solo con sus complementarias (la A con la A1, A2…).",
  },
  {
    date: "2026-12",
    tag: "Mejora",
    text: "Los órdenes como “Menos huecos” y “Menos días” miden tu semana real: una clase de ciclo 8A y otra de 8B ya no cuentan como hueco, y las rotaciones de pocas semanas no cuentan como días fijos.",
  },
  {
    date: "2026-12",
    tag: "Corrección",
    text: "Un enlace compartido abre la misma opción que vio quien lo envió, aunque tengas otro orden o filtros. Las secciones con pocos cupos ya no se ven como llenas, y puedes marcar el domingo como día libre.",
  },
  // ---- noviembre 2026 ----
  {
    date: "2026-11",
    tag: "Corrección",
    text: "Las búsquedas de varias palabras, como “proyecto de grado” o “biología celular”, vuelven a encontrar cursos.",
  },
  {
    date: "2026-11",
    tag: "Mejora",
    text: "Te mostramos a qué hora se consultaron los cupos, y tu plan se vuelve a verificar con la oferta oficial cuando regresas a la pestaña.",
  },
  {
    date: "2026-11",
    tag: "Nuevo",
    text: "Comparte tu horario como imagen: en formato historia para WhatsApp o Instagram, u horizontal para un chat. Cópiala, descárgala o compártela desde el celular.",
  },
  {
    date: "2026-11",
    tag: "Mejora",
    text: "Los horarios se generan mucho más rápido con varios cursos: la página ya no se congela unos segundos al agregar uno.",
  },
  {
    date: "2026-11",
    tag: "Nuevo",
    text: "La barra superior muestra qué plan de Mis planes tienes abierto y si tiene cambios sin guardar, para guardarlos con un clic.",
  },
  {
    date: "2026-11",
    tag: "Mejora",
    text: "El modo claro u oscuro sigue al de tu sistema, también cuando cambia de noche. Si eliges el mismo que tu sistema, vuelve a seguirlo automáticamente.",
  },
  {
    date: "2026-11",
    tag: "Mejora",
    text: "El periodo se elige desde la barra superior, y un punto en Novedades te avisa cuando hay cambios nuevos.",
  },
  {
    date: "2026-11",
    tag: "Mejora",
    text: "Si no hay horarios compatibles, te decimos qué cursos chocan. Además, los resultados de búsqueda muestran primero los cursos cuyo código coincide.",
  },
  {
    date: "2026-11",
    tag: "Corrección",
    text: "Más clases de una sola fecha y rotaciones cortas se muestran con su fecha en vez de como clases semanales, y cada periodo usa su propio nombre de curso.",
  },
  {
    date: "2026-11",
    tag: "Nuevo",
    text: "Filtros en la búsqueda: con cupos, que quepan en tu horario, pregrado o posgrado, modalidad, ciclo (8A/8B) y cursos en inglés.",
  },
  {
    date: "2026-11",
    tag: "Corrección",
    text: "Las sesiones de un solo día (parciales, talleres de sábado) ya no aparecen como clases semanales ni bloquean ese horario todo el semestre. Ahora se listan con su fecha debajo del calendario.",
  },
  {
    date: "2026-11",
    tag: "Corrección",
    text: "Las clases de domingo ya aparecen en el calendario y cuentan para los choques, y los nombres de cursos con caracteres extraños se ven bien.",
  },
  {
    date: "2026-11",
    tag: "Mejora",
    text: "Las clases virtuales se marcan como «Virtual» en el calendario, y los cursos sin horario fijo (prácticas, créditos de investigación) aparecen debajo de la semana.",
  },
  {
    date: "2026-11",
    tag: "Nuevo",
    text: "Ordena las opciones por más cupos libres, para empezar por los horarios con menos riesgo de llenarse.",
  },
  {
    date: "2026-11",
    tag: "Corrección",
    text: "Los paneles de Preferencias, NRCs y Compartir ya no se cortan en ventanas angostas.",
  },
  {
    date: "2026-11",
    tag: "Nuevo",
    text: "Fija una sección: elige exactamente la que quieres de un curso y el resto de tu horario sigue variando.",
  },
  {
    date: "2026-11",
    tag: "Nuevo",
    text: "Grupos «elige uno»: agrupa electivas o CBUs y cada horario incluye solo uno.",
  },
  {
    date: "2026-11",
    tag: "Nuevo",
    text: "Comparte tu plan con un enlace o agrégalo a tu calendario de Google, Apple u Outlook.",
  },
  {
    date: "2026-11",
    tag: "Corrección",
    text: "La búsqueda muestra todas las secciones de cada curso (antes solo las primeras 25), incluidos los cursos complementarios.",
  },
  {
    date: "2026-11",
    tag: "Nuevo",
    text: "Preferencias: ordena las opciones (menos huecos, menos días, entrar tarde o salir temprano), deja días libres y bloquea horas para almorzar o trabajar.",
  },
  {
    date: "2026-11",
    tag: "Nuevo",
    text: "Copia los NRCs de tu opción para inscribirlos en Banner.",
  },
  {
    date: "2026-11",
    tag: "Mejora",
    text: "Tus planes guardados se revisan contra la oferta al abrirlos: te avisamos si una sección se llenó, cambió de horario o ya no existe.",
  },
  {
    date: "2026-11",
    tag: "Nuevo",
    text: "Selector de periodo: cuando la oferta publica dos semestres a la vez, eliges uno y los horarios no los mezclan.",
  },
  {
    date: "2026-11",
    tag: "Mejora",
    text: "Planificador rediseñado: calendario grande junto a la búsqueda, vista por días en el celular, detalles de cada clase en un panel lateral y textos más legibles.",
  },
  {
    date: "2026-11",
    tag: "Mejora",
    text: "En lugar de bloquear el horario por laboratorios, un recordatorio te avisa que revises si tus cursos tienen laboratorio o complementario.",
  },
  {
    date: "2026-11",
    tag: "Corrección",
    text: "Secciones con el mismo NRC en distintos periodos ya no se confunden, y se detectan choques con secciones de todos los ciclos.",
  },
  {
    date: "2026-11",
    tag: "Hito",
    text: "Senéhorario se muda a senehorario.cmolina.xyz: carga más rápido, sin esperar a un servidor, y tus planes se trasladaron automáticamente.",
  },

  // ---- julio 2026 ----
  {
    date: "2026-07",
    tag: "Mejora",
    text: "Los CBUs se filtran por área (Culturas y Humanidades o Ciencia y Tecnología).",
  },

  // ---- junio 2026 ----
  {
    date: "2026-06",
    tag: "Nuevo",
    text: "CBUs que encajan: ve qué CBUs caben en los huecos de tu horario y fíltralos por tipo (E, Épsilon, inglés, virtual…).",
  },
  {
    date: "2026-06",
    tag: "Nuevo",
    text: "Mis planes: guarda varios horarios, descárgalos e impórtalos cuando quieras.",
  },
  {
    date: "2026-06",
    tag: "Nuevo",
    text: "Busca por profesor y abre su perfil en Los Estudiantes desde cada sección.",
  },
  {
    date: "2026-06",
    tag: "Mejora",
    text: "Las secciones de ocho semanas (8A y 8B) se combinan en una sola vista semanal.",
  },

  // ---- enero 2026 ----
  {
    date: "2026-01",
    tag: "Nuevo",
    text: "Agrega todas las secciones de un curso, o solo las que tienen cupos, con un clic.",
  },
  {
    date: "2026-01",
    tag: "Nuevo",
    text: "Barra de cupos disponibles por sección, con colores según qué tan llena está.",
  },
  {
    date: "2026-01",
    tag: "Mejora",
    text: "Total de cursos y créditos de tu selección, y un color por curso que coincide con el calendario.",
  },

  // ---- diciembre 2025 ----
  {
    date: "2025-12",
    tag: "Nuevo",
    text: "Modo oscuro.",
  },
  {
    date: "2025-12",
    tag: "Nuevo",
    text: "Tu selección se guarda en el navegador, así que puedes volver más tarde.",
  },
  {
    date: "2025-12",
    tag: "Nuevo",
    text: "Créditos de cada curso y cupos disponibles de cada sección.",
  },
  {
    date: "2025-12",
    tag: "Mejora",
    text: "Nuevo diseño de la página principal y del planificador, todo en español y con preguntas frecuentes.",
  },
  {
    date: "2025-12",
    tag: "Mejora",
    text: "Colores de cursos como los de Banner, días abreviados en pantallas pequeñas y opción para quitar secciones una por una.",
  },

  // ---- agosto 2025 ----
  {
    date: "2025-08",
    tag: "Corrección",
    text: "El calendario vuelve a mostrar las clases correctamente.",
  },

  // ---- julio 2025 ----
  {
    date: "2025-07",
    tag: "Hito",
    text: "Lanzamiento de Senéhorario: busca tus cursos, elige secciones y recorre todos los horarios sin choques en un calendario semanal.",
  },
  {
    date: "2025-07",
    tag: "Nuevo",
    text: "Haz clic en una clase del calendario para ver su sección, NRC, profesor y salón.",
  },

  // ---- junio 2025 ----
  {
    date: "2025-06",
    tag: "Hito",
    text: "Empieza el desarrollo: el motor que encuentra todas las combinaciones de secciones sin choques.",
  },
];

const MONTHS_SHORT = ["ene.", "feb.", "mar.", "abr.", "may.", "jun.", "jul.", "ago.", "sep.", "oct.", "nov.", "dic."];
const MONTHS_LONG = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

/** "2026-11" -> "nov. 2026" */
export function formatMonth(date: string): string {
  const [year, month] = date.split("-").map(Number);
  return `${MONTHS_SHORT[month - 1] ?? ""} ${year}`.trim();
}

/** "2026-11" -> "Noviembre 2026" */
export function formatMonthLong(date: string): string {
  const [year, month] = date.split("-").map(Number);
  return `${MONTHS_LONG[month - 1] ?? ""} ${year}`.trim();
}

/** Entries grouped by month, newest month first, keeping file order within a month. */
export function changelogByMonth(entries: ChangelogEntry[] = CHANGELOG): { month: string; entries: ChangelogEntry[] }[] {
  const months = new Map<string, ChangelogEntry[]>();
  for (const entry of entries) {
    const list = months.get(entry.date) ?? [];
    list.push(entry);
    months.set(entry.date, list);
  }
  return [...months.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, list]) => ({ month, entries: list }));
}
