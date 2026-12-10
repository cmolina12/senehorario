import { useLayoutEffect, useRef } from "react";
import { useDismissable } from "@/components/ui";
import { cn } from "@/lib/format";
import { hasActiveFilters, NO_FILTERS, type SearchFilters } from "@/lib/search-filters";

// Fixed height and leading so buttons and menu chips line up and center.
const chipClass = (active: boolean) =>
  cn(
    "inline-flex h-7 items-center gap-1 rounded-full border px-3 text-xs leading-none font-semibold whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-50",
    active
      ? "border-accent bg-accent text-on-accent"
      : "border-border bg-surface text-fg-secondary enabled:hover:border-border-strong enabled:hover:text-fg",
  );

export function FilterChip({
  active,
  onClick,
  disabled,
  title,
  expanded,
  children,
}: {
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  title?: string;
  /** Set when the chip opens a panel. */
  expanded?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} aria-expanded={expanded} disabled={disabled} title={title} className={chipClass(active)}>
      {children}
    </button>
  );
}

/**
 * Chip that opens a short list of choices. Shows `label` while nothing is
 * picked and the chosen option's label otherwise; `anyLabel` resets it.
 */
export function FilterMenu<T extends string>({
  label,
  anyLabel,
  value,
  options,
  onChange,
}: {
  label: string;
  anyLabel: string;
  value: T | "";
  options: { value: T; label: string }[];
  onChange: (value: T | "") => void;
}) {
  const { open, setOpen, ref, rendered, closing } = useDismissable();
  const menu = useRef<HTMLDivElement>(null);
  const current = options.find((o) => o.value === value);

  // A chip near the right edge of the sidebar would get its menu clipped by
  // the scrolling panel; open it leftward instead. Set on the element before
  // paint, so it never flashes in the wrong place.
  useLayoutEffect(() => {
    const el = menu.current;
    if (!rendered || !el || !ref.current) return;
    let edge = window.innerWidth;
    for (let parent = ref.current.parentElement; parent; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      if (style.overflowX !== "visible" || style.overflowY !== "visible") {
        edge = parent.getBoundingClientRect().right;
        break;
      }
    }
    // offsetWidth ignores the pop-in animation's scale.
    const flip = ref.current.getBoundingClientRect().left + el.offsetWidth > edge - 8;
    el.style.left = flip ? "auto" : "";
    el.style.right = flip ? "0" : "";
    el.style.transformOrigin = flip ? "top right" : "";
  }, [rendered, ref]);

  const choices: { value: T | ""; label: string }[] = [{ value: "", label: anyLabel }, ...options];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={current ? `${label}: ${current.label}` : label}
        onClick={() => setOpen((o) => !o)}
        className={chipClass(!!current)}
      >
        {current?.label ?? label}
        <i className={cn("bi bi-chevron-down text-2xs transition-transform", open && "rotate-180")} aria-hidden="true"></i>
      </button>
      {rendered && (
        <div
          ref={menu}
          role="listbox"
          aria-label={label}
          className={cn(
            "absolute top-full z-20 mt-1 min-w-40 rounded-xl border border-border bg-surface py-1 shadow-lg shadow-black/10",
            "left-0 origin-top-left",
            closing ? "pointer-events-none animate-pop-out" : "animate-pop-in",
          )}
        >
          {choices.map((o) => (
            <button
              key={o.value || "any"}
              type="button"
              role="option"
              aria-selected={o.value === value}
              onClick={() => {
                setOpen(false);
                onChange(o.value);
              }}
              className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm whitespace-nowrap text-fg transition hover:bg-surface-hover"
            >
              {o.label}
              {o.value === value && <i className="bi bi-check-lg text-fg-secondary" aria-hidden="true"></i>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The section filters shared by Buscar and Encajan. `fits` controls the
 * "Cabe en mi horario" chip: hidden when the tab always checks fit.
 */
export function SectionFilterBar({
  filters,
  onChange,
  fits,
  english = true,
}: {
  filters: SearchFilters;
  onChange: (patch: Partial<SearchFilters>) => void;
  fits?: { enabled: boolean };
  /** False hides "En inglés", e.g. when the list is already English-only. */
  english?: boolean;
}) {
  return (
    <div className="space-y-1.5" role="group" aria-label="Filtros">
      <div className="flex flex-wrap gap-1.5">
        <FilterChip active={filters.withSeats} onClick={() => onChange({ withSeats: !filters.withSeats })}>
          Con cupos
        </FilterChip>
        {fits && (
          <FilterChip
            active={filters.fitsSchedule && fits.enabled}
            disabled={!fits.enabled}
            title={fits.enabled ? undefined : "Agrega cursos para generar un horario primero"}
            onClick={() => onChange({ fitsSchedule: !filters.fitsSchedule })}
          >
            Cabe en mi horario
          </FilterChip>
        )}
        {english && (
          <FilterChip active={filters.english} onClick={() => onChange({ english: !filters.english })}>
            En inglés
          </FilterChip>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <FilterMenu
          label="Créditos"
          anyLabel="Cualquier número de créditos"
          value={filters.credits}
          options={[
            { value: "1", label: "1 crédito" },
            { value: "2", label: "2 créditos" },
            { value: "3", label: "3 créditos" },
            { value: "4", label: "4 o más créditos" },
          ]}
          onChange={(credits) => onChange({ credits })}
        />
        <FilterMenu
          label="Hora"
          anyLabel="Cualquier hora"
          value={filters.timeOfDay}
          options={[
            { value: "manana", label: "En la mañana" },
            { value: "tarde", label: "En la tarde" },
            { value: "noche", label: "Desde las 5 p. m." },
          ]}
          onChange={(timeOfDay) => onChange({ timeOfDay })}
        />
        <FilterMenu
          label="Día libre"
          anyLabel="Cualquier día"
          value={filters.freeDay}
          options={[
            { value: "MONDAY", label: "Sin clase el lunes" },
            { value: "TUESDAY", label: "Sin clase el martes" },
            { value: "WEDNESDAY", label: "Sin clase el miércoles" },
            { value: "THURSDAY", label: "Sin clase el jueves" },
            { value: "FRIDAY", label: "Sin clase el viernes" },
            { value: "SATURDAY", label: "Sin clase el sábado" },
          ]}
          onChange={(freeDay) => onChange({ freeDay })}
        />
        <FilterMenu
          label="Modalidad"
          anyLabel="Cualquier modalidad"
          value={filters.delivery}
          options={[
            { value: "presencial", label: "Presencial" },
            { value: "virtual", label: "Virtual" },
            { value: "hibrida", label: "Híbrida" },
          ]}
          onChange={(delivery) => onChange({ delivery })}
        />
        <FilterMenu
          label="Ciclo"
          anyLabel="Cualquier ciclo"
          value={filters.cycle}
          options={[
            { value: "16", label: "16 semanas" },
            { value: "8A", label: "Ciclo 8A" },
            { value: "8B", label: "Ciclo 8B" },
          ]}
          onChange={(cycle) => onChange({ cycle })}
        />
        <FilterMenu
          label="Nivel"
          anyLabel="Cualquier nivel"
          value={filters.level}
          options={[
            { value: "PRE", label: "Pregrado" },
            { value: "POS", label: "Posgrado" },
          ]}
          onChange={(level) => onChange({ level })}
        />
        <FilterMenu
          label="Sede"
          anyLabel="Cualquier sede"
          value={filters.campus}
          options={[
            { value: "bogota", label: "Bogotá" },
            { value: "caribe", label: "Sede Caribe" },
            { value: "medicina", label: "Centros de práctica de Medicina" },
            { value: "externo", label: "Fuera de la Universidad" },
          ]}
          onChange={(campus) => onChange({ campus })}
        />
        {hasActiveFilters(filters) && (
          <button
            type="button"
            onClick={() => onChange(NO_FILTERS)}
            className="ml-auto px-1 text-xs font-semibold text-fg-muted underline-offset-2 hover:text-fg hover:underline"
          >
            Quitar filtros
          </button>
        )}
      </div>
    </div>
  );
}
