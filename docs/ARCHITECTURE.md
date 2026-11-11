# Architecture

Date 2026-11-11 (rewritten in Phase E; the earlier text still described a BiGRU, Next 14 and a procedural avatar). Every number below was read from the code, the model files or an evaluation document named next to it. Authors' predefined split, signer independence not verified, applies to every INCLUDE number. No clip is signer reviewed.

## What the system is

A bidirectional Indian Sign Language (ISL) and English prototype with two pipelines that never share a model:

- **Sign to Text** recognizes **one isolated sign at a time** from hand and body landmarks. Several signs make a sentence only because the user pauses between them; it is not continuous sentence recognition (on continuous sentence videos of another corpus it found one segment in 231 of 235 videos and recognized 0 of 334 covered signs, `evaluation/ISL_CSLRT_RESULTS.md`).
- **Text to Sign** converts English to ISL gloss with spaCy and rules, looks each gloss up in a clip library and plays the clips on a 3D avatar. The rules and the clips are not checked by a signer.

## Components

| Part | What it is |
|---|---|
| `frontend/` | Next.js 16 (App Router), React 19, TypeScript, Tailwind 3.4, React Three Fiber 9 with three 0.169 and `@pixiv/three-vrm` 3.5.5 for the avatar. MediaPipe Holistic runs **in the browser** (files copied to `public/mediapipe`), so video never leaves the machine; only landmark numbers are sent |
| `backend/app` | FastAPI. `api` routes, `schemas`, `services` (live recognition, avatar plan), `recognition` (normalization, preprocessing, model loading, inference, segmenter), `avatar`, `translation` (older word by word module, not used by the interface) |
| `backend/nlp` | spaCy `en_core_web_sm` text to gloss, rule based gloss to English, fingerspelling, scoring tools |
| `backend/retarget` | Builds clips from INCLUDE landmark samples (offline) |
| `backend/training` | Dataset tools and the training script; the API only loads `backend/models/` |
| Data and models | MediaPipe landmarks, 75 points (pose 33, left hand 21, right hand 21); live model `backend/models/` (1D CNN, 262 classes) |

## Sign to Text, step by step

1. **Capture.** `lib/camera.ts` asks for 1280x720 (the model was trained on 16:9) and sets no frame rate. `useLandmarkCapture.ts` runs one frame in flight on `requestAnimationFrame`, so the rate is whatever extraction reaches: **6.7 frames per second** with the CPU delegate on the development machine (`evaluation/LATENCY.md`; the training features use every second frame of the INCLUDE videos, 12.5 per second). The rolling buffer keeps **landmarks, not video frames**: `BUFFER_FRAMES = 60`, about 9 s at 6.7 fps; it is emptied after 15 frames in a row without a body pose.
2. **Landmarks.** MediaPipe Holistic, model complexity 0, CPU delegate by default. `toFrame` keeps pose 33 and hands 21 + 21 = **225 values per frame** and rescales y to 16:9. It also sends 50 face points (10 eyebrow, 12 eye, 28 mouth); the server ignores them unless a model has `face: true`, and the live CNN does not (a face model gave no clear validation gain, `evaluation/face_results.md`).
3. **Normalization and sequence.** On the server, `normalize_frame`: origin at the shoulder midpoint, scale by the 2D shoulder distance, a frame without a usable pose is dropped, a missing hand is zeros. `fill_hand_gaps` fills gaps of at most 3 frames, `resample_sequence` resamples linearly to **32 frames**, so the model input is **32 x 225**. The same `prepare_sequence_full` is used in training and live use.
4. **Classification.** The live model is a **1D CNN**, 262 classes, 343,558 parameters. A BiGRU (636,422) and a Transformer (360,710) were trained for comparison and are worse (`evaluation/results.md`, `three_seed_results.md`). The server returns the softmax top 3 and the confidence. **Threshold 0.7**, chosen on validation (lowest value with at least 95 percent accuracy on answered validation samples; validation coverage 0.882, accuracy on answered 0.961, `backend/models/threshold.json`). Below it the answer is `UNRECOGNIZED` and nothing is added to the sentence.
5. **Gloss to English.** `/ws/predict` collects accepted glosses per connection (up to 30, with undo and clear). `nlp/gloss_to_text.py` builds a sentence by rules (tense from time signs, articles, the copula, "to" after motion verbs). Example from the running code: YESTERDAY I MARKET GO gives "I went to the market yesterday." **There is no sentence level confidence.** The interface shows a confidence only for each recognized sign, as reported by the model at run time.

**Isolated and continuous modes.** Isolated: the whole buffer is sent on a button press (`predict`). Continuous: every frame is queued and sent in chunks every 250 ms (`frames`); the server's `SignSegmenter` opens a sign after 2 engaged frames (a wrist above the rest line of 2.0 shoulder widths below the shoulder midpoint and moving), closes it after 6 rest frames, keeps 5 frames before and 4 after, and drops segments with fewer than 6 engaged frames (`evaluation/SEGMENTATION.md`). The socket messages are `frames`, `predict`, `undo`, `reset`, `flush` from the client and `state`, `prediction`, `sign`, `stream`, `sequence`, `error` from the server.

## Text to Sign, step by step

6. **Text to gloss.** `POST /api/nlp/text-to-gloss` (`nlp/text_to_gloss.py`): spaCy tokens, POS tags, lemmas and dependencies, then assumed rules: time signs first, subject and objects, verb, NOT, modals, question words last; articles, copula, auxiliaries, prepositions, "to", "and" and punctuation are dropped; words not in the dictionary are fingerspelled (`FS:WORD`); negation, wh-question and yes-no-question are reported as non-manual marker tags. Live outputs: "Where is the hospital?" gives HOSPITAL WHERE (wh-question); "Hello, how are you?" gives HELLO HOW-ARE-YOU; "I went to the market yesterday" gives YESTERDAY I MARKET GO; "I do not have a book" gives I BOOK HAVE NOT (negation). The rules are not validated by signers; against the ISL-CSLTR corpus glosses the exact match is 0.03 and the word error rate 0.78 (`evaluation/ISL_CSLRT_RESULTS.md`).
7. **Gloss to clips.** `backend/config/gloss_dictionary.json` has **313 signs** (263 INCLUDE classes and 50 grammar words). `frontend/public/animations/` holds **262 clips** (plus `index.json`). `POST /api/avatar/plan` and `lib/avatar/sentence.ts` decide what is played; a gloss without a clip is reported ("no clip for X") and nothing is substituted. **51 glosses have no clip** (`MISSING_SIGNS.md`). Fingerspelling is built end to end (`nlp/fingerspell.py`, clips named `FS-<letter>`, a word is played only if every letter has a clip), but **0 of 26 letter clips exist**, so unknown words are reported as having no clip.
8. **Avatar animation.** The default avatar is Microsoft Rocketbox `Female_Adult_03` (MIT) as a VRM (`AVATAR_REALISTIC.md`); the anime avatar stays behind `?avatar=legacy`. Each clip is stored as rotations plus the source landmarks. At run time `lib/avatar/retarget.ts` solves every frame from the landmarks: two-bone IK for the arms with an elbow hinge, wrist from the palm, per-joint finger directions with joint limits (no finger bends backwards), head and body collision, scaling by the avatar's arm length. Smoothing is adaptive inside a sign (a One Euro style filter, minCutoff 6 Hz, beta 0.3) and a fixed time constant between signs. Clips are crossfaded (0.25 s by default, 0.15 to 0.3 s allowed, 0.1 s between fingerspelled letters), every clip starts and ends from a relaxed rest pose, a key handshape is held 0.28 s and the default speed is 0.75x. **The face is neutral with blinking only**; the clips carry no face data, nothing emotional or grammatical is drawn, and questions and negation show only as a small rule based head movement. Shoulders (clavicles) are not driven.
9. **Interface.** The Conversation tab shows every message as a "You" bubble and a "System (Gloss)" bubble with gloss chips, in both directions; the avatar panel has play or pause, replay, speed 0.5x, 0.75x, 1x, 1.5x and a progress bar; the sequence details highlight the sign now playing; camera panels have a landmark overlay toggle (hands and pose); the Sign to Text side shows each accepted sign with its confidence, the gloss so far, the English sentence and UNRECOGNIZED for low confidence signs (`INTERFACE_PHASE_D.md`).

## Honest limits that the design enforces

- Every stage reports what it could not do (no model: 503; unusable landmarks: 422; a word without a clip) instead of substituting output.
- Confidence and results shown in the interface come from the model at run time; none is typed in.
- The clips are automatic retargets of one INCLUDE sample each, not authored and not signer reviewed; the interface says so on the stage.
- INCLUDE-derived material may only be shared non-commercially under CC BY-NC-SA 4.0 with attribution (`DATA_NOTICE.md`).

## Decisions

- Landmarks are extracted client side (privacy, no video upload). Python MediaPipe is used only for offline preprocessing and tests, with the same normalization code as the live path.
- Python 3.11 backend, PyTorch CPU build.
- The live model is the CNN because it is the best on validation; the face block and frame rate augmentation were tried and not adopted (no clear validation effect, `evaluation/face_results.md`, `evaluation/FPS_AUGMENT_8SEEDS.md`).
- Status indicators come from real checks (`frontend/src/lib/status.ts`), never hard-coded as ready.
