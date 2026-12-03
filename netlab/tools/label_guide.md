# How to label the ball (first 200 frames)

Use only clips we film ourselves. Never use private or pro clips from YouTube.

## One class

One class only: `ball`. Draw a tight box around the ball. Nothing else.

## Rules

1. Box the visible ball, edge to edge. A 6 pixel ball gets a 6 to 8 pixel box. Do not pad it.
2. Motion blur: box the whole smear, not just the bright head.
3. Ball hidden (behind the bowler or the batter, or lost in glare): no box. Leave the frame in with an empty label file. These "no ball" frames teach the model what not to find.
4. Ball on the ground or half hidden by the bounce dust: still box it if you can see any of it.
5. Do not box the bowler's hand when the ball is in it, unless the ball is clearly visible.
6. Zoom in. Label at 200 percent or more.
7. Be consistent. When unsure, skip the frame. Do not guess.

## What to label first (about 200 frames)

- 8 to 10 deliveries, filmed at 240 fps from the recommended spot.
- Mix of bowlers, ball colours (red, white, pink) and light (sun, shade, floodlit).
- For each delivery, about 20 frames: every 2nd frame from release to just after the bounce.
- Hold back 40 frames from 2 deliveries as the validation set. Do not label them from the same deliveries as training.

## Tools

Any YOLO-format labeller works (CVAT, Label Studio, Roboflow). Export as YOLO, class `ball`. Then see `tools/train.py`.
