"use client";

import { useLayoutEffect, useRef } from "react";

/** Move focus into the dialog, including when its contents load asynchronously. */
export function useModalFocus(open: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const opener = document.activeElement;
    const controls = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      "a[href], button, input, select, textarea, [tabindex]",
    )).filter((el) => el.tabIndex >= 0 && !el.matches(":disabled") && el.getClientRects().length > 0);

    const initial = controls();
    (initial.find((el) => el.hasAttribute("data-initial-focus")) ?? initial[0])?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key !== "Tab" || event.defaultPrevented) return;
      const items = controls();
      const first = items[0];
      const last = items.at(-1);
      const active = document.activeElement;
      if (!items.some((item) => item === active) || active === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [open]);
  return ref;
}
