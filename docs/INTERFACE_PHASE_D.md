# Interface (Phase D)

Date 2026-11-11. The Conversation tab now follows step 9 of the diagram in both directions, on the realistic avatar (Rocketbox) that Phase C delivered. The VRoid file has not arrived yet; nothing here depends on which avatar is on the stage. The live model, the splits and every evaluation number are unchanged (no test split use).

## What changed

| Diagram element | Where it is now | Notes |
|---|---|---|
| Conversation view, "You" and "System (Gloss)" bubbles, both directions | Conversation tab, `components/conversation/MessageBubbles.tsx` | Every message is a pair. "You" holds what the user said: the typed text, or the English sentence built from the recognized signs (tagged "signed" or "typed"). "System (Gloss)" holds the gloss chips. For a typed message it also says how many glosses the avatar could sign and lists the ones with no clip |
| Gloss chips | `GlossChips.tsx` | In the "System (Gloss)" bubble, in the sequence details under the avatar and in the Sign to Text details. A gloss with no clip is marked "no clip" |
| Current sign highlighted | `SequenceDetails.tsx`, `lib/conversation.ts` `activeToken` | The chip of the sign the avatar plays is ringed, in the sequence details and in the latest typed message. Fingerspelled words (several clips) and glosses without a clip (no clip) are counted correctly |
| Confidence | `lib/conversation.ts` `alignConfidences`, `useContinuousSigning.ts` | A percentage appears only on a sign the model recognized, and it is the number the server reported for that sign. Typed words never get one. A confidence that cannot be matched to its gloss is not shown. There is no sentence level confidence |
| Avatar playback panel | `PlaybackControls.tsx` | Play or pause, replay, speed 0.5x, 0.75x, 1x, 1.5x (0.75x stays the default, the pace the clips were tuned for) and a progress bar with "Sign k of n" |
| Camera panel with a landmark overlay toggle | `OverlayToggle.tsx`, Conversation and Sign to English tabs | Hides or shows the pose skeleton and both hands over the camera picture. Display only: landmarks are still extracted and sent |
| Sign to Text side | `SignToTextDetails.tsx`, Conversation and continuous mode of Sign to English | Each accepted sign with its confidence, the gloss so far, the English sentence, and a sign below the threshold shown as `UNRECOGNIZED (best guess 42%, below the 70% threshold)` with the real numbers |
| Face | `lib/avatar/face.ts`, `VrmHumanoid.tsx`, `labels.ts`, footer | Neutral face and blinking only, on every avatar. The surprised and sad approximations (and their smoother) are removed, including on the anime avatar. Questions and negation are shown only as the small rule based head movement, and the interface says so |
| Text "the last ~2 seconds" | `PredictionPanel.tsx` | It was wrong. The isolated mode sends the landmark buffer, 60 frames (`BUFFER_FRAMES`), and the time that covers depends on the extraction rate. The text now says "the last 60 frames with landmarks" and that this is about 9 s at the 6.7 frames per second measured on the development machine (`docs/evaluation/LATENCY.md`); a faster or slower device covers less or more time |
| Header text | `app/page.tsx`, `app/layout.tsx` | "with an anime avatar" became "with a 3D avatar" |

The diagram's "confidence of the sentence" and a fixed frame rate remain claims to change (see `docs/GAP_AUDIT.md`).

## Tests

- `lib/conversation.test.ts`: confidences matched from the end of the sequence (an undone sign, a gloss that is not a recognized sign), the active token for fingerspelled and skipped glosses, chips.
- `components/conversation/panels.test.tsx` (react-dom/server render tests, one group per panel): bubbles (both labels in both directions, a percentage only on a recognized sign, "no clip", one highlighted chip), chips and sequence details, playback (speeds, progress value, disabled states), overlay toggle (state and hidden canvas), Sign to Text (accepted signs, gloss so far, English, UNRECOGNIZED, empty state), and a check that the "~2 seconds" text is gone.
- `lib/avatar/face.test.ts`: the face has no emotional or grammatical constants (only blink constants); the old surprised and sad tests are removed with the code.
- `vitest.config.ts` gained the `@` alias and the automatic JSX transform so the component tests can import the app's modules.
- Backend pytest 430 passed; tsc and eslint clean; vitest 221 passed (37 files). The production build passed (it is the build now served on 3110). `scripts/test.ps1` itself was not run as one script because its build step would overwrite the folder the running server reads; its four other checks were run one by one.

## Screenshots, both directions end to end

`docs/screenshots/phase_d/`, made with `tools/ui/capture_phase_d.js` in real GPU Chrome (headed), a fake camera playing one head-masked VALIDATION video (Clothes, Hat, `MVI_3837`, authors' predefined split, signer independence not verified; no test video) and the running API on 8110. This is one video and one run to show the interface, not a measurement.

| File | Shows |
|---|---|
| `d_conversation_sign_to_text.png` | Sign to Text: the model accepted HAT (100%), gloss so far HAT, English "The hat." |
| `d_conversation_text_to_sign.png` | Both directions in one conversation: the signed message ("You" signed "The hat.", "System (Gloss)" HAT 100%) and the typed message "I went to the hospital yesterday" (YESTERDAY I HOSPITAL, GO has no clip), the avatar mid sign with the chip highlighted, 1.5x selected, progress at "Sign 2 of 3" |
| `d_overlay_on.png`, `d_overlay_off.png` | The camera picture with the landmark overlay on and off |
| `d_sign_to_english.png` | Sign to English tab, isolated mode: the corrected window text, "Hat (100.0%) as gloss HAT" |
| `d_facts.json` | The texts read from the page for the last run |

What the screenshots do not show: an UNRECOGNIZED sign (the one video was recognized every time it was recognized at all; in two earlier runs on software GL the signing panel stayed at "No signs yet" because no sign was accepted, which is the real behaviour of the model on this small, distant signer, and the panel says so). The UNRECOGNIZED wording is covered by the render test. Headless Chrome on software GL also lost the avatar canvas while the camera and MediaPipe ran, so the screenshots were taken with the real GPU; a user on a normal machine has the GPU path. The app warns "You look small in the picture" for this video, which is true (the signer is small and far).

## Notes

- `frontend/next.config.mjs` reads an optional `NEXT_DIST_DIR`, so a new build can be made in a second folder while the running server keeps serving the first. The default is unchanged (`.next`).
- The production web server on 3110 was swapped to the new build in a few seconds (stopped by its exact PID, folders renamed, started again). The API on 8110 was not touched. The web server now runs from a background shell of this session; start it again with `.\scripts\serve.ps1 -ApiPort 8110 -WebPort 3110 -SkipBuild` if it stops.
- Not done in this phase (by plan): documentation of the pipeline (Phase E), the VRoid avatar (waiting for the file).
