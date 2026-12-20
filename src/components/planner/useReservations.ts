"use client";

import { useEffect, useState } from "react";
import { useCatalogRevision } from "./useCatalogRevision";
import * as api from "@/lib/api";
import type { ProgramQuota } from "@/lib/reservations";
import { sectionKey, type Section } from "@/lib/types";

export type QuotasByKey = Record<string, ProgramQuota[] | "error">;

/**
 * Seats per program for each section, by section key. Missing while loading;
 * "error" when the catalog didn't answer. Requests are shared and cached in api.
 */
export function useReservations(sections: Pick<Section, "term" | "nrc">[], verifiedAt?: Date | null): QuotasByKey {
  const revision = useCatalogRevision();
  const [quotas, setQuotas] = useState<QuotasByKey>({});
  const keys = sections.map(sectionKey).join(",");

  useEffect(() => {
    let cancelled = false;
    for (const s of sections) {
      api
        .getReservations(s.term, s.nrc)
        .then((q) => !cancelled && setQuotas((all) => ({ ...all, [sectionKey(s)]: q })))
        .catch(() => !cancelled && setQuotas((all) => ({ ...all, [sectionKey(s)]: "error" })));
    }
    return () => {
      cancelled = true;
    };
    // `keys` stands for the sections; the array itself is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys, revision, verifiedAt]);

  return quotas;
}
