# Browser compatibility

Tested: Chromium only (Playwright, local).
Not tested: Safari/WebKit, Firefox, iOS Safari, Android Chrome, physical devices.

Owner checklist (Safari, desktop and iPhone): 1) load the homepage and let the opening finish; 2) open an audience row, scroll, follow its link, press Back: no overlay, same scroll, row still open; 3) tap the logo: opening replays; 4) refresh: opening replays; 5) rotate the phone mid-page: no replay; 6) switch tabs and return: no replay; 7) Settings, Accessibility, Reduce Motion on: final state shown without motion; 8) check the story section for ghosting of the previous image.
