"use client";

import { useEffect, useState } from "react";

/** Ask the API cache to recheck its expiry when the student returns. */
export function useCatalogRevision() {
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const recheck = () => {
      if (document.visibilityState === "visible") setRevision((n) => n + 1);
    };
    document.addEventListener("visibilitychange", recheck);
    window.addEventListener("focus", recheck);
    return () => {
      document.removeEventListener("visibilitychange", recheck);
      window.removeEventListener("focus", recheck);
    };
  }, []);
  return revision;
}
