import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CONTACT_EMAIL } from "@/content/contact";

export const metadata: Metadata = {
  title: "Privacidad y términos",
  description: "Qué datos usa Senéhorario, qué se queda en tu navegador y las condiciones para usarlo.",
  alternates: { canonical: "/privacidad" },
};

const REPO_URL = "https://github.com/cmolina12/senehorario";
const UPDATED = "25 de diciembre de 2026";

const linkClass = "font-semibold underline underline-offset-2 hover:text-fg";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-12 scroll-mt-24">
      <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
      <div className="mt-4 space-y-4 leading-relaxed text-fg-secondary">{children}</div>
    </section>
  );
}

function Item({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3 shadow-card">
      <h3 className="font-semibold text-fg">{title}</h3>
      <div className="mt-1 text-sm leading-relaxed">{children}</div>
    </div>
  );
}

export default function PrivacidadPage() {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="group flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/peluche-mark.png"
              alt=""
              className="size-9 transition-transform group-hover:-rotate-6 motion-reduce:transition-none"
            />
            <span className="text-lg font-extrabold tracking-tight">Senéhorario</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/planning"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-light dark:bg-accent dark:text-on-accent dark:hover:bg-accent-hover"
            >
              Comienza
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
        <p className="text-sm font-semibold text-accent-hover">Privacidad y términos</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Qué hacemos con tus datos</h1>
        <p className="mt-3 text-fg-secondary">
          Senéhorario no tiene cuentas ni base de datos. Esta página explica qué datos usa y las condiciones para usarlo.
        </p>
        <p className="mt-2 text-sm text-fg-muted">Última actualización: {UPDATED}</p>

        <nav className="mt-6 flex flex-wrap gap-2 text-sm" aria-label="En esta página">
          <a href="#privacidad" className="rounded-full bg-surface-alt px-3 py-1 font-semibold ring-1 ring-border-strong">
            Privacidad
          </a>
          <a href="#terminos" className="rounded-full bg-surface-alt px-3 py-1 font-semibold ring-1 ring-border-strong">
            Términos de uso
          </a>
        </nav>

        <Section id="privacidad" title="Privacidad">
          <div className="space-y-3">
            <Item title="Tus planes se quedan en tu navegador">
              Los cursos que agregas, tus preferencias, el nivel, la facultad y los programas que eliges como tuyos y tus planes
              guardados se guardan en el almacenamiento local de tu navegador (localStorage). No hay cuentas y no
              los guardamos en ningún servidor. Si borras los datos del sitio, se borran también.
            </Item>
            <Item title="Lo que no recogemos">
              No te pedimos nombre, correo, código de estudiante ni tu usuario y contraseña Uniandes.
            </Item>
            <Item title="Búsquedas">
              Cuando buscas un curso, la búsqueda pasa por el servidor de Senéhorario hacia la oferta de cursos
              de la Universidad. No la guardamos, pero el proveedor que aloja el sitio (Vercel) puede llevar
              registros técnicos de las solicitudes por un tiempo limitado. Si tocas la lupa junto al nombre de
              un profesor, se abre una búsqueda de Google con ese nombre para encontrar su perfil en Los Estudiantes.
            </Item>
            <Item title="Google Analytics">
              Usamos Google Analytics para contar visitas y saber qué partes del sitio se usan. Google guarda
              cookies en tu navegador y procesa datos como tu dirección IP, tu ubicación aproximada, tu
              dispositivo y las páginas que visitas. Le enviamos la dirección de la página, sin los parámetros del
              enlace, y avisos de que usaste algunas funciones: agregar un curso (y cuántos llevas), encontrar o no
              un horario (y por qué no), copiar NRCs, descargar o copiar tu horario y compartir o abrir un plan. Esos
              avisos no dicen qué cursos, NRCs ni planes son. Si abres un enlace a otro sitio, como el perfil de un
              profesor, Google también recibe la dirección de ese enlace. Puedes bloquearlo con el{" "}
              <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener" className={linkClass}>
                complemento de inhabilitación de Google
              </a>{" "}
              o con un bloqueador de rastreadores. Senéhorario funciona igual.
            </Item>
            <Item title="Enlaces para compartir">
              Un enlace de Compartir lleva tu plan dentro de la dirección (cursos y NRCs). Cualquiera que tenga el
              enlace puede verlo, así que compártelo solo con quien quieras.
            </Item>
            <Item title="Tus derechos">
              En Colombia, la Ley 1581 de 2012 te da derecho a conocer, actualizar y pedir que se borren tus
              datos personales. Como no guardamos datos tuyos, normalmente no hay nada que borrar, pero si tienes
              una pregunta o una solicitud escríbenos a{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>
                {CONTACT_EMAIL}
              </a>
              .
            </Item>
          </div>
          <p className="text-sm">
            Si algún día cambiamos lo que recogemos, actualizaremos esta página y la fecha de arriba.
          </p>
        </Section>

        <Section id="terminos" title="Términos de uso">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Senéhorario es un proyecto estudiantil gratuito. No es una herramienta oficial de la Universidad de
              los Andes ni está afiliado a ella.
            </li>
            <li>
              Aquí solo planeas. Senéhorario no te inscribe, no reserva cupos y no toca tu inscripción. Eso lo
              haces tú en Banner.
            </li>
            <li>
              Los cursos, horarios y cupos vienen de la oferta pública de la Universidad y pueden cambiar o estar
              desactualizados. Revisa los NRCs y los cupos en Banner antes de inscribirte.
            </li>
            <li>
              El sitio se ofrece tal cual, sin garantías. No respondemos por cupos perdidos, errores en los datos
              ni por las decisiones que tomes con tu horario.
            </li>
            <li>
              El código es abierto bajo la{" "}
              <a href={`${REPO_URL}/blob/main/LICENSE`} target="_blank" rel="noopener" className={linkClass}>
                licencia MIT
              </a>
              .
            </li>
          </ul>
        </Section>
      </main>
    </div>
  );
}
