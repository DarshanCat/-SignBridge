# Realistic avatar (Phase C)

Date 2026-11-11. The avatar the interface shows by default is now a realistic looking woman (Microsoft Rocketbox `Female_Adult_03`, MIT licence), driven by the same 262 clips and the same landmark retargeter as before. The anime avatar stays available with `?avatar=legacy`. **Important: this avatar does not look like the reference picture you sent (a stylized, friendly 3D character with a ponytail); it is photographic and low poly. See "Look" below.** No clip is signer reviewed; no model or evaluation result changed (the validation and test splits were not touched).

## What was added

| Item | Where | Notes |
|---|---|---|
| Model | `frontend/public/avatar/rocketbox_f03.vrm` (4.6 MB, git-ignored) | Rocketbox FBX converted with `tools/avatar/convert_rocketbox.py` (Blender) and wrapped as VRM 1.0 by `tools/avatar/make_vrm.py`. 80 bones, three joints per finger (checked in Blender: `Finger0/01/02` to `Finger4/41/42`), clavicles, 5,102 vertices, 5 WebP textures of 1.5 MB in total |
| Selection and flag | `components/avatar/GlbHumanoid.tsx`, `lib/avatar/labels.ts` | Chain: realistic VRM, then anime VRM, then Mixamo GLB, then procedural figure. `?avatar=legacy` starts at the anime avatar. The interface names the avatar on screen |
| Retargeting | `lib/avatar/retarget.ts`, `anatomy.ts`, `sourceLandmarks.ts` | The solver was written for a model whose arms are long and straight at rest. Two fixes make it avatar independent: (1) signs are scaled by arm length when the avatar's arms are short for its shoulders (unit = shoulder width, or less: Rocketbox arms are 1.43 shoulder widths against a signer's 1.8; the anime model is unchanged), measured from the shoulder joint of each arm; (2) the rest bend of the elbow of an A-pose model is undone, so a bend of 0 is a straight arm |
| Face | `components/avatar/VrmHumanoid.tsx`, `make_vrm.py` | **Neutral face plus blinking only.** The VRM defines blink, blinkLeft, blinkRight and the five visemes (aa, ih, ou, ee, oh); no happy, sad, angry or surprised exists, and the code no longer drives emotional presets on this avatar. The clips carry no face data, so nothing else could be driven. Head movement for questions and negation (small, rule based) is unchanged |
| Smoothing | `lib/avatar/idle.ts` | Inside a sign the pose is smoothed adaptively (a One Euro filter written as an adaptive first order smoother: minCutoff 6 Hz, beta 0.3, dCutoff 0.5); between signs the earlier fixed time constant stays. The anime avatar keeps its old filter |
| Crossfade | `lib/avatar/player.ts` | Blend between consecutive clips: 0.25 s by default, `player.setCrossfade()` or `?crossfade=0.2` in the address, kept within 0.15 to 0.3 s. Every clip starts and ends from the relaxed rest pose, and the avatar is at rest before play and after the last sign |
| Fingerspelling | `lib/avatar/player.ts` | Letter clips `FS-<letter>` play in word order with a 0.1 s blend between two letters. **No letter clip exists yet** (0 of 26), so a word with a missing letter is reported as having no clip |
| Stage | `components/avatar/AvatarViewer.tsx` | New camera framing and lights for the realistic avatar (a front fill so the hands in front of the body are never in shadow); skinned meshes are no longer frustum culled (a skinned mesh posed away from its bind pose was disappearing) |

## Measurements (real avatar, 10 clips, 467 hand frames, forward kinematics)

Legacy clip tracks against the retargeter, on the realistic avatar (error in source shoulder widths from the shoulder joint, picture plane; directions in degrees):

| | Legacy tracks | Retargeter |
|---|---|---|
| Wrist position error | 0.39 | 0.005 |
| Index fingertip position error | 0.31 | 0.15 |
| Hand direction | 25.8 | 0.2 |
| Index knuckle to middle joint | 34 | 6.3 |
| Thumb base to knuckle | 52.8 | 0 |
| Hands inside head or body | 0.9 % | 0.2 % |

Before the two fixes above the wrist error on this avatar was 0.34: the arms did not reach the solver's own target (9.75 cm off in every frame, from the rest bend that was not undone), and the target was out of reach for short arms. The anime avatar's numbers did not change (wrist 0.002 to 0.004).

Joint limits on all 262 clips (8,140 frames, 168,216 finger joints): every rotation is finite, no finger joint other than the thumb is outside its range (curl between -0.35 and 1.75 rad at the knuckle, -0.15 to 1.9 and -0.1 to 1.5 above it), and the largest elbow flexion is 2.61 rad against the 2.6 limit (the difference is the rest bend that is undone).

Smoothing, on the 10 clips at 60 Hz (`smoothingEval.test.ts`): jitter (RMS angular acceleration) 51 percent below the raw retargeted motion, median delay 0.6 of a 60 Hz frame (10 ms), 97.6 percent of the largest stroke kept. The fixed 0.025 s filter it replaces gives 61 percent less jitter, 1 frame of delay and 97.2 percent of the stroke, so the two are on the same trade-off curve; no setting tried beat it on both counts. The adaptive one was chosen for the shorter delay.

## Load time and frame rate (real GPU Chrome, production build, this machine)

| | Realistic | Anime |
|---|---|---|
| File | 4.5 MB | 10.5 MB |
| Page open to avatar shown | 3.6 s | 6.8 s |
| Frame rate while a sign plays (median over 6 s, three signs) | 118 to 120 per second | 108 to 112 |
| Lowest second | 105 | 96 |

The display here refreshes at 120 Hz, so 120 is the ceiling. This is a local server without network distance: on a 20 Mbit/s link 4.5 MB takes about 1.8 s to transfer, on 5 Mbit/s about 7 s.

Screenshots: `docs/screenshots/avatar_realistic/side_by_side.jpg` (HELLO, DOCTOR, HOSPITAL; anime above, realistic below, the same moment of the same clips; the hands are in the same places on both).

## Look: not the style of your reference

The reference picture is a stylized, friendly 3D character: soft skin, large eyes, a ponytail, a purple top. Rocketbox is photographic and low poly: it reads as a realistic woman with a slightly stiff face, and it does not match that style. The avatar independent work above (retargeting for any proportions, the VRM wrapper, labels, flags, smoothing, crossfade) carries over to any VRM, so changing the look means finding a licensed model of that style that has the humanoid bones with three joints per finger and blink and viseme shapes. Options, none downloaded:

1. **A VRoid Studio character** (free, from pixiv): the character (ponytail, purple top, softer eyes) is built in that application and exported as VRM 1.0. VRoid's guidelines allow commercial use of its output, and the licence fields on the model control redistribution (to confirm in the Terms). The style is anime based, closer to your picture than Rocketbox but not identical. Someone has to build it in the application.
2. **An existing stylized VRM or GLB** with a licence that allows redistribution, chosen by you from a short list I would research (per model licence and bones checked, as in `AVATAR_OPTIONS.md`).
3. **Keep Rocketbox** and soften it (lighter shading, smoother skin); it would still be a different face.

## Not done or open

- The model and textures are git-ignored (MIT allows committing a 4.6 MB file); that is your decision. The MIT licence text is committed in `docs/third_party/Microsoft_Rocketbox_LICENSE.md`.
- Facial expressions from clip data: the clips have no face data, so only blinking is shown; no grammatical expression is shown on this avatar.
- The Rocketbox arms were measured against the 10 measurement clips; the limits test covers all 262.
