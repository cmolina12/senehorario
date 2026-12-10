"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toggleMyProgram, type MyProgram } from "@/lib/reservations";
import { loadMyPrograms, saveMyPrograms } from "@/lib/storage";

/** The programs the student marked as theirs, remembered in this browser. */
export function useMyPrograms() {
  const [programs, setPrograms] = useState<MyProgram[]>([]);
  const loaded = useRef(false);

  // Read after mount so the server render matches.
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    setPrograms(loadMyPrograms());
  }, []);

  const toggle = useCallback((program: MyProgram) => {
    setPrograms((current) => {
      const next = toggleMyProgram(current, program);
      saveMyPrograms(next);
      return next;
    });
  }, []);

  return { programs, toggle };
}

export type MyProgramsState = ReturnType<typeof useMyPrograms>;
