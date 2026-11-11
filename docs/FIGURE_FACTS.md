# Figure facts

Date 2026-11-11 (Phase E). Exact facts for the paper figures (the Sign to Text methodology, steps 1 to 5; the Text to Sign methodology, steps 6 to 9; the proposed architecture), and the list of claims in the diagrams to remove or change. Every value comes from a file named in the row. **Label every INCLUDE result "authors' predefined split, signer independence not verified".** The test split was evaluated once per model; pilot results are not reportable; no clip is signer reviewed; do not mark any sign verified. Nothing in this file was measured again for it: where a number is missing, it was not measured and must not be filled in.

## 1. Facts to put in the figures

### Sign to Text (steps 1 to 5)

| Step | Fact for the figure | Source |
|---|---|---|
| 1 Capture | Browser webcam, 1280x720 requested, **no fixed frame rate**: one frame in flight, **6.7 fps** sustained with the CPU delegate (8 with the GPU delegate requested) on the development machine; training features are 12.5 fps (every second frame of 25 fps videos). The rolling buffer holds **landmarks, 60 frames** (about 9 s at 6.7 fps), not video; video is never stored or uploaded | `evaluation/LATENCY.md`, `frontend/src/lib/landmarks.ts` |
| 2 Landmarks | MediaPipe Holistic in the browser. Used by the model: **pose 33 + left hand 21 + right hand 21 = 75 points, 225 values per frame** (hands 42). 50 face points (10 eyebrow, 12 eye, 28 mouth) are also sent but the live model does not use them. A face mesh of 468 points is not used | `backend/app/recognition/landmarks.py`, `lib/faceIndices.ts`, `backend/models/labels.json` |
| 3 Normalization | Origin at the shoulder midpoint, scale by the 2D shoulder distance, frames without a pose dropped, hand gaps of at most 3 frames filled, linear resampling to **32 frames**; model input **32 x 225**; y rescaled to 16:9 in the browser | `backend/app/recognition/preprocess.py`, `lib/landmarks.ts` |
| 4 Classifier | **1D CNN**, 262 classes, 343,558 parameters (BiGRU 636,422 and Transformer 360,710 trained for comparison only). Confidence threshold **0.7** chosen on validation; below it the output is UNRECOGNIZED | `backend/models/labels.json`, `threshold.json`, `evaluation/results.md` |
| 5 Sentence | Accepted glosses accumulate (up to 30, undo and clear); a rule based step builds the English sentence (example from the running code: YESTERDAY I MARKET GO gives "I went to the market yesterday."). Confidence is **per sign only**, produced by the model at run time; there is no sentence confidence | `backend/nlp/gloss_to_text.py`, `live_service.py` |

### Text to Sign (steps 6 to 9)

| Step | Fact for the figure | Source |
|---|---|---|
| 6 Text to gloss | spaCy `en_core_web_sm` plus assumed rules (not validated by signers); non-manual markers reported as tags (negation, wh-question, yes-no-question); unknown words fingerspelled. Real outputs: Where is the hospital? gives **HOSPITAL WHERE**; Hello, how are you? gives **HELLO HOW-ARE-YOU**; I went to the market yesterday gives **YESTERDAY I MARKET GO**; I do not have a book gives I BOOK HAVE NOT (negation) | `backend/nlp/text_to_gloss.py`, live `POST /api/nlp/text-to-gloss` |
| 7 Mapping | Dictionary of **313 signs** (263 INCLUDE classes + 50 grammar words); **262 clips**; **51 glosses have no clip** (listed in `MISSING_SIGNS.md`); fingerspelling is implemented but **0 of 26** letter clips exist; a gloss without a clip is reported, never substituted | `gloss_dictionary.json`, `frontend/public/animations/`, `docs/MISSING_SIGNS.md` |
| 8 Avatar | Retargeting from landmarks at run time: two-bone IK for the arms, wrist from the palm, per-joint finger directions with joint limits, scaling by arm length. Crossfade 0.25 s default (0.15 to 0.3 s), 0.1 s between fingerspelled letters, rest pose at the start and end of every clip, adaptive smoothing inside a sign. **Face: neutral with blinking only**; no emotional or grammatical expression. Shoulders are not driven. Default avatar today: Microsoft Rocketbox Female_Adult_03 (MIT), a photographic low poly model; a stylized VRoid character is planned and **not delivered yet** | `AVATAR_REALISTIC.md`, `frontend/src/lib/avatar/` |
| 9 Interface | "You" and "System (Gloss)" bubbles in both directions; gloss chips with the current sign highlighted; avatar playback with play or pause, replay, speed 0.5x, 0.75x, 1x, 1.5x and a progress bar; camera panel with a landmark overlay toggle (hands and pose); Sign to Text side with each accepted sign and its confidence, the gloss so far, the English sentence and UNRECOGNIZED for low confidence signs | `INTERFACE_PHASE_D.md`, screenshots in `docs/screenshots/phase_d/` |

### Numbers that may appear in captions or the text

All on the authors' predefined split of INCLUDE v2 (3,121 training, 347 validation, 816 test samples; 262 classes), signer independence not verified.

| What | Value | Source |
|---|---|---|
| Models, validation macro-F1, mean ± SD over 3 seeds | CNN **0.9127 ± 0.0089**, BiGRU 0.8181 ± 0.0304, Transformer 0.6844 ± 0.0369 | `evaluation/face_results.md` |
| CNN seed 0, single test evaluation | top-1 0.9130, top-5 0.9902, macro-F1 0.9107 | `evaluation/results.md` |
| Threshold 0.7 on that test evaluation | coverage 0.8676, accuracy on answered 0.9548 (validation: coverage 0.8818, accuracy on answered 0.9608) | `evaluation/results.md` |
| Frame rate effect (validation, 3 seeds) | thinning validation sequences to the live 6.7 fps lowers macro-F1 from 0.9127 to 0.8812 on average | `docs/PROJECT_STATUS.md` (frame rate entry), `evaluation/FPS_EFFECT.md` |
| Frame rate augmentation (validation, 8 seeds per arm) | no clear effect: +0.34 points at 12.5 fps, +0.99 at 6.7 fps, both intervals include 0; not adopted | `evaluation/FPS_AUGMENT_8SEEDS.md` |
| Face block (validation, 3 seeds) | CNN +0.0067 macro-F1 (interval -0.0264 to +0.0398), no clear change; not adopted | `evaluation/face_results.md` |
| Browser path, CNN, accuracy at the validation-chosen threshold, 3 seeds | test corpus (312 videos): offline 0.85 ± 0.03, browser 16:9 0.84 ± 0.05, browser 4:3 0.71 ± 0.05; validation corpus (211 videos): 0.84 ± 0.04, 0.80 ± 0.04, 0.68 ± 0.06. The 4:3 rescale of y is needed (without it 0.06) | `evaluation/three_seed_results.md`, `BROWSER_PATH.md` |
| Sign segmentation, streams of 3 to 5 signs, test, 10 rest frames between signs | 316 of 322 signs split correctly (98.1 %), 247 recognized correctly (76.7 %), 22 accepted but wrong (6.8 %), 47 UNRECOGNIZED (14.6 %); whole sentence right in 28 of 80 streams. With natural margins only (no extra rest): 242 of 322 split correctly (75.2 %). The rest frames are synthetic | `evaluation/SEGMENTATION.md` |
| Continuous sentences of another corpus (ISL-CSLTR, 235 videos) | one segment found in 231 of 235 videos; **0 of 334** covered signs recognized; 0 of 99 answers correct | `evaluation/ISL_CSLRT_RESULTS.md` |
| English to gloss against the corpus glosses (101 sentences) | exact match 0.030, gloss word error rate 0.782, bag of gloss tokens F1 0.508, BLEU-4 2.5 | `evaluation/ISL_CSLRT_RESULTS.md` |
| Latency, development machine, no network | extraction 149 ms per frame (CPU delegate); model forward pass 13.1 ms; one whole sign over the WebSocket 33.6 ms (median) | `evaluation/LATENCY.md` |
| Avatar retargeting on the Rocketbox avatar (10 clips, 467 hand frames) | wrist position error 0.005 shoulder widths (legacy clip tracks 0.39); hand direction error 0.2 degrees (25.8); all 262 clips keep every finger joint inside its limits | `AVATAR_REALISTIC.md` |
| Avatar load and frame rate, real GPU Chrome, local server | Rocketbox 4.5 MB loads in 3.6 s (anime avatar 10.5 MB, 6.8 s); 118 to 120 frames per second while a sign plays on a 120 Hz display | `AVATAR_REALISTIC.md` |

## 2. Claims in the diagrams to remove or change

| # | Claim in the diagram | What is true | Change it to |
|---|---|---|---|
| 1 | BiGRU or Transformer classifies the sequence | The live classifier is the 1D CNN; BiGRU and Transformer were trained for comparison and are worse (validation macro-F1 0.8181 and 0.6844 against 0.9127) | "1D CNN classifier (262 classes)"; name BiGRU and Transformer only as compared baselines |
| 2 | Face mesh of 468 points concatenated into the landmark vector | The vector is 225 values (pose 33 and two hands of 21); 50 face points are sent and unused by the live model | "Pose (33) and hands (42) landmarks, 225 values per frame"; drop the face from the vector |
| 3 | Face landmarks capture expressions that change the meaning | No model reads the face; the face experiment showed no clear gain | Remove, or state as future work |
| 4 | Continuous sentence recognition | Sign by sign with pauses; on continuous sentence videos 0 of 334 covered signs were recognized | "Isolated sign recognition; a sentence is assembled from signs separated by pauses" |
| 5 | Confidence of the sentence (for example 92.4 percent) | Only a per sign confidence exists, produced by the model at run time; no sentence confidence | Show the confidence on each recognized sign only; remove it from the sentence box and from the Text to Sign panel (nothing is recognized in that direction) |
| 6 | Example WHERE HOSPITAL | The system produces HOSPITAL WHERE | Use HOSPITAL WHERE, or choose another example |
| 7 | Example HELLO YOU HOW | The system produces HELLO HOW-ARE-YOU (INCLUDE has "How are you" as one class) | HELLO HOW-ARE-YOU |
| 8 | Example YESTERDAY I MARKER GO, "I went to the marked yesterday." | MARKER is a typo for MARKET; GO is not a class of the recognizer, so this sequence cannot come out of Sign to Text; the Text to Sign direction gives YESTERDAY I MARKET GO but GO has no clip | Use "I went to the market yesterday" only in the Text to Sign figure, with GO marked as having no clip, or pick a sentence made of recognized classes |
| 9 | Frames captured at a fixed frame rate | The rate is whatever extraction reaches (6.7 fps measured); the buffer holds 60 landmark frames, not video and not a time window | "Landmark buffer (60 frames); rate set by the device" |
| 10 | Pre authored animation clips | The 262 clips are automatic retargets of one INCLUDE sample each; none is signer reviewed | "Clips retargeted from dataset samples (not signer reviewed)" |
| 11 | Every gloss maps to a clip or a fingerspelling sequence | 51 glosses have no clip and 0 of 26 letter clips exist; the system reports "no clip" | Show the "no clip" branch |
| 12 | Facial expressions on the avatar | Neutral face and blinking only; the clips carry no face data; questions and negation are a small rule based head movement | "Neutral face with blinking; non-manual markers as small head movements (rule based)" |
| 13 | Shoulder motion in the avatar | Shoulders (clavicles) are not driven | Remove shoulders from the list; keep arms, wrist, fingers |
| 14 | A realistic 3D avatar | Today it is a photographic low poly model (Rocketbox); the owner wants a stylized friendly character (VRoid), not yet delivered | Do not describe the avatar in the figure until the final model is in; then name it and its licence |
| 15 | Sign dictionary of the 262 recognizable signs equals the avatar vocabulary | The recognizer has 262 classes; the dictionary has 313 signs; 262 clips; the sets overlap but are not equal | Say "262 recognized classes" and "262 clips" separately |

What can stay as drawn: webcam to landmarks to normalization to a fixed length sequence; classifier with a confidence threshold and UNRECOGNIZED; gloss sequence to English by rules; English to gloss by rules with non-manual marker tags; gloss to clip lookup; playback on a 3D avatar with transitions; the "You" and "System (Gloss)" conversation view.

## 3. Not measured, do not put a number on it

- Signer independence of any result (no signer IDs exist in INCLUDE).
- Accuracy on real webcam takes of real users (the guided recording session exists; no results yet).
- Sentence level recognition, other than the 0 of 334 result above.
- Any quality score of the avatar's signs by a signer (no clip is reviewed).
- Frame rate and load time on a user's machine or network (only the development machine and a local server were measured).
