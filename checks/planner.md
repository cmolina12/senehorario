# Planner regression checks

Run locally with `npm run dev` on /planning. Use a disposable browser profile for storage checks.

- **M12** Add overlapping 8A and 8B classes from different courses. Tab to each desktop calendar event and press Enter. Verify that each opens its own section and shows its actual time.

- **H3** Save an option with two available alternatives. Change their seat counts in the saved JSON to reverse the order and reimport. On refresh confirm the same NRC stays selected. Remove that NRC from the response and verify a substitution notice.

- **H6** With an existing selection, simulate quota exhaustion on savedPlans writes. Open a shared link. Verify the original selection stays open with a backup error and that failed saves never appear in Mis planes.

- **M4** Throttle CPU and generate a large selection, then remove a course. During regeneration verify that NRCs, export, calendar clicks, saving, navigation and fit suggestions cannot use the previous option. Toggle image NRCs and check that download waits for the new preview.

- **M5** Load a saved plan online, wait for verification, then switch offline and load another. The previous success timestamp must disappear. Reconnect and reload. Adding another section must invalidate verification, while browsing options must retain it.

- **M11** Choose a profile and an option. After five minutes away, return to the tab. Confirm the active fit source and the same NRCs reload once, then switch tabs immediately and confirm no extra requests.

- **M13** Open Mis planes (with and without courses), a section and Crear imagen using the keyboard. Verify focus starts inside each dialog, Tab and Shift+Tab cycle within it and Escape restores focus to the opener, including Compartir after the image closes.

- **M14** Check text contrast for muted labels, errors, warnings and success messages on surface and surface-inset in both themes (minimum 4.5 to 1). Tab through inputs and buttons and verify visible focus outlines (minimum 3 to 1).

- **M15** At 320 and 375 CSS pixels, select a schedule with three statistics, long gaps and two free days. Check for horizontal scroll and clipped labels. Open Crear imagen with native sharing and clipboard enabled. Verify all actions and the NRC checkbox fit in both formats.

- **Best weeks** Open a plan with several hundred options. Tap every picture above the calendar and check that the calendar, the option number and the summary match its label. Repeat at 320 pixels and in both themes.
