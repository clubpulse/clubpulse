# Analysis pillar specification (`/pillars/analysis`)

Surfaces: navy hero, carbon process, ivory observations, navy footage, carbon comparison, ivory roles, navy CTA. Accent: amber (fills and borders only on ivory).

Source: `src/components/pillars/analysis/{copy.ts,AnalysisPage.tsx}`. Metadata title "Cricket Video Analysis | ShiftUp".

Hero: two-column, video-first. `MediaSlot` plays approved footage if one is supplied (`APPROVED_HERO_VIDEO`, currently none); otherwise the existing bowler photograph (`02.webp`) is the fallback, with amber corner marks. No footage or outputs are fabricated.

Sections: 1 Hero; 2 From footage to feedback (Record, Review, Practise, Compare, plus accuracy note); 3 Know what to work on (Bowling/Batting tabs listing real metric labels, no numbers, labelled illustrative); 4 Get the right footage (film guide exports: chest height, whole body, steady phone, 60 fps, one ball per clip); 5 Compare your technique over time (Improved / Held steady / Slipped headings from `compare.ts`, no sample results); 6 Players and coaches (coach access only with a confirmed booking, per `progress.ts`); 7 CTA.

Removed: precise speed and distance figures, the non-functional 2D/3D toggle, the CGI front-on render, hip-height instruction, trend claims and roadmap wording.
