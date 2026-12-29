# Navigation state restoration

Mechanism: inline guard sets `html[data-su-restore]` when navigation type is back_forward, `su-home-y` exists and `su-home-intent` is not 1. A layout effect confirms entry mode before paint and restores scroll. Accordion state is stored in sessionStorage (`su-acc:<label>`) and restored in a layout effect with transitions disabled for two frames.

Results: see HOMEPAGE_ANIMATION_VERIFICATION.md. Restoration of the five-stage story position relies on scroll position; not separately captured. Back/Forward on pages other than the homepage was not tested.
