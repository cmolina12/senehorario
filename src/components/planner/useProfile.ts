"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EMPTY_PROFILE, toggleMyProgram, type MyProgram, type Profile } from "@/lib/reservations";
import { loadProfile, saveProfile } from "@/lib/storage";

/** Level, faculty and programs the student told us, remembered in this browser. */
export function useProfile() {
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const loaded = useRef(false);

  // Read after mount so the server render matches.
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    setProfile(loadProfile());
  }, []);

  const update = useCallback((patch: Partial<Profile>) => {
    setProfile((current) => {
      const next = { ...current, ...patch };
      saveProfile(next);
      return next;
    });
  }, []);

  const toggleProgram = useCallback(
    (program: MyProgram) => setProfile((current) => {
      const next = { ...current, programs: toggleMyProgram(current.programs, program) };
      saveProfile(next);
      return next;
    }),
    [],
  );

  return { profile, update, toggleProgram };
}

export type ProfileState = ReturnType<typeof useProfile>;
