# Gap audit: the two methodology diagrams against the code

Date 2026-11-11. Phase A of the plan to make SignBridge match the diagrams (Sign to Text, steps 1 to 5; Text to Sign, steps 6 to 9). **Report only: no code was changed.** Evidence: the code was read; the real English to gloss and gloss to English code was run on the diagrams' own example sentences; the dictionary and clip files were counted; the avatar file's embedded licence and expression list were read; the screenshot below comes from the real GPU browser pane (not headless software rendering). Authors' predefined split, signer independence not verified, applies to every INCLUDE number quoted. No clip is signer reviewed.

Status words: **done** (matches the diagram), **partial** (some of it exists), **missing** (does not exist), **diagram is wrong** (the diagram says something the system does not do, so the figure needs to change).

## Summary

| Step | Diagram | Status |
|---|---|---|
| 1 | Video capture, rolling buffer, sequence window | partial; the "fixed frame rate" is not true (measured 6.7 fps) |
| 2 | MediaPipe: hands 42, pose 33, face mesh 468, concatenated | partial; diagram is wrong about the face (50 points sent, none used by the live model) |
| 3 | Normalization and sequence construction | done (32 frames x 225 values) |
| 4 | Sequence classification (BiGRU or Transformer) | partial; the live model is the 1D CNN, so the diagram is wrong on the model; threshold and UNRECOGNIZED are done |
| 5 | Gloss sequence to English sentence with confidence | partial; sentence level confidence does not exist, the diagram's example cannot be recognized |
| 6 | Text preprocessing and gloss conversion | done (assumed rules, not validated by signers); the diagram's gloss order is wrong |
| 7 | Gloss to animation mapping, fingerspelling | partial; 51 of 313 glosses and all 26 letters have no clip |
| 8 | 3D avatar animation | partial; arms, wrist, fingers and transitions work, face is approximate, shoulders are not driven, and the avatar is anime style, not realistic |
| 9 | Interface and playback | partial; no "You" and "System (Gloss)" labels, no overlay toggle, no gloss chips in the Conversation tab |

## Screenshot

`docs/screenshots/gap_audit/english_to_sign_hospital_midsign.jpg`: English to Sign tab, the sentence "Where is the hospital?", the HOSPITAL clip paused at 55 percent of its signing span (the avatar is the VRM, rendered by the browser's GPU, dark theme, hands in the retargeted pose, outline on the hands). Taken with `?debug-player`, which exposes the player so a sign can be held at one moment.

## Step 1: video capture

| Diagram shows | Code does now | Gap |
|---|---|---|
| User signs in front of a standard webcam; frames captured at a fixed frame rate and stored in a rolling buffer to form a sequence window (Webcam, Frame Buffer, Sequence Window) | `frontend/src/lib/camera.ts` `cameraConstraintSets` asks for 1280x720 ideal (the model was trained on 16:9) and falls back to any camera; it sets **no frame rate**. `useLandmarkCapture.ts` (the `loop` at line 135) runs on `requestAnimationFrame`, one frame in flight, and only when the video has a new frame, so the rate is whatever MediaPipe can keep up with: **6.7 frames per second** sustained with the CPU delegate (`docs/evaluation/LATENCY.md`, headless Chrome on this machine). The rolling buffer holds **landmarks, not video frames**: `lib/landmarks.ts` `BUFFER_FRAMES = 60`, and `appendFrame` empties it after 15 frames in a row without a body pose. Isolated mode sends the whole buffer on a button press (`PredictionPanel.recognize`); continuous mode queues every frame and sends a chunk every 250 ms (`useContinuousSigning.ts` `CHUNK_MS`), and the server's `SignSegmenter` (`backend/app/recognition/segmenter.py`) cuts the signs out. Video is never stored or uploaded | **Partial.** The frame rate is not fixed; the buffer is 60 landmark frames, not a time window (60 frames is about 9 s at 6.7 fps; the interface text says "the last ~2 seconds", which is wrong at this rate); the diagram shows frames, the system keeps landmarks |

## Step 2: landmark extraction

| Diagram shows | Code does now | Gap |
|---|---|---|
| MediaPipe Holistic: hands (42 landmarks), pose (33), face mesh (468); concatenated into one landmark vector per frame | `frontend/src/lib/holistic.ts` `createHolistic`: Holistic with `modelComplexity 0`, `smoothLandmarks true`, `refineFaceLandmarks false`, CPU delegate by default. `lib/landmarks.ts` `toFrame` keeps pose 33 and hands 21 + 21 = **75 points, 225 values** (`backend/app/recognition/landmarks.py` `FEATURE_DIM`), and also sends **50 selected face points** (`lib/faceIndices.ts`, 10 eyebrow, 12 eye, 28 mouth). The backend ignores the face unless a model has `face: true`; the live CNN does not (`backend/models/labels.json`). The face experiment (`docs/evaluation/face_results.md`) gave no clear gain, so it was not adopted. The camera overlay draws pose bones and hand dots only (`lib/overlay.ts` `drawOverlay`) | **Partial; diagram is wrong about the face.** Hands 42 and pose 33 are right. The face mesh of 468 points is neither extracted for the model nor concatenated; 50 points are sent and unused |

## Step 3: normalization and sequence construction

| Diagram shows | Code does now | Gap |
|---|---|---|
| Translation to a body centred origin (shoulder midpoint); scaling by shoulder width; handling of frames with a temporarily undetected hand; resampling to a fixed length; fixed shape tensor (T x D) | `backend/app/recognition/landmarks.py` `normalize_frame` (line 43): origin is the shoulder midpoint, scale is the 2D shoulder distance, a frame without a usable pose is invalid and dropped, a missing hand is all zeros. `preprocess.py` `fill_hand_gaps` (line 34) linearly fills a hand gap of at most `max_gap` (3) frames when the hand is seen on both sides; longer gaps stay zero. `resample_sequence` (line 10) resamples linearly to `seq_len` **32**. `prepare_sequence_full` (line 67) is the one path shared by training and live use. In the browser `toFrame` also rescales y to the 16:9 the model was trained on (`yScaleFor`) | **Done.** The tensor is 32 x 225 |

## Step 4: sequence classification

| Diagram shows | Code does now | Gap |
|---|---|---|
| A bidirectional GRU or a Transformer encoder classifies the normalized sequence; probability distribution over the sign vocabulary; predicted sign with confidence; predictions below a confidence threshold are UNRECOGNIZED | **The live model is the 1D CNN**: 262 classes, 343,558 parameters, architecture `cnn` in `backend/models/labels.json`. The BiGRU and the Transformer were trained for comparison only; on validation (three seeds) macro-F1 is 0.913 for the CNN, 0.818 for the BiGRU and 0.684 for the Transformer (`docs/evaluation/face_results.md`). `live_service._classify` (line 74) returns the softmax top 3 and the confidence; the threshold is **0.7**, chosen on validation (`backend/models/threshold.json`: the lowest value with at least 95 percent accuracy on answered validation samples; validation coverage 0.882, accuracy on answered 0.961) and read by `load_threshold` (line 34); below it the label is `UNRECOGNIZED` (`inference.py` line 32) and nothing is added to the sentence. The interface shows the top 3 with percentages in isolated mode | **Partial; diagram is wrong on the model.** Threshold, confidence and UNRECOGNIZED are done. BiGRU or Transformer is not the live model. The "probability distribution" exists as the top 3 only |

## Step 5: gloss sequence to sentence

| Diagram shows | Code does now | Gap |
|---|---|---|
| Recognized signs accumulate into a gloss sequence (YESTERDAY I MARKER GO); a post processing layer inserts function words, applies grammar rules and produces a readable sentence ("I went to the marked yesterday."); a confidence of 92.4 percent | `LiveSession.sequence` (`live_service.py`, up to 30 signs per connection, undo and clear supported) collects the accepted glosses; `sentence_fields` (line 70) calls `nlp/gloss_to_text.py` `gloss_to_english` (line 84): rule based, tense from time signs, articles, the copula, "to" after motion verbs. Run on the real code: `["YESTERDAY","I","MARKET","GO"]` gives "I went to the market yesterday." The interface shows the gloss sequence and the sentence (`PredictionPanel`, the `WebcamPanel` caption, the Conversation message). Confidence is shown **per sign** in the log ("HELLO (92%)") | **Partial.** The model and API have **no sentence level confidence**, so the figure's "Confidence 92.4%" has no source. The example is also not recognizable: GO is not a class of the model (it is one of the 50 grammar words without a clip or class), and "MARKER" and "the marked" are typos for MARKET and "the market" |

## Step 6: text preprocessing and gloss conversion

| Diagram shows | Code does now | Gap |
|---|---|---|
| An English sentence is tokenized and POS tagged, transformed by rules to ISL gloss, with grammatical adjustments; output gloss sequence (WHERE HOSPITAL) | `backend/nlp/text_to_gloss.py` `text_to_gloss` (line 192), served at `POST /api/nlp/text-to-gloss`: spaCy `en_core_web_sm` for tokens, POS tags, lemmas and dependencies; rules: time signs first, then subject and objects, verb, NOT, modals, question words last; articles, copula, auxiliaries, prepositions, "to", "and" and punctuation dropped; words not in the dictionary fingerspelled (`FS:WORD`); negation, wh-question and yes-no-question reported as non manual markers. Real output: "Where is the hospital?" gives **HOSPITAL WHERE** (marker wh-question); "Hello, how are you?" gives **HELLO HOW-ARE-YOU** (INCLUDE has "How are you" as one class); "I went to the market yesterday" gives YESTERDAY I MARKET GO. An older word by word module (`/api/translation/*`) still exists but nothing in the interface calls it. The rules are assumed, not validated by signers; against the corpus authors' glosses of ISL-CSLTR the exact match is 0.03 and the word error rate 0.78 (`docs/evaluation/ISL_CSLRT_RESULTS.md`) | **Done**, with the standing caveat that the rules are unvalidated. **Diagram is wrong** on the example order (WHERE HOSPITAL; the system produces HOSPITAL WHERE) and, in the architecture figure, on "HELLO YOU HOW" |

## Step 7: gloss to animation mapping

| Diagram shows | Code does now | Gap |
|---|---|---|
| Each gloss token is mapped through a sign animation dictionary to an animation clip or a fingerspelling sequence | `backend/config/gloss_dictionary.json`: **313 signs** (263 INCLUDE classes and 50 grammar words). Clips: `frontend/public/animations/<gloss>.json`, **262 clips**. `POST /api/avatar/plan` (`backend/app/services/avatar_plan.py` `plan_animations`, and the same logic in the Next route `planFromClips`) says which glosses have a clip; `lib/avatar/sentence.ts` `glossesToPlan` and `describeTokens` (line 38) decide what is played and report "no clip for X"; nothing is substituted or faked. **51 glosses have no clip**: the 50 grammar words (WHAT, WHERE, GO, ...) and SECOND-NUMBER. **Fingerspelling**: the chain exists end to end (`nlp/fingerspell.py`, letter clips named `FS-<letter>`, `describeTokens` plays a word only if every letter has a clip, a pipeline test covers it) but **no letter clip exists (0 of 26)**, so every unknown word is reported as having no clip. The Guided session has an "ISL alphabet" preset to record them | **Partial.** The mapping is done; 51 glosses and all 26 letters are missing |

## Step 8: 3D avatar animation

| Diagram shows | Code does now | Gap |
|---|---|---|
| A rigged 3D avatar; clips applied with finger joints, wrist rotation, elbow and shoulder, and facial expressions; smooth blended transitions | **Model:** `frontend/public/avatar/signer.vrm`, 10.8 MB, VRM 1.0, the pixiv sample `VRM1_Constraint_Twist_Sample` (author pixiv Inc.; licence in the file: `avatarPermission everyone`, `commercialUsage corporation`, `allowRedistribution true`, `modification allowModificationRedistribution`, credit unnecessary; page https://vrm.dev/licenses/1.0/ to be checked before release). It is an **anime character, not a realistic one**. The file is git-ignored (`.gitignore`), as is the fallback `signer.glb` (a Mixamo mannequin, 1.8 MB, terms unconfirmed) and the procedural figure is the last fallback. **Rig:** the VRM has 54 humanoid bones; `lib/avatar/vrmRig.ts` drives 40 of them: spine, chest, neck, head, and on each side the upper arm, lower arm, hand and **three joints for each of the five fingers** (15). The clip format names only 20 bones (one curl value per finger), which the rig expands to the three joints; the run time retargeter below sets each finger joint on its own. Shoulder (clavicle), eye, jaw and leg bones are not driven. **Clips:** 262 rotation clips (tracks for the 20 named bones; an optional `landmarks` block holds nose, eyes, mouth corners, arms and both hands of the source). At run time `lib/avatar/retarget.ts` `SignRetargeter` (line 97) re-solves each frame from the landmarks: two bone IK for the arms with an elbow hinge, wrist from the palm, per joint finger directions with joint limits, head and body collision. **Smoothing:** a first order filter with time constant 0.025 s inside a sign and 0.07 s between signs (`idle.ts`, `VrmHumanoid.tsx`; not a One Euro filter). **Transitions:** `lib/avatar/player.ts` crossfades consecutive clips with a smoothstep over `TRANSITION_S = 0.25` s, every clip begins and ends with a ramp from and to a relaxed rest pose, a key handshape is held 0.28 s, default speed 0.75x. **Face:** the file's expressions are aa, ih, ou, ee, oh, blink, blinkLeft, blinkRight, happy, angry, sad, relaxed, surprised and look up, down, left, right; no ARKit shapes and no eyebrow shapes. The code drives blink, and for markers `surprised` (yes-no question) and `sad` (negation) at low weight, plus head motion; `lib/avatar/face.ts` calls these **rule based approximations**, not data. Clips carry **no face data**, and the mouth never moves | **Partial.** Fingers, wrist, elbow and transitions work. Shoulders are not driven. The face is approximate (the plan says not to fake grammatical expressions; today's `surprised` and `sad` markers are exactly that kind of approximation and need your decision). **Missing: a realistic avatar** |

## Step 9: interface and playback

| Diagram shows | Code does now | Gap |
|---|---|---|
| Conversation view with "You: Where is the hospital?" and "System (Gloss): WHERE HOSPITAL"; avatar playback with controls and progress; sequence details with gloss chips and confidence; a camera panel | **Conversation tab** (`ConversationPanel.tsx`): a message log with bubbles for both directions, labelled "Signed" (recognized from the camera) and "Typed, signed by the avatar", each with a "Gloss:" line and, for typed messages, a summary ("Signed 2 of 3. No clip for: ..."). **Playback** (`EnglishToSignPanel.tsx`, `ConversationPanel.tsx`, `ui/AvatarStage.tsx`, `ui/SpeedControl.tsx`): Play and Pause, Replay sign, Restart all, Stop, a source skeleton toggle, speed 0.5x, 0.75x, 1x and 1.5x, a progress bar in the caption, keyboard shortcuts. **Sequence details** in English to Sign: gloss chips, the current sign marked (`aria-current` and a ring), "no clip for X" tags. **Sign to English** (`WebcamPanel.tsx`, `PredictionPanel.tsx`): camera panel with the video and a canvas overlay (pose bones and hand dots, always on), a framing guide, counters (buffered frames, with pose, with hands), isolated mode (top 3 with percentages, UNRECOGNIZED text) and continuous mode (gloss chips, sentence, undo, clear, a log with the confidence of each sign). The Conversation tab also shows the camera | **Partial.** Bubbles are not labelled "You" and "System (Gloss)"; the Conversation tab shows glosses as text, not as chips with the current sign highlighted; there is **no landmark overlay toggle**; there is no confidence in the Text to Sign direction, correctly, because nothing is recognized there, so the diagram's "Confidence 92.4%" in that panel has no source |

## What the diagrams claim that the system does not do (figures to fix)

1. **BiGRU plus Transformer as the live classifier.** The live model is the 1D CNN. BiGRU and Transformer were trained for comparison and are worse on validation.
2. **A 468 point face mesh in the landmark vector.** The vector is 225 values (pose 33 and hands 42). 50 face points are extracted and sent, and no live model uses them.
3. **Face landmarks that capture expression that modifies meaning.** No model reads the face; the face experiment showed no clear gain.
4. **Sentence recognition.** Recognition is sign by sign with pauses. On continuous sentences the pipeline found one segment in 231 of 235 videos and recognized 0 of 334 covered signs (`docs/evaluation/ISL_CSLRT_RESULTS.md`). The figure's "I went to the marked yesterday" style of sentence is built from separately accepted signs, not from a sentence video.
5. **A sentence confidence (92.4 percent).** Only per sign confidence exists, and it must come from the model at run time.
6. **The examples.** WHERE HOSPITAL is HOSPITAL WHERE in the system; "HELLO YOU HOW" is HELLO HOW-ARE-YOU; MARKER is MARKET; GO is not a class of the recognizer.
7. **A fixed frame rate.** The rate is whatever extraction reaches, 6.7 fps measured, against the 12.5 fps of the training features.
8. **Pre authored animation clips.** The 262 clips are automatic retargets of one INCLUDE sample each, not authored and not signer reviewed.
9. **A realistic 3D avatar.** The avatar is an anime character (pixiv sample) with a Mixamo mannequin as fallback.
10. **Fingerspelling sequences.** Supported by the code, but no letter clip exists yet.
11. **Confidence in the Text to Sign panel.** Nothing is recognized in that direction.

## Other findings

- The web (3110) and API (8110) servers were found **not running** at the start of this phase (they had stopped while the session was closed). I started them again and recorded the launcher PIDs in `data/raw/server_pids.json` (git-ignored); they are running now.
- `frontend/public/avatar/` is git-ignored on purpose (terms unconfirmed). Any new avatar file will need your decision on the pre commit hook, as the plan says.
- Interface text claiming "the last ~2 seconds of landmarks" for isolated recognition is not true at the measured frame rate (60 frames, about 9 s at 6.7 fps).

## What I need from you before Phase B

1. Confirm that "realistic" means a realistic looking humanoid (not anime), which changes the avatar options in Phase B.
2. Decide whether the low weight `surprised` and `sad` face approximations stay (labelled as approximations) or are removed in Phase C.
3. Confirm the Phase D wording ("You" and "System (Gloss)" bubble labels, gloss chips in the Conversation tab, a landmark overlay toggle).
