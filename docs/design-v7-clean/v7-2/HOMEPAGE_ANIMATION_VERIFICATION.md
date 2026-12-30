# Homepage animation verification

Environment: local Chromium via Playwright, dev server and production build. Not Safari, Firefox or a device.

- Reload: loader displayed (`display:flex`), opening replays. Verified.
- Back after navigating to /roles/coaches from an open audience row: 0 overlay frames in 10 cycles; scroll and open row restored. Verified on both builds.
- Forward: lands on the target route. Verified.
- Logo/Home click replay: behaviour unchanged by V7.2; not re-tested.
- Skip before/after hydration, reduced motion, orientation, tab switch, bfcache: not re-tested in V7.2.
