# Project status

## Phase E: architecture and figure facts (2026-11-11)

`docs/ARCHITECTURE.md` was rewritten to describe the real pipeline step by step (it still said BiGRU, Next 14 and a procedural avatar): Sign to Text steps 1 to 5 and Text to Sign steps 6 to 9 with the numbers read from the code and the evaluation files (225 values per frame, 32 frame sequences, 1D CNN with 262 classes, threshold 0.7, 6.7 fps measured, 60 frame landmark buffer, 313 dictionary signs, 262 clips, 51 glosses without a clip, 0 of 26 letter clips). New `docs/FIGURE_FACTS.md`: exact facts for the paper figures, the numbers that may appear in captions (each with its source file and the "authors' predefined split, signer independence not verified" label), 15 claims in the two diagrams to remove or change (BiGRU or Transformer as live model, the 468 point face mesh, sentence confidence, WHERE HOSPITAL and the other examples, fixed frame rate, authored clips, facial expressions, shoulders, realistic avatar, and more) and what was not measured. Nothing was retrained or re-measured; no test split use. The VRoid avatar is still to come, so the figure should not describe the avatar until it is final.

## Phase D: interface matched to step 9 of the diagram (2026-11-11)

Conversation tab: every message is a "You" bubble plus a "System (Gloss)" bubble with gloss chips, in both directions; the avatar panel has play or pause, replay, speed 0.5x, 0.75x, 1x, 1.5x and a progress bar; the sequence details highlight the sign now playing; a landmark overlay toggle (hands and pose) sits on the camera panels; the Sign to Text side shows each accepted sign with the model's real confidence, the gloss so far, the English sentence and UNRECOGNIZED for a low confidence sign. The surprised and sad face approximations were removed (neutral face and blinking only, on every avatar). The text "last ~2 seconds" was wrong and now describes the 60 frame buffer (about 9 s at the measured 6.7 fps). Tests per panel were added (vitest 221, pytest 430, tsc and eslint clean). Screenshots of both directions in real GPU Chrome with a validation video are in `docs/screenshots/phase_d/`. The VRoid avatar is still to come. The live model, splits and results are unchanged. Report: `docs/INTERFACE_PHASE_D.md`.

## Phase C: realistic avatar integration (2026-11-11)

The English to Sign stage now shows a realistic avatar (Microsoft Rocketbox Female_Adult_03, MIT licence) by default; the anime avatar stays behind `?avatar=legacy`. The retargeter was made independent of body proportions, with adaptive smoothing, a configurable 0.15 to 0.3 s crossfade, a neutral face with blinking only, and fingerspelling transitions (no FS letter clip exists yet). The model file stays git-ignored. The look does not match the stylized reference the owner sent; the owner decides the next avatar (options in `docs/AVATAR_REALISTIC.md`). The live model, the splits and all evaluation results are unchanged. Full report: `docs/AVATAR_REALISTIC.md`.

## Frame rate augmentation with 8 seeds per arm (2026-11-07)

Seeds 3 to 7 trained for both the baseline CNN and the `--fps-augment 6 12.5` CNN (same settings, `--no-test`; validation only, test split not read, disclosure list unchanged). With all 8 seeds the validation macro-F1 means are, baseline then augmented: 12.5 fps 0.9127 then 0.9161, 8 fps 0.8883 then 0.9020, 6.7 fps 0.8856 then 0.8955. The difference at 6.7 fps is +1.0 point (Welch 95 percent interval -0.7 to +2.7, paired -1.4 to +3.4), higher in 4 of 8 seeds: no clear effect. The earlier 3 seed impression (+1.4) was not confirmed. The augmented arm varies more between seeds (SD 0.018 against 0.013 at 6.7 fps; seed 5 stopped early at 0.863). Not adopted; no test evaluation. See `docs/evaluation/FPS_AUGMENT_8SEEDS.md`.

## Frame rate augmentation for the CNN (2026-11-07)

`training/augment.py` (`thin_to_rate`, `fps_augment`), `train --fps-augment LOW HIGH` (off by default, no random numbers drawn when off, so old runs stay reproducible; `tests/test_fps_augment.py`). CNN, 3 seeds, same settings as the baseline, `--fps-augment 6 12.5`, validation only (`--no-test`; test split not read, disclosure list unchanged). Validation macro-F1 mean, baseline then augmented: 12.5 fps 0.9127 then 0.9150, 8 fps 0.8792 then 0.9004, 6.7 fps 0.8812 then 0.8955. Per seed at 6.7 fps the change is +4.5, +1.7 and -1.9 points; no interval over the three seeds excludes zero, so there is no clear gain with three seeds although the mean favours augmentation. Not adopted into the live model and no test evaluation done. See `docs/evaluation/FPS_AUGMENT.md`.

## Frame rate effect on validation accuracy (2026-11-07)

Validation only (the test split was not read), no retraining, the three baseline CNNs (seeds 0 to 2). Sequences thinned from the training rate (12.5 fps: 25 fps videos, every second frame) to the live browser rate (6.7 fps) lose 3.1 points of validation macro-F1 on average (0.9127 to 0.8812; per seed 0.9039 to 0.8660, 0.9123 to 0.8789, 0.9217 to 0.8989; 95 percent interval over the three seeds -5.1 to -1.2 points). At 8 fps (GPU delegate rate) the loss is about the same. It is a simulation on stored landmarks that isolates the frame rate; see `docs/evaluation/FPS_EFFECT.md`. No test-split use, the disclosure list is unchanged.

## ISL-CSLTR continuous test, WLASL probe, Phase 5 estimate (2026-11-07)

On your approval: the ISL-CSLTR zip was read with byte ranges (directory and annotation files, 3.4 MB); it contains a sign gloss sequence for each of 101 sentences written by the corpus authors. The protocol was committed before any video was fetched (`docs/evaluation/ISL_CSLRT_PROTOCOL.md`); 235 videos (3.71 GB transferred, deleted after landmark extraction) went once through the live model and segmenter (`docs/evaluation/ISL_CSLRT_RESULTS.md`): one segment in 231 of 235 videos, 0 of 334 covered gloss tokens recognized, 0 of 99 answers right (the model answers a whole sentence with one class). **Test-split uses added to the disclosure list: the live CNN (seed 0) evaluated once on 235 ISL-CSLTR videos (external data, not an INCLUDE split).** English to gloss against the corpus glosses: exact match 0.030, word error rate 0.782 (convention differences, see the results file). WLASL: annotation file fetched (11.9 MB), 300 random links probed with headers only: 50.3 percent answer (44.7 to 56.0), see `docs/EXTRA_DATASETS.md`; no WLASL video was downloaded. Phase 5: `docs/evaluation/PIXEL_MODEL_ESTIMATE.md`, an estimate only: frozen pretrained encoder plus sequence model about 4 to 7 hours wall time (data transfer dominates), end to end fine tuning impractical on this CPU (27 to 54 hours per 20 epoch run); nothing was trained.

## Phase 4: extra datasets investigated, nothing downloaded (2026-11-07)

`docs/EXTRA_DATASETS.md`. **ISL-CSLTR**: CC BY 4.0, one 8.9 GB zip (the file server supports byte ranges), 700 videos of 100 spoken sentences, sentence level annotation only (no glosses), signer count inconsistent on the page (7 or 6), consent not stated; overlap with our 262 signs unknown until the CSV is read (the sentence list is not published on the page). Proposed use: a continuous sentence test set (segmentation, and gloss scores once a signer writes reference glosses in the Phase 3 format), test use only. **WLASL**: ASL, C-UDA 1.0 (academic and computational use only), 21,083 videos, 2,000 glosses, 119 signers, scraped from about 20 sites including YouTube; how many videos are still downloadable is not stated anywhere (a processed mirror has 11,980 samples, 57 percent, which is only a hint). Proposed: pretrain the CNN on WLASL landmarks and fine tune on INCLUDE, three seeds, validation decisions, one test evaluation of the final model. Waiting for approval of the next step; no model, data or evaluation changed.

## Phase 3: generation scoring and signer review (2026-11-07)

`backend/nlp/generation_metrics.py` and `score_generation.py`: corpus BLEU-4 (exp smoothing, several references), gloss exact match, word error rate and bag F1 for English to gloss, BLEU and exact match for gloss to English, with a reference file format a signer fills in (`docs/evaluation/generation_references_template.csv`, 13 sentences, no references: nothing is invented and an unfilled file is refused). No scores exist yet because no signer has written references. The **Signer review** tab (`ReviewPanel`, `backend/app/review.py`, `/api/review/*`) lets a signer rate each clip's clarity 1 to 5, mark it correct or wrong and comment; records are appended to `data/reviews/<ID>.jsonl` with the clip's SHA-256. It is the only writer of reviews and nothing in the code sets or infers a reviewed flag (tests check that clips and registry stay unchanged). No clip is signer reviewed. See `docs/GENERATION_AND_REVIEW.md`.

## Phase 2: mirroring, latency and frame rate, ISL alphabet (2026-11-06)

**Mirroring** (`training/augment.py`, `tests/test_mirror.py`): `mirror_features` makes the mirror image of a sign about the shoulder midpoint (x negated, pose landmark pairs and the two hand blocks swapped), the model of a left-handed signer; `AugmentConfig.p_mirror` (default 0, so earlier runs and their random stream are unchanged) and `train --augment --mirror P`. No model was trained with it (no retraining requested) and its effect on accuracy is not measured. **Latency and FPS** (`docs/evaluation/LATENCY.md`, tools in `tools/latency`): on this machine in headless Chrome the browser landmark extraction takes about 149 ms per frame (6.7 frames per second sustained; 124 ms with the GPU delegate requested), the WebSocket round trip is under 2 ms locally, a whole sign takes about 34 ms from message to prediction and the model forward pass is about 13 ms. The browser extraction is the bottleneck by far; the live rate is well below the stride 2 rate of the training features (not measured whether this costs accuracy). Validation sequences only, no test-split use. **ISL alphabet**: the Guided session has an "ISL alphabet" preset (`/api/record/plan?preset=alphabet`, FS-A to FS-Z). Fingerspelling of unknown words was already in the pipeline (text to gloss makes the letters, the avatar plays FS-<letter> clips only when every letter has one, otherwise the word is reported as missing); a pipeline test now covers both cases. No alphabet clips exist yet: 26 signs x 8 takes = 208 takes per signer to record. Unchecked: static letters may be rejected by the recorder's "no sign movement" check, which needs a recording to test.

## Phase 1: face landmarks block, validation comparison (2026-11-05)

Face points (50 of the 468 Holistic points: 10 eyebrow, 12 eye, 28 mouth) were re-extracted for all 4,284 INCLUDE v2 samples from 44 zips (28 read from `zips_keep`, 16 downloaded one at a time and deleted after use; `zips_keep` untouched). Every re-extracted body block equals the stored features (max difference 0) and the face was found in 99.96 percent of frames, so the face block (`data/processed/face_v1`, 150 values per frame, normalized like the body) is frame aligned with the existing features, which were not modified. Browser side: `toFrame` now also sends the 50 face points (`frontend/src/lib/faceIndices.ts`, same list as `backend/app/recognition/face.py`, checked by a test); the backend ignores them unless a model has `face: true`. CNN, BiGRU and Transformer were trained with the face, seeds 0, 1, 2, same settings as the three-seed baselines, validation only (`--no-test`). Result in `docs/evaluation/face_results.md`: no clear validation change for the CNN (+0.007 macro-F1) or BiGRU (+0.015); the Transformer is worse and unstable (0.46 against 0.68, seed 2 at 0.26). By the validation rule the face block is not adopted and the live model is unchanged. Test-split uses: none (the disclosure list is unchanged); the nine face models were not evaluated on test because they are not final models.

## Conversation module: vocabulary, preset, Signs I know, test sentences (2026-11-04)

No retraining and no evaluation. `backend/config/conversation_vocabulary.json` defines 40 conversation signs: 9 are INCLUDE classes the model already knows (I, YOU, HE, SHE, WE, GOOD, BAD, THANK-YOU, HELLO) and 31 must be recorded (DO, OK, SORRY and BYE are not even in the gloss dictionary yet). `docs/CONVERSATION_VOCABULARY.md` is generated by `tools/conversation_report.py`. The Guided session has a "Conversation vocabulary" preset (`/api/record/plan?preset=conversation`, 31 signs), Sign to English and Conversation have a searchable "Signs I know" panel (`/api/model/signs`, 262 classes), and English to Sign lists the 10 test sentences with gloss and missing signs. Recording need: 31 signs x 8 takes = 248 accepted takes per signer, 1240 for the 5 signer plan. OK is recorded although INCLUDE has "Alright": no signer has confirmed they are the same sign.

## Three-seed numbers in the paper and report, paper trimmed, deployment fixes (2026-11-04)

Paper: all three-seed cells and sentences are filled from `docs/evaluation/three_seed_results.md` (differences are taken seed by seed with a 95 percent t-interval over three differences; an interval that contains zero is written as no clear change). Findings: the augmentation lifts the CNN on the unrescaled 4:3 picture from 0.06 to 0.62 (change +0.57, interval +0.26 to +0.88) and shows no clear change anywhere else (offline, 16:9, rescaled 4:3, all three architectures); the 16:9 minus 4:3 gap does not change clearly. The paper body is 6 pages plus one page of references (cuts: related work merged, case study, limitations, ethics, protocol and several repeated sentences shortened, the bar figure that repeated Table II and the noise and dropout table removed, with the values kept in the text). The report is rebuilt without PENDING cells (52 pages). `backend/Dockerfile` now copies `backend/retarget`; a real `docker build` succeeded and the container reported healthy, loaded the 262-class model and answered a WebSocket prediction. `SIGNBRIDGE_UPSTREAM_URL` is documented in `docs/DEPLOYMENT_READINESS.md` and set in `docker-compose.yml`. `.gitattributes` keeps `scripts/hooks/*` on LF and the pre-commit hook is executable in the index.

## Paper additions: padding test, per-sign loss, calibration, pipeline figure, ethics (2026-11-03)

All analyses use validation data only (no new test-split use; the disclosure list is unchanged). Padding test (`tools/browser_path/padding_test.py`, 100 validation videos, Python MediaPipe, baseline CNN seed 0, threshold 0.7): native 16:9 0.77, 640x360 16:9 0.72, black 4:3 letterbox 0.59, 4:3 letterbox with edge-replicated bars 0.73, black 1:1 letterbox 0.61, 4:3 centre crop 0.68; black padding explains most of the residual 4:3 loss in this benchmark, the crop is confounded by signer size, a real 4:3 webcam has no bars and was not measured. Per-sign loss: Fish, Election, Sign, Sport lose most; vertical hand range does not explain it (Spearman -0.10, p 0.16). Calibration (211 validation videos): ECE 0.04 offline and 16:9, 0.07 in rescaled 4:3, 0.52 to 0.65 without the rescale. Paper Sections IV, V, VI, IX, abstract and conclusion updated, Ethics Statement and Code Availability added, 8 pages. The Word version of the paper and the report were not rebuilt.

## Three-seed results (2026-11-03)

All twelve additional models finished (seeds 1 and 2, baseline and augmented, CNN, BiGRU, Transformer). Light evaluations (four conditions, no sweeps) ran on the validation corpus (211 videos) and then once on the test corpus (312 videos) for each of the twelve models. Raw per-video results: `docs/evaluation/eval_{val,test}_s{1,2}.json`; aggregation (mean and sample SD over seeds 0 to 2, validation-chosen threshold per model): `docs/evaluation/three_seed_results.md`, `three_seed_per_seed.json` and `three_seed_summary.json` (the report's PENDING cells read the last one at the next rebuild; the report and the paper were not rebuilt or edited).

Test-split uses added to the disclosure list: (1) each of the twelve models, once, on the full 816-sample test split at the end of its training run (inside `metrics.json`); (2) each of the twelve models, once, on the 312-video browser-path test corpus (`eval_test_s1.json`, `eval_test_s2.json`). The seed-0 models were evaluated on that corpus earlier (`eval_test.json`). The paper's disclosure list and the report's must name these uses (paper Table of three-seed browser results: 312 videos, six seed-0 models and twelve further models).

Findings, authors' predefined split, signer independence not verified, three seeds only (the SD is a rough indication): the CNN is the best architecture; the augmentation does not clearly help in 16:9 and costs a few points of mean accuracy for the CNN (high spread between seeds); it removes most of the damage of an unrescaled 4:3 picture for the CNN (0.06 to 0.62); the 4:3 loss after the rescale remains for all models; the Transformer's validation-chosen threshold is 0.95 (no threshold reaches 95 percent accuracy on answered validation samples for the augmented Transformer), which lowers its thresholded accuracy.

## Paper corrections, larger signer sizes, framing guide (2026-11-02)

Paper (`paper/main.tex`, PDF and Word rebuilt): the direction of the picture aspect effect was backwards in Section IV and is fixed (in a 4:3 picture normalized vertical distances are smaller by 0.75, the rescale multiplies y by 4/3; Eq. 1 and Fig. 2 agree with that); the conclusion now compares like with like (0.82 to 0.07 on the same 100 test videos, 0.92 to 0.10 top-1); the residual 4:3 gap is stated as not explained by vertical scale, signer size or resolution, with black padding affecting MediaPipe as an untested hypothesis; a sentence compares Table I with the prior INCLUDE results read from the arXiv version of OpenHands (numbers marked for checking); related work gains OpenHands, ASL Citizen and the 2023 Kaggle competition (all marked [VERIFY] in `refs.bib`; for the Kaggle page only the title could be confirmed); the baseline input noise and the augmentation noise are distinguished; the paired test is named the exact McNemar test; the paper says why 262 of INCLUDE's 263 classes are used.

Signer sizes above the dataset range: validation videos were cropped toward the signer (75, 60 and 50 percent of the picture, median shoulder widths 0.175, 0.216 and 0.259). Accuracy fell to 0.30, 0.37 and 0.43 but a hand was found in only 63, 36 and 33 percent of frames (about 87 percent uncropped), because the crop cuts the signing space off, so size and lost hands cannot be separated and sizes above 0.15 remain untested (`docs/evaluation/BROWSER_PATH.md`, `framing_zoom_in.json`). Decision: the capture guide now sits inside the tested range, with the shoulders at about 14 percent of the picture width instead of 22 percent (`frontend/src/components/CameraFrame.tsx`); the warning below 0.10 is unchanged.

## Deployment augmentation, faster resampling, training checkpoints (2026-11-02)

Code for the augmented retraining (results still to come, nothing reported from it yet): `training/augment.py` has `DeployAugmentConfig` and `deploy_augment` (y scale 0.85 to 1.20 on 80 percent of samples, landmark noise with sigma up to 0.01 of the image size, hand dropout up to 0.2 per frame and hand); the y scale is exact and is tested against re-normalizing scaled raw landmarks. `training.train` and `training.compare_models` take a deploy-augment option. The CNN run with it finished (validation macro-F1 0.906, test top-1 0.906, top-5 0.988, macro-F1 0.910 on the authors' predefined split, one test evaluation); BiGRU and Transformer were still training.

`resample_sequence` is now vectorized (same values as the per column `np.interp` to 1e-6, about 30 times faster, covered by a test); the published baseline CNN still scores 0.9130 on the test split with it. That check re-ran the baseline CNN over the test split once, which is a reproduction and not a new result, and is to be disclosed with the other test uses.

Training checkpoints: the checkpoint option writes `checkpoint_last.pt` (model, optimizer, both random number generator states, best state, early stopping counter) and `checkpoint_best.pt` after every epoch, atomically; the resume option continues from `checkpoint_last.pt` and refuses a run whose settings differ (epochs may be raised). A split run (2 epochs, then resume to 4) ends with the same weights as a straight 4 epoch run (tested). Resuming a run that already finished runs the final evaluation again, including the test split, so do that only when the evaluation is wanted. The BiGRU and Transformer augmented runs started before this and have no checkpoints.

## Camera, framing guide, deployment preparation (2026-11-02)

Camera: 1280x720 is requested first with a fallback to any camera setting; the real resolution is shown and the picture box and overlay follow it. Framing: a dashed guide for head, shoulders and hands, and a warning when the smoothed shoulder width is below 0.10 of the picture width; the threshold comes from validation videos shrunk toward the centre (accuracy 0.83 to 0.89 at 0.10 and above, 0.71 at 0.08 to 0.10, about 0.55 below, 12 to 14 percent confident wrong answers; INCLUDE signers measure 0.12 to 0.15, larger sizes unmeasured), see `docs/evaluation/BROWSER_PATH.md`. No retraining; the augmentation proposal stays in that document for the retraining with self-recorded data.

Deployment prepared, nothing deployed: `docs/DEPLOYMENT.md` (Vercel for the web app, Hugging Face Spaces Docker for the API, weights, clips and avatar in a private Hugging Face dataset repository fetched at start or at build, never committed). New: `deploy/huggingface-space/`, `scripts/make_space.ps1`, `frontend/vercel.json`, `frontend/scripts/fetch-assets.mjs`, `frontend/.env.example`, footer with the INCLUDE attribution, CC BY-NC-SA 4.0 non-commercial notice, clips-not-signer-reviewed and research-prototype notices, `NEXT_PUBLIC_DISABLE_RECORDING` (hides the Record sign tab), `SIGNBRIDGE_RECORDING_ENABLED=false` (recorder endpoints answer 403), `SIGNBRIDGE_WS_CHECK_ORIGIN` and `SIGNBRIDGE_CORS_ORIGIN_REGEX` (WebSocket origin check, preview domains), optional `NEXT_PUBLIC_WS_URL`. The container was built and tested locally (about 1.6 GB on disk; health, CORS, `/ws/predict` with a correct prediction, foreign origin refused, recorder 403). Not tested: the download from a real private Hugging Face repository, the Hugging Face build, Vercel. The Mixamo terms are still unconfirmed, so the plan deploys without the GLB (built-in figure) until they are.

## Validation run for augmentation ranges (2026-11-02)

Authors' predefined split, signer independence not verified. The browser path benchmark was repeated on 100 validation videos (no retraining) and the landmarks were perturbed to see what the model tolerates. Validation gave the same ordering as test (offline 0.77, browser 16:9 0.75, browser 4:3 0.58, 4:3 without the rescale 0.03). The model is very sensitive to the vertical scale: 10 percent off costs 10 to 30 points, 25 percent leaves 0.2 to 0.3. Proposed ranges for a later training run: y scale 0.85 to 1.20, landmark noise up to 0.01, hand dropout up to 0.2. Augmentation will probably not close the remaining 4:3 gap (0.58 against 0.75 after an exact rescale); capture guidance and training on webcam takes are the more likely fixes. Details in `docs/evaluation/BROWSER_PATH.md`.

## Browser path benchmark on 100 test videos (2026-11-02)

Authors' predefined split, signer independence not verified. 100 INCLUDE test videos (one per class, seed 0) were run through real Chrome with the app's MediaPipe by frame stepping (not a looping fake camera, which drops frames at about 6 fps) in two framings, and compared with the offline path and with Python MediaPipe on the same frames. Full tables, method and limits are in `docs/evaluation/BROWSER_PATH.md`. Accuracy (answered correctly at threshold 0.7), wrong accepted, unrecognized: offline 0.82 / 0.03 / 0.15; browser 16:9 0.78 / 0.02 / 0.20 (not distinguishable from offline); browser 4:3 letterboxed 0.65 / 0.07 / 0.28 (clearly worse, paired p = 0.002). Without the y rescale added earlier today, 4:3 gives 0.07 with 29 percent confident wrong answers, so that change is what makes 4:3 usable at all. Resolution is not the cause (640x360 16:9 gives 0.80); a webcam-like 4:3 centre crop gives 0.76. Proposed, not done: aspect and scale augmentation, webcam takes in training, capture guidance. No retraining and no change to the model or threshold.

## Aspect ratio correction for webcam landmarks (2026-11-02)

The browser now rescales landmark y to a 16:9 reference before sending or recording (`toFrame(r, aspect)` in `frontend/src/lib/landmarks.ts`: factor (16/9) divided by the video aspect, so 4/3 for a 640x480 webcam; x and z unchanged, backend unchanged). Reason: MediaPipe y is a fraction of the image height, the model was trained on 16:9 INCLUDE videos, and the fake camera test gave wrong or missing signs on 4:3 input. The Landmark check file records `reference_aspect` and `video_aspect`, and `training.compare_landmarks` applies the same rescaling to the Python landmarks for files that carry the field (older files are compared as before). Tests: `landmarks.test.ts`, `landmarkCheck.test.ts`, `test_compare_landmarks.py`.

One fake camera re-run (the same INCLUDE test videos as a 640x480 letterboxed camera, headless Chrome with a low extraction rate, one run each): Hat is still correct (HAT 99.6 percent isolated, HAT in continuous mode). Doctor changed from a skirt sign to DOCTOR (95 percent) in continuous mode, but the isolated button still said unrecognized (best guess Brown 23 percent) and continuous mode also produced two SLOW detections. Yesterday changed from a wrong sign (THEY) to unrecognized (best guess Cell phone 56 percent, below the 0.7 threshold). So the change removed the confident wrong answers in this test but did not make recognition reliable. This is three videos on one fake camera setup, not a measurement; real webcam takes from real signers (the guided recordings) are the test that counts. It is a reasoned change of the live input, not a retrained model, and no number in `docs/evaluation` is affected. Recordings made before this change carry uncorrected y and should be re-recorded or scaled before they are mixed with new ones.

## Fake camera end-to-end test and avatar animation polish (2026-11-02)

**End-to-end test with a fake camera.** Real Chrome (Playwright) with its fake media stream device and fake video capture file switches played INCLUDE test videos (Doctor, Yesterday, Hat from `zips_keep`, converted to 640x480 .y4m with OpenCV because ffmpeg is not installed; files lived outside `data/` and are not in git). The app on 3110 and 8110 ran unchanged. What worked: the camera starts, MediaPipe runs in the browser, the landmark overlay is drawn, isolated and continuous recognition run, Conversation mode shows a signed bubble and a typed message that the avatar signs, and the guided session records takes with signer ID TEST (a take with only 18 frames was correctly rejected with its reason). What did not work well: with the 4:3 fake camera, Doctor was read as a skirt sign and Yesterday as THEY, only Hat was right. Python MediaPipe on the same 4:3 frames fails in the same way, while 16:9 frames resized from the original video are recognised, so the cause is the framing and aspect ratio of the input, not a difference between the browser and Python MediaPipe. A y scale correction of 16/9 divided by the camera aspect is the leading candidate and helped in one Python test, but it is not implemented or verified, so no model or preprocessing rule was changed. HELLO and THANK-YOU videos were not in `zips_keep`. The TEST takes were deleted (`data/recorded` is empty again and nothing was added to training).

**Avatar animation.** `frontend/src/lib/avatar/idle.ts` is a presentation layer between the player and the skeleton. Clips are not edited. It adds a very small breathing, weight shift and head drift; relaxes an arm that hangs at rest (slight angle out, elbow bend, softly curled and fanned fingers) and fades that out fully as soon as the arm is lifted for a sign; and smooths the final pose (slerp for body bones, frame rate independent, time constant 0.07 s) so nothing snaps at the start of a sentence, between clips or at the end. Blends between clips are now eased (smoothstep) and use quaternion slerp, transition 0.25 s instead of 0.2 s linear. Scene: three point lighting, soft shadow settings, a gradient backdrop, camera framed on the upper body, softer satin material. Limits: this is a mannequin model, the face is not animated, none of the clips is signer reviewed, and the relaxed hand values are a visual choice, not data. Tests: `idle.test.ts` (9 tests).

## Signer roles fixed; smoke test recordings not found (2026-11-02)

Signer roles for the self-recorded data, decided by the project owner and fixed before any recording was used: training S01, S02, S03; validation S04; test S05. Recorded in `backend/config/signer_roles.json` (read by `training/make_combined_manifest.py`, which now refuses a different test or validation signer on the command line and refuses a recorded signer without a role) and in `docs/TRAINING_PLAN_SELF_RECORDED.md` (section 5). This is the "minimum meaningful" level of the plan: 5 signers, one unseen test person. Signer IDs are stored in upper case, so typing s01 saves S01. The validation and test signers are not to be changed after a result has been seen; more training signers may be added to the file.

Smoke test of signer s01: the message listed no outcome (the template text "[what worked / problems]" was still in it), and no recordings could be found: `data/recorded/` does not exist in this project and a search of the Downloads folder found no folder named S01. The recorder writes to `<project>/data/recorded/<SIGNER>/<SIGN>/`, so the takes were either rejected (the screen then lists the reasons), made with another copy of the app, or never saved. Nothing could be fixed without the symptoms. What to send: what you saw on screen (an error, a rejected take with its reasons, or a saved message), and whether the backend was running from this folder.

## Guided recording session and the training plan for self-recorded signs (2026-11-02)

Done (nothing trained, no self-recorded data exists yet):
- Record sign tab, Guided session: signer ID, takes per sign, list of signs (the 50 grammar words preloaded, WHERE, GO, LIKE, NOT, HELP, WHAT, YES, NO first, from the new `GET /api/record/plan`). One sign at a time with "Take k of N", progress bar, skip and previous, stop; only accepted takes count; rejected takes show their reasons and are not stored; starting again with the same signer ID resumes (`GET /api/record/takes`). Takes are saved as landmarks only under `data/recorded/<SIGNER>/<GLOSS>/` (no clip is written in sessions). `POST /api/record/sign` gained `signer_id` and `make_clip`, and a new quality rule: the live segmenter must find a sign in the take (a take with the hands resting the whole time is rejected as "No sign movement"). Pure session logic in `frontend/src/lib/recordSession.ts`.
- `training/make_combined_manifest.py`: builds a combined INCLUDE plus self-recorded manifest in a NEW folder with a signer-level split for the recorded part (test signer(s) and validation signer(s) are whole people; the builder fails if a signer would land in two splits), drops frames without a pose, cuts each take to the sign with the live segmenter, labels recorded INCLUDE glosses with the INCLUDE class name, leaves out classes with fewer than 5 training takes, never overwrites and never changes sources.
- `docs/TRAINING_PLAN_SELF_RECORDED.md`: collection rules, pre-processing, split, training recipe, the five result tables to report, sample size reasoning, risks and the commands.
- Tests with synthetic landmarks: a whole guided session through the real API (2 signers, 3 glosses, 4 accepted takes each, one deliberately bad take per gloss: 24 files in the right folders, rejected takes never stored or counted), signer folder layout, resume counts, bad signer IDs, the no-movement rule, the session state machine (resume, skip, back, completion), and the manifest builder (signer-disjoint splits, labels, trimming, refusals, sources untouched). Checked in the browser against the backend: the session setup lists the 50 signs in order, validates the signer ID, starts, shows WHERE take 1 of 3, skip goes to GO and back returns; Record is disabled without a camera. A real take through the camera was not tried (browser pane blocks it).

## Conversation mode, gloss to English quality, usability, checks (2026-11-02)

Done in this phase (step 1, continuous signing, is in the entry below this one):
- Conversation tab (the new default; the other four tabs are unchanged): chat log for both directions on one screen. Signed sentences from continuous recognition are sent as messages (button, key S, or automatically after 3 s of rest); typed messages go through text to gloss, the avatar signs them, and the chat shows the gloss and a line such as "Signed 3 of 4. No clip for: GO." Shared code: `lib/avatar/pipeline.ts` (text to clips), `lib/conversation.ts`, `components/useContinuousSigning.ts`. Checked in the browser against the real backend: both typed messages appeared with the right gloss lines and the avatar played HOSPITAL; the camera path (signing into a message) was not tried because the browser pane blocks the camera.
- Gloss to English: 30 required gloss sequences plus 10 extra, all tested (`backend/tests/test_gloss_to_text_quality.py`). The first run exposed real bugs, now fixed in `nlp/gloss_to_text.py`: "I were sick" (was/were by subject), future copula ("She will be happy tomorrow"), day and part-of-day phrases ("on Monday", "in the morning", "at night"), possessive noun phrases ("My brother is a doctor"), greeting plus name ("Hello, doctor"), motion verbs before any noun ("I go to the doctor"), do support in questions ("What do you want?", "Where did you go yesterday?"), "Why are you happy?". Note: the recognizer can only output the 262 INCLUDE glosses, which contain no verbs, question words or NOT; sentences with those only come from text to gloss, and the first 21 test sequences use only glosses the recognizer can produce.
- Usability: shortcuts R record, P play or pause, A replay, U undo, C clear, S send (never while typing, never with Ctrl, Alt or Meta; `lib/shortcuts.ts`); a page banner when the backend is unreachable and clearer messages in the panels; touch targets of at least 44 px and 16 px fields below 640 px width. Measured at 375 px width in the browser: no horizontal overflow on any of the five tabs and no control smaller than 43 px.
- Checks (`scripts\test.ps1` and a separate pytest run): backend pytest 329 passed, `tsc` clean, `eslint` clean, vitest 78 passed, `next build` ok.

Things to know:
- The four AI instruction files (`CLAUDE.md`, `AGENT.md`, `.windsurfrules`, `.github/copilot-instructions.md`) were overwritten again with the Jetro text when this session started (the Jetro VS Code extension rewrites them on every session start; its `.jetro/` folder is in the repository root and git-ignored). I restored them from git. They will be overwritten again unless the Jetro extension is turned off for this folder.
- Other projects now run servers on ports 3000 and 8000 on this machine (`C:\VSPL\...`, `C:\VSPL_MM\...`). This session used ports 3110 (web) and 8110 (API) instead; `scripts\serve.ps1 -ApiPort 8110 -WebPort 3110` does the same. Earlier in this session some commands stopped whatever process was listening on 3000 and 8000 at that moment; those ports were SignBridge's at the time of the earlier turns, but this turn one such command ran after other projects' servers may already have been there, so a process of another project may have been stopped. Nothing in this repository depends on it, and I stopped using port based stops.
- Fixed an old corrupted path in this log (a backspace character in the Blender path).

## Continuous signing, part 1 (2026-10-31)

`/ws/predict` has a continuous mode: the client streams landmark frames (`frames`), the server segments the stream into signs from hand motion and rest pose (`backend/app/recognition/segmenter.py`), classifies every finished sign with the live threshold, and returns `sign` events plus a `stream` status with the running gloss sequence and the English sentence; `undo`, `reset` and `flush` messages exist. The Sign to English tab has a Continuous signing switch with the running glosses, the English sentence, Undo last sign and Clear. Numbers (authors' predefined split, signer independence not verified; tuned on validation, test run once): streams of 3 to 5 real INCLUDE samples with 10 extra rest frames between signs: 316 of 322 test signs split correctly (98.1%), 247 recognized correctly (76.7%), 22 accepted but wrong (6.8%), 47 unrecognized (14.6%), 28 of 80 whole sentences exactly right. With only the samples' natural short rest margins, 24 percent of the test signs are merged or fragmented (signs without a pause cannot be separated). Full table and caveats (the rest frames are synthetic, no real webcam stream): `docs/evaluation/SEGMENTATION.md`. Note on CLAUDE.md rules: the test split was used a second time for this system level check (no tuning on it, one run); the model itself was not re-evaluated for selection.

## Leftover "no redistribution" wording updated (2026-10-31)

The licence text that the tools write into generated material now follows the CC BY-NC-SA 4.0 decision: `retarget/make_vocabulary.py` and `make_clip.py` (clip and registry licence), `training/include_stream.py` (dataset_info text for future runs), the compare report (`training/compare_models.py`, `docs/evaluation/results.md` regenerated from the saved metrics, no model re-evaluated), `docs/MODEL_TRAINING.md`, `docs/DATASET_GUIDE.md`, `docs/evaluation/DATASET_QUALITY_AUDIT.md`. Existing material was updated in place: the licence string of all 262 records in `sign_registry.json` and of all 262 local clip files. Deliberately not changed: the `license` text inside `data/processed/*/dataset_info.json` and the `metrics.json` files (they are data and run artifacts; the rule is never to overwrite `data/processed`), historical entries in this log, and the "not redistributed" notes for your own self-recorded takes and for the Mixamo model, which are different material. Backend pytest still passes. These edits are uncommitted.

## Licence handling changed to follow CC BY-NC-SA 4.0 (2026-10-31)

Decision from the project owner: the repository stays public, the git history is left as is, and INCLUDE-derived material is handled under the stricter licence, CC BY-NC-SA 4.0 (non-commercial, attribution, share alike), while the CC BY 4.0 vs CC BY-NC-SA 4.0 conflict stays documented as unresolved. Done: `DATA_NOTICE.md` (citation of the paper and Zenodo record 4010759, what is derived, what is kept out of git, Mixamo not included, the MIT licence covers code only); README section "Data and licences"; the sharing rule in `CLAUDE.md`, `AGENT.md`, `.windsurfrules` and `.github/copilot-instructions.md` now reads "INCLUDE-derived material may only be shared non-commercially under CC BY-NC-SA 4.0 with attribution; keep data/, backend/models/ and clips out of git anyway". Checked: no commit in any ref ever tracked `frontend/public/avatar/`, `tools/avatar/source/`, or any `.glb`, `.fbx`, `.gltf` or `.blend` file, and no blob over 400 KB exists in history. What the history does contain that is INCLUDE-derived: the 11 early clips (still in `5450bb8`, untracked since `b5ae738`) and statistics under `docs/evaluation/`. Still saying "no redistribution" and not yet updated (they sit in files with other uncommitted changes): the licence strings written into `sign_registry.json` and generated clips by `retarget/make_vocabulary.py` and `retarget/promote.py`, `docs/MODEL_TRAINING.md`, `docs/DATASET_GUIDE.md`, `docs/evaluation/results.md`, `docs/evaluation/DATASET_QUALITY_AUDIT.md`, and the `license` text in `data/processed/*/dataset_info.json`.

## Recordings request with nothing to promote (2026-10-31 12:00)

The message listed no signs (template text) and there are no takes: no `data/recorded` folder, no `/api/record/sign` request in the backend log, no landmark check downloads. Nothing was promoted. The three example sentences were rerun against the current 262 clips (results in `docs/MISSING_SIGNS.md`): missing glosses WHERE, GO, LIKE and NOT. Checks after this: `tsc` clean, `eslint` clean, vitest 67 passed, `next build` ok, backend pytest 277 passed; both servers stopped. Note: the project `CLAUDE.md` was replaced on disk by a different tool's generated instructions (about a "Jetro" canvas assistant); I did not follow or edit it because it has nothing to do with this project.

## Landmark check: browser versus Python MediaPipe (2026-10-31 11:00)

Why: the model was trained on landmarks that Python MediaPipe extracted from INCLUDE videos (about 1080p, recorded by the authors), while the live app uses the WebAssembly build with CPU inference on a 640x480 webcam image. The recorder stores landmarks only, so the same take could not be run through Python MediaPipe. New tab "Landmark check": a 3-2-1 countdown, then a 4 second MediaRecorder video of the camera and, at the same time, the landmarks the browser extracts, each with its time in the video. Both are offered as downloads (video and `.landmarks.json`); nothing is uploaded and no server call is made. `python -m training.compare_landmarks --video <file> --landmarks <file>` (from `backend/`) then runs Python MediaPipe Holistic on the video with the training options, pairs frames by time, normalizes both sets with the same `normalize_frame`, and reports: distance between the two landmark sets in shoulder widths (33 pose points, arms from shoulder to wrist, each hand: median, mean, p95), how often each side detected the pose and each hand (both, browser only, Python only, neither), the browser extraction rate, and the model's top 3 predictions from each landmark set. It also prints a scale: a hand is about 0.4 to 0.5 shoulder widths across, so 0.05 or less is small and above 0.15 large (rule of thumb of mine, not a validated threshold).

Checked without a camera: 6 unit tests for pairing, distance (a known shift gives exactly the expected value), detection counting and file errors; 4 frontend tests for the file builder; and an end to end run on a real INCLUDE video (Colours/Pink, 70 frames): the Python side extracted it, I built a stand-in "browser" file from the same landmarks with added noise (0.003 image units), and the tool paired 47 frames, reported arm distance 0.051 and hand distances 0.046 to 0.082 shoulder widths, full detection agreement, and the model predicted Pink (0.897) from the stand-in set. This shows the tool works; it says nothing yet about the real browser, because the browser pane blocks the camera and no real webcam take exists. The extracted trial video was deleted.

How to use it: open Landmark check, start the camera, sign one sign you know, Record, download both files, run the printed command, and send me the report. Decide about the model only after that: if the arms and hands differ by more than about 0.15 shoulder widths, or the browser misses hands Python finds, the fix is probably in extraction (resolution, smoothing, camera framing), not in the classifier.

## Keeper stopped (2026-10-31)

On your instruction the zip keeper (PID 30504, `zips_keep/keep2.ps1`) was stopped. All 28 archives it protected are complete in `zips_keep` (28 `.zip` files, no `.part`). The webcam test results you sent still had the template placeholders unfilled, so nothing was fixed or compared yet.

## Final report: steps 3 to 7 (2026-10-31 09:30)

Step 3, training (v2, 262 classes, train 3,121 / val 347 / test 816). CNN, BiGRU and Transformer were trained with identical settings (60 epochs maximum, patience 10, `max_gap` 3, lr 0.001, hidden 128, 2 layers, dropout 0.3, batch 16, seed 0, no augmentation). The test split was evaluated once per model. Test top-1 / top-5 / macro F1: CNN 0.9130 / 0.9902 / 0.9107 (best by validation macro F1 0.9039), BiGRU 0.7929 / 0.9730 / 0.7869, Transformer 0.7328 / 0.9596 / 0.7100. Full tables, per class accuracy, top confusions, accuracy versus coverage and confusion matrices (CSV): `docs/evaluation/results.md`, labelled "authors' predefined split, signer independence not verified". Live threshold 0.7: chosen on validation (lowest value on the coverage grid with at least 95 percent accuracy on answered samples; the first attempt with 90 percent selected 0.0, which rejects nothing, so I used the stricter target before looking at any test number); test coverage 0.8676 and accuracy on answered 0.9548, read from the existing single test evaluation. Weights: `data/models_v2/` and `backend/models/` (git-ignored).

Step 4, live recognition: done (see the entry below). Real model check: 80 real test samples, rebuilt into raw landmark frames and sent through `/ws/predict`, gave the same label and confidence as the offline model for 80 of 80 (within 1e-4); 70 of 80 were answered at threshold 0.7, 69 of those correct; random noise frames are rejected as unusable; a browser page connected to the socket with synthetic frames and got `ready` then a prediction. Not tested: a real webcam.

Step 5, clips: `retarget.make_vocabulary --all-include --registry` built 262 clips (one per INCLUDE class that appears in the gloss dictionary; sample with the fewest frames without a hand, taken from the v2 manifest; 139 have no frame without a hand, the worst has 6 of 23), all `not_signer_reviewed`, registered as `clip_unreviewed`. Glosses without a clip (51): SECOND-NUMBER (no data) and 50 grammar words; list in `docs/MISSING_SIGNS.md`. The clips are git-ignored and docker-ignored (no redistribution).

Step 6, checks (final run): `tsc` clean, `eslint` clean, vitest 63 passed, `next build` ok, backend pytest 271 passed. Production backend and frontend were started and used in the browser: console had no errors from the page; English to Sign with "Hello, thank you doctor. I went to the hospital yesterday" and "I do not like the hospital" showed gloss, clips, "no clip for GO", the negation marker note; the Record tab and Sign to English tab render; both servers were then stopped. Camera flows (recorder, live recognition) were not run because the browser pane blocks the camera.

Step 7: README rewritten (setup, production run, structure, features, results, limitations), `docs/MODEL_TRAINING.md` rewritten (it still said no model existed), `docs/MISSING_SIGNS.md` and `scripts/serve.ps1` added, `scripts/dev.ps1` now uses `127.0.0.1` for the API. Older documents in `docs/` such as `PROJECT_REPORT.md` may predate the model.

Housekeeping: `zips_keep` holds all 28 affected archives (size equal to the Zenodo record, central directory readable). The keeper (PID 30504) is still running and can be stopped; the watchdog finished by itself after the clean exit. An empty folder `backend/models;C` (from an old quoting mistake) and my scratch logs in the repository root were removed.

## Step 2 done: data complete, audit PASS (2026-10-31 08:00)

The supplement run finished cleanly (v2 manifest: 4,284 samples). It was not clean all the way: after the machine slept from 01:04 to 07:01 the downloads of People_5of5 and Seasons_1of1 failed with DNS errors, the run exited, and the watchdog relaunched it at 07:18 (restart 1 of 5, logged above); the relaunch used the new resumable downloader and continued from the partial files (1.1 GB each) instead of starting over. 28 of 28 zips have a completion record. `zips_keep` holds 26 of the 28 archives; the other two, Animals_1of2 and Colours_1of2, are being re-fetched there (`refetch.py`, resumable, log `data/raw/include/refetch.log`). These two were not processed again on purpose: their completion records and feature files from the first run are already in the v2 manifest, and processing them a second time would duplicate samples; the re-fetch only restores the archive copies. The audit was rerun with both part folders and result is PASS with one documented exception: 4,284 of 4,292 listed videos processed, the 8 missing ones (class `Second (Number)`) do not exist in the released archives. 262 classes. Report: `docs/evaluation/DATASET_QUALITY_AUDIT.md`; the previous audit (FAIL) is in `docs/evaluation/archive_before_v2_full/`.

## Download resume fix (2026-10-30 23:50)

Measured while polling: the run's downloader restarted a zip from byte 0 after every dropped connection (it opened the `.part` file with `wb`), so each "peer closed connection" threw away the partial file: four drops so far wasted about 1.7 GB (184 MB, 403 MB, 37 MB, 1,069 MB) of the 15 GB downloaded. `training/include_stream.py::download` now resumes with an HTTP Range request (checked live: Zenodo answers 206 with `Content-Range`), falls back to a full restart if a server ignores Range, keeps whole 64 KiB chunks, checks the final size, and allows 6 attempts instead of 3. Four tests cover resume, a server without Range, a `.part` left by an earlier run, and the size check. The running process (PID 42512) already loaded the old code and was not touched; the fix applies to any run the watchdog relaunches and to the planned re-fetch of Animals_1of2 and Colours_1of2.

## Supplement watchdog (started 2026-10-30 23:15)

`tools/supplement_watchdog.py` watches the run (PID 42512) by process id only; it never signals, stops or edits that process or the keeper (PID 30504), and a test checks its source has no kill calls. If the run exits cleanly (its log ends with the `v2 manifest:` line) it does nothing. If it exits with an error it waits 2 minutes, waits until zenodo.org is reachable (checks every 30 s, gives up after 60 min), then relaunches the exact same command (it skips zips that already have a record), at most 5 times; each restart or give up is appended below with the time and the reason. The relaunched run writes `data/raw/include/supplement_watchdog_restartN.log` (and `.err`); the watchdog's own output is `supplement_watchdog.out.log`. The relaunch uses the project venv python directly (the original run went through the venv launcher to the same interpreter, with the same arguments and `OMP_NUM_THREADS=1`). If the watchdog itself dies, nothing restarts the run.

<!-- watchdog-log -->
- 2026-10-31 07:18 restart 1 of 5: run 42512 exited with an error (RuntimeError: could not download People_5of5.zip); network reachable after 120 s; relaunched as PID 3404 (log supplement_watchdog_restart1.log).

## Why the supplement run has a new PID (checked 2026-10-30 23:05)

What happened: the first run (PID 31976, started 20:02:48) crashed. Around 21:33 to 21:37 the network dropped while it prefetched Electronics_1of2 and Electronics_2of2 (log: connection closed by peer, then `getaddrinfo failed`, three attempts each). The prefetch threads raised `RuntimeError: could not download Electronics_1of2.zip`, but the main loop only reaches that result after finishing the zips before it, so it kept working until Home_1of4 finished downloading at 22:14 and then died with the traceback (`supplement.log.err`). I found it gone at 22:18, reported it, and asked. On your reply "Restart run" I started a new run (launcher PID 26108, python PID 42512) at 22:19 with the same arguments; nobody and nothing else restarted it. Its logs are `data/raw/include/supplement_resume.log` and `.err`; the first run's logs are unchanged. Lesson: one failed prefetch aborts the whole run, so a network drop costs a restart (the run resumes by skipping zips that already have a record).

Checks on the 14 zips processed so far (9 by the first run, 5 by the restart):
- No zip was processed twice: 14 distinct completion records; 297 recovered videos, no member path appears twice, no feature file name appears twice, none of the 297 is already in the v1 records, and every referenced `.npy` exists in `include_v2` (297 files, 297 references).
- Electronics_1of2 and 2of2 were downloaded again from byte 0 after the restart (their earlier partial files were overwritten); they are processed once.
- `zips_keep` caught every zip processed after the second keeper started (12 of 12: Animals_2of2, Clothes_1of2 and 2of2, Colours_2of2, Days_and_Time 1 to 3, Electronics 1 and 2, Home 1 to 3); the in progress Home_4of4 and Jobs_1of2 are linked as `.part`. The two known losses are unchanged: Animals_1of2 and Colours_1of2 were processed before the second keeper existed, their records are kept, their zips are gone and must be re-fetched after the run. PID 30504 (keeper) ran through the restart without being touched.

## Step 4 code done: live recognition over WebSocket (2026-10-30 22:50)

`/ws/predict` now recognizes isolated signs when a trained model is present (`models/isl_model.pt` and `labels.json`); without one it still sends `model_not_trained` and closes, and never produces a prediction. Protocol: the server sends `ready` (classes, architecture, threshold and its source); the client sends `{"type":"predict","frames":[...],"commit":true}` with the landmark buffer (no video) and gets `prediction` (label or UNRECOGNIZED, gloss, confidence, alternatives, the gloss sequence so far and the English sentence from `nlp.gloss_to_text`), or `{"type":"reset"}`. Preprocessing is the training path: `normalize_frame` per frame, frames without a usable pose dropped, then `prepare_sequence` with the model's own `seq_len` and `max_gap`; a test compares the live probabilities with a manual run of that path to 1e-6 and checks the trainer's `SequenceStore` produces identical inputs. The threshold comes from `models/threshold.json` (written by `training.calibrate` on the validation split) or the default `SIGNBRIDGE_MIN_CONFIDENCE`. The Sign to English tab has a Recognize sign button, a Clear sentence button and shows Unrecognized below the threshold. Tests with tiny synthetic models only (mechanics); no real model exists yet. Also added: `training.calibrate`, a richer `training.compare_models` (per class accuracy, confusion CSVs, accuracy versus coverage for every model, label), and `retarget.make_vocabulary --all-include --registry`. INCLUDE-derived clips are now git-ignored and docker-ignored (no redistribution).

## Step 1 done: pilot finished, settings chosen (2026-10-30 22:30)

The pilot table (8 runs, validation only) is saved in `docs/evaluation/pilot/README.md` with one JSON per run. Settings for the real v2 training: 1D CNN, up to 40 epochs, patience 8, hand gap interpolation of 3 frames (`max_gap=3`), lr 0.001, hidden 128, 2 layers, dropout 0.3, batch 16, sequence length 32, seed 0. Augmentation was not separable from noise in the pilot (0.886 against 0.883 top-1); it is not used for the main CNN run. In the end all three models, CNN included, were trained with the same budget (60 epochs, patience 10, `max_gap` 3, seed 0, same split), so there is no difference in settings between them.

## Supplement run stopped (found 2026-10-30 22:18)

PID 31976 is no longer running. It aborted around 22:14 with `RuntimeError: could not download Electronics_1of2.zip` after three failed attempts (connection closed, then `getaddrinfo failed`, a network or DNS outage at that time; zenodo.org is reachable again now). 9 of 28 affected zips are complete (Animals, Clothes, Colours, Days_and_Time). Electronics_1of2 and Electronics_2of2 are partial downloads (193 MB and 185 MB kept as `.part`); Home_1of4.zip finished downloading (1.25 GB, kept in `zips_keep`) but was not processed. The run skips zips that already have a record, so a restart resumes at Electronics. Restarted at 22:20 on your approval (new PIDs 26108 launcher and 42512 python; logs `data/raw/include/supplement_resume.log` and `.err`, the old logs are kept). It reported 19 zips to go. The restarted download began Electronics again from byte 0 (the partial files were reused as the target and overwritten). Animals_1of2 and Colours_1of2 still need a re-fetch after the run.

Pilot results (validation only): see `docs/evaluation/pilot/README.md`.

## Performance diagnosis and fixes (2026-10-30 22:30)

All numbers were measured in the Browser pane (Chrome, Intel UHD Graphics) on the development machine while the pilot training and the supplement run were active. They are single measurements, not averages.

Findings, before the fixes:
- MediaPipe first frame: 28.7 s, 29.6 s and over 45 s (three runs) with the default GPU delegate; the page was frozen meanwhile. `initialize()` alone took 0.6 to 0.8 s. With `useCpuInference: true` the first frame took 0.83 s and later frames about 50 ms (measured on an empty frame, so a frame with a person in view may cost more; the camera is blocked in the Browser pane, so per frame cost with a person was not measured).
- Downloads are not the problem: MediaPipe files 23 MB in about 1 s locally, signer.glb 1.7 MB in 0.1 s. Files were served with `max-age=0` (revalidated on every load).
- First text to gloss call after backend start: 4.5 s (spaCy loaded on the first request). Warm: about 10 ms in process.
- `/api/avatar/plan` 290 ms and `/api/avatar/registry` 500 ms through `localhost` (clips re-read and validated on every call; plus a one time 330 ms IPv6 fallback for `localhost` in Chrome, 210 ms per request in curl).
- Dev server: first request 4.9 s (cold compile), 24 requests and 3.7 MB of JavaScript on load; production build: 9 requests, 0.5 MB, page load 251 ms against 876 ms (dev, warm).
- Machine: 16 GB RAM with 330 to 670 MB free and about 31 GB of page file in use (200 to 700 page faults per second); the large users are Claude, Chrome, Edge and the Antigravity IDE (1 to 1.4 GB each). The pilot training uses about 200% of one core (2 threads) and about 210 to 300 MB; the supplement run is idle most of the time (download bound, about 1 MB resident). Together they use about 13% of the 16 core CPU, so they are not the main cause. A `WmiPrvSE` process uses about 180% of a core continuously and is not from this project.

Changes: CPU inference by default plus a warm-up frame and loading phases ("Loading MediaPipe script", "Initializing", "Preparing the pose and hand models"), model loaded after first paint so Start camera is instant (`NEXT_PUBLIC_MEDIAPIPE_DELEGATE=gpu` restores the GPU delegate); cache headers for `/mediapipe` and `/avatar` (one day); API default `http://127.0.0.1:8000`; spaCy preloaded at backend start (`SIGNBRIDGE_PRELOAD_NLP`); animation list cached until a clip file changes; English to sign shows what it is doing (text to gloss, clip lookup, clip loading). The GLB was not compressed: it loads in about 0.1 s, so the saving is not worth a new decoder dependency.

After (production build, `next build` then `next start`): MediaPipe model ready 1.3 s after page load (was about 29 s on the first frame); English tab to avatar ready 0.76 s; Translate to gloss shown 56 ms; Play to first clip 26 ms; first text to gloss after backend start 245 ms (was 4506 ms; the backend now needs about 13 s to start instead); plan 20 ms warm. Dev mode with the same code: avatar ready 0.78 s, gloss 86 ms, first clip 26 ms, but 4.9 s cold start and larger downloads. Use `npm run build` and `npm start` for normal use.

Pose overlay: the old overlay drew 33 small 3 px dots, so only the face points and hands stood out. It now draws the shoulder, arm and torso bones and the joints for visible landmarks only, and a line under the camera says what the pose tracker sees ("Body pose detected (n of 33 landmarks visible)", or what to adjust: step back, shoulders not visible). Whether your webcam image produces pose landmarks could not be tested here (camera blocked in the Browser pane); the on-screen line will tell you. The prediction panel says "Model not trained" (unchanged).

Sentence to clip (current 10 clips): "Hello" plays HELLO. "Hello, what is your name?" gives HELLO YOU NAME WHAT and plays HELLO, YOU (no clip for NAME, WHAT). "I went to the hospital yesterday" gives YESTERDAY I HOSPITAL GO and plays YESTERDAY, I, HOSPITAL (no clip for GO). "Where is the hospital?" plays HOSPITAL (no clip for WHERE). "Thank you doctor" plays THANK-YOU, DOCTOR. "How are you?" gives HOW-ARE-YOU with no clip.

## Licence decision, run progress, recorder and Module A UI (2026-10-30 22:00)

Licence decision (from the project owner): training on INCLUDE is allowed for non-commercial academic use with attribution to the INCLUDE authors (Sridhar, Ganesan, Kumar, Khapra, ACM Multimedia 2020). The conflict stays documented: Zenodo lists CC BY 4.0, a third party page lists CC BY NC SA 4.0. Until it is resolved there is no redistribution of the data, the extracted features or any clip derived from them, and no commercial use. This is not a blocker for Phase 3 (training).

Supplement run progress: 6 of 28 affected zips are complete. Counted only from the completion records (`data/processed/include_v2/_parts_supplement/<zip>.csv`) whose names match the 28 affected zips (derived with `affected_zips` from the first run logs) and whose write time is after the run start (PID 31976, started 20:02:48): Animals_1of2, Animals_2of2, Clothes_1of2, Clothes_2of2, Colours_1of2, Colours_2of2. In progress: the Days_and_Time zips. The older `_parts` folder was not counted. PID 31976 and PID 30504 were not touched.

Sign recorder: new "Record sign" tab (webcam, landmark overlay, gloss name, 3-2-1 countdown, 2 to 5 s take). Only landmarks are sent (`POST /api/record/sign`), normalised to the same 225 features per frame as INCLUDE, and stored under `data/recorded/<GLOSS>/` (`<stamp>.npy`, `.json` metadata with `contains_video: false`, `.clip.json`); `data/recorded/` is git-ignored. Quality check (`backend/app/recording.py`): rejected and not stored if fewer than 20 frames, the measured frame rate is outside 5 to 60 fps, the body is missing in more than 10 percent of frames, or no hand is detected in more than 30 percent of frames; the UI lists the reasons. An accepted take is retargeted with the measured fps into a clip with `review_status: not_signer_reviewed` and `source.origin: self-recorded`, previewed on the avatar. It is not added to `frontend/public/animations` or the sign registry automatically; that is a manual step after review.

Module A UI without a model: the Sign to English tab now has a live prediction panel with the landmark buffer (frames out of 60) and the state of the `/ws/predict` WebSocket stub. With no model it shows "Model not trained" and never a sign, gloss or confidence. The client sends no frames yet because the stub does not read them.

Checks run: `tsc` clean, `eslint` clean, `vitest` 57 passed (new: recorder helpers, prediction channel), `next build` ok, backend `pytest` 247 passed (7 new for the recorder). Browser smoke test: the Record sign tab and the live prediction panel render; the `/ws/predict` stub returned `model_not_trained`. The webcam flow itself (camera, countdown, a real take) was NOT exercised in a browser here, only by unit and API tests with synthetic landmarks. Dev servers stopped.

## Starter vocabulary, text to sign, head markers (2026-10-30 21:40)

Retention check: Colours_1of2 was missed by the first keeper (it polled every 4 s while a zip is processed in about 3 s); a second keeper now hard links the `.part` files, and the two lost zips (Animals_1of2, Colours_1of2) are to be re-fetched only after the supplement run (PID 31976, untouched) ends.

Starter vocabulary: of HELLO, THANK-YOU, HOSPITAL, WHERE, MARKET, GO, YESTERDAY, I, YOU, HELP, the INCLUDE classes that exist are HELLO, THANK-YOU, HOSPITAL, MARKET, YESTERDAY, I, YOU. WHERE, GO and HELP are not INCLUDE classes and were replaced by DOCTOR, BANK and TOMORROW. Each clip is a retarget of the training sample with the fewest no-hand frames (`python -m retarget.make_vocabulary`), stored in `frontend/public/animations/` with `index.json` (gloss to clip). The sample used is recorded in each clip under `source.source_sample`. All are `not_signer_reviewed`; none is a verified sign. WHERE has no clip, so "Where is the hospital?" shows "no clip for WHERE".

Text to sign: the panel calls `POST /api/nlp/text-to-gloss`, shows the gloss, the non-manual tags and a clear "no clip for X" per gloss, and plays the clips in order with 0.2 s blended transitions, speed 0.5x/1x/1.5x, pause, replay and restart. Fingerspelling is used only if every letter has an `FS-<letter>` clip; none exist, so such words show "no clip". No clip is faked.

Head markers: rule-based approximation on the head bone only (negation: shake about 0.22 rad at 2.5 Hz; yes/no question: 0.12 rad forward tilt; WH question: 0.12 rad sideways tilt; 0.3 s ease in and out). Amplitudes are my assumptions, not signer validated; no face is animated. See `docs/NLP.md`.

Checks run: `tsc` clean, `eslint` clean, `vitest` 49 passed (new tests for markers and token availability), `next build` ok, backend `pytest` 240 passed. Visual check in the browser: "Where is the hospital?" played HOSPITAL and listed WHERE as no clip; "I do not like the hospital" played I then HOSPITAL and listed LIKE and NOT as no clip. The head movement amplitude was not judged by eye (small); it is covered by unit tests only. Dev servers stopped.

## Mixamo avatar integrated (2026-10-30 21:00)

Blender 5.2.3 LTS installed with winget (`C:\Program Files\Blender Foundation\Blender 5.2\blender.exe`). Your `T-Pose.fbx` was copied to `tools/avatar/source/` (original untouched) and converted
by `tools/avatar/convert_fbx.py` to `frontend/public/avatar/signer.glb` (1.79 MB). Parsed with `tools/avatar/verify_glb.py`: 65 joints, wrist and Thumb, Index, Middle, Ring, Pinky joints 1 to 3 (plus a tip bone)
on both hands, no animations. `SOURCE.md` written (terms: to be confirmed by you before any public release). `frontend/public/avatar/`, `tools/avatar/source/` are in `.gitignore`; the avatar folder is also in `.dockerignore`.

Built: `lib/avatar/mixamo.ts` (bone map, arms-down rest derived from the skeleton, pose application), `components/avatar/GlbHumanoid.tsx` (loads the GLB, falls back to the procedural humanoid), clip JSON
field `review_status: not_signer_reviewed` (backend schema, retarget builder, TypeScript type) and the UI text "clip not signer-reviewed" while playing. Results run: frontend `tsc` clean, ESLint clean,
`vitest` 40 passed (6 new, parsing the real GLB), `next build` ok; backend `pytest` 237 passed. Visual check: retargeted INCLUDE Hello sample on the Mixamo avatar raised the right hand to head height;
temporary clip removed (`frontend/public/animations` empty), dev servers stopped. Not done: the 10 sign starter vocabulary, face and head tilt, any signer review. The convert step used the default exporter settings and the
armature keeps its 0.01 scale and 90 degree rotation node.


## Avatar route chosen: Mixamo rig with INCLUDE landmark retargeting (2026-10-30 20:35)

Decision recorded. Plan, your download steps and limits: `docs/AVATAR_RETARGET_PLAN.md`. I cannot log in to Mixamo or create accounts, so
the rig must be downloaded by you (FBX, convert to GLB, place at `frontend/public/avatar/signer.glb`, add a SOURCE note with the terms you relied on).

Built without the asset: `backend/retarget/` (landmarks to bone rotations, clip builder, command line tool). 16 tests pass (forward kinematics, mirror
symmetry, rest start and end, hand dropout, duration limit); full backend suite run after adding them: 237 passed.
Visual check: the first INCLUDE Hello training sample retargeted and played on the procedural avatar raised the right forearm and hand to head height over
2.9 s. This verifies the geometry, not the sign. The temporary clip was removed; the animations folder is empty again. The dev servers started for the check were stopped.

Run status, corrected at 20:33: my earlier suspicion that the supplement run had stalled was WRONG. Windows file listings (PowerShell) showed the
files being downloaded at 0 MB because their size is not refreshed while they are open; reading them directly showed Clothes_1of2 at about 925 MB and Clothes_2of2
at about 706 MB, so the run was downloading normally. Starvation by my extra download was never shown. At your request I stopped my Animals_1of2 re-download
anyway (partial file of about 750 MB left in `zips_keep` as Animals_1of2.zip.dl; the server cannot resume, so it must be fetched again from the start later).
Supplement run alive (PID 31976), 2 of 28 zips processed so far; keeper (PID 3408) alive; Animals_2of2 is kept in `zips_keep`, Animals_1of2 is not.


## Parallel work while the supplement run continues (2026-10-30 20:25)

Supplement run (PID 31976, not touched): 2 of 28 zips done (Animals 1 and 2: 10 and 6 videos recovered, 0 unmatched, 0 filename fallbacks so far).
Downloads are the slow part; each zip needs only a few videos processed. No model has been trained. `data/raw` and `data/processed` were not modified
(the first manifest was read once, read only, for the smoke run).

Zip retention: the supplement process deletes each zip after processing (its loop was loaded before your request). I could not change it
without touching the process, so I added a hard link keeper (`zips_keep/keep_zips.ps1`, PID 3408) that links each finished zip into `zips_keep/`.
Hard links cost no extra space. **One zip was lost before the keeper worked: Animals_1of2 was processed and deleted.** It is being fetched again
into `zips_keep` (about 1.8 GB). The first keeper launch failed on a path quoting error that I only found later. Please do not delete `zips_keep`.

Phase 3 code (no training): normalization with optional hand gap interpolation, landmark augmentation, manifest loader, 1D CNN, BiGRU and
Transformer, training, evaluation and comparison scripts, metrics (top-1, top-5, macro F1, confusion matrix, per class accuracy, accuracy versus
coverage) and an UNRECOGNIZED output. 23 new tests on synthetic tensors. A one epoch smoke run on a tiny slice of the first manifest ran all three
models end to end; its checkpoints were deleted and its numbers are not reported. See `docs/MODEL_TRAINING.md`.

Phase 4: spaCy rule based English to gloss and gloss to English with fingerspelling fallback and non manual markers; dictionary of 263 INCLUDE signs plus 50
unvalidated grammar placeholders; gloss forms YOU-PLURAL, RACE-ETHNICITY and SECOND-NUMBER. 80 tests (36 English to gloss pairs, 20 gloss to English
pairs, 8 round trips). Both required examples pass. See `docs/NLP.md`. Rules are assumed and unvalidated by ISL signers.

Phase 5 skeleton: `POST /api/nlp/text-to-gloss`, `POST /api/nlp/gloss-to-text`, and `WS /ws/predict` as a stub that returns a clear model_not_trained error and
closes. Config through the environment with `.env.example` (new: spaCy model name, gloss dictionary path). 9 new API tests.

Test results actually run: backend `pytest` 221 passed (full suite, 2026-10-30). Frontend was not changed and not re run. The Dockerfile was updated to include
`nlp` and the spaCy requirements but the image was not rebuilt, so that change is unverified.

Avatar check (nothing built): the project has no rigged avatar asset. No glb, gltf, fbx, vrm, blend, bvh or obj files exist. `frontend/public/animations/` is empty.
What exists is the procedural 20 bone humanoid in `frontend/src/lib/avatar/rig.ts` (boxes, spheres and capsules, one joint per finger, no face), the clip format
and validator, the player and the sign registry (13 placeholder entries, all `no_clip`). Gate 3 options are in the final report of this step.


## Gate 1 interim, decisions and split fix in progress (2026-10-30 20:10, label merge approved 20:08)

Supplement run (PID 31976, `data/raw/include/supplement.log`) is alive: 0 of 28 zips finished, downloads in progress (about 2 hours
expected). It reads the old outputs and writes only to `data/processed/include_v2`. The audit result for the fixed set is therefore
**not available yet**; Phase 3 has not started and no model is trained.

Code changes since: `include_supplement.py` (extension insensitive match, filename fallback, v2 manifest, label policy flag,
manifest only mode), `include_stream.label_of` fixed so nested folders do not become labels, `audit_include.py` extended for v2 (stem
matching, multiple part folders, full lists of videos still missing, every filename_fallback row, classes with no sample in a split).
Unit tests for these pass (11 in the three new test files).

Label review (details and counts in `docs/evaluation/LABEL_REVIEW.md`, awaiting your approval, nothing applied): the four "Extra"
labels were my bug, not classes; they are 27 videos in nested folders under 16 parent classes and are proposed to be merged into
their parents with the authors' split kept; three bracketed labels (you (plural) 21 videos, Race (ethnicity) 14, Second (Number) 8)
are genuine classes that stay separate. **You approved the merge**: the v2 manifest builder now merges the nested Extra videos into their parent classes by default (authors' split kept per video, nothing dropped); gloss strings YOU-PLURAL, RACE-ETHNICITY and SECOND-NUMBER are applied in Phase 3 label to gloss conversion.

Decisions recorded from you (2026-10-30):
1. Frontend: keep the existing Next.js 16 app. Add React Three Fiber, Drei and Tailwind inside it. No migration to Vite.
2. Face landmarks: features stay at 225 per frame (pose and both hands). No re-extraction. Module A trains on pose and hands; the
   missing non manual markers (facial expression for negation and questions) are a documented known limitation. Face expressions
   remain in scope for the avatar only.
3. The 1D CNN baseline, spaCy gloss rules and WebSocket streaming stay in the plan for Phases 3 to 5.
4. The authors' split stays as is; the test split will not be re split.

Still true: licence conflict unresolved (Zenodo record says CC BY 4.0, a third party page says CC BY NC SA 4.0), signer independence
unverified.

## Synopsis and Phase 1 and 2 (2026-10-30)

Read `SignBridge_Synopsis.docx`. Notes against the current build: the synopsis plans face landmarks (not extracted yet),
a 1D CNN, BiGRU and Transformer comparison, spaCy gloss rules, WebSocket streaming, Mixamo or Blender avatar clips, and signer
independent evaluation (INCLUDE has no signer IDs). It names Flask or FastAPI plus HTML or JavaScript; the frontend is Next.js
16, not Vite, which will need your decision at the frontend phase.

Phase 1 is complete: the resumed run finished, all 44 zips have completion records, and `manifest.csv` exists with 3,679 samples
(0 failures, 0 exclusions). Phase 2 audit result: **FAIL**. Integrity passes (no unreadable, malformed, non finite or duplicate
arrays), but 613 of the 4,292 authors' listed videos are missing (train 456, val 49, test 108): the lists say `.MOV` while many
zips store `.MP4`, so 605 videos were skipped as not in the lists (all 54 logged examples confirmed); 8 more are unexplained.
Fixing it needs re-downloading 28 zips (about 36 GB). See `docs/evaluation/DATASET_QUALITY_AUDIT.md`, `dataset_quality.json`,
`class_distribution.csv` and `split_integrity.json`. Licence conflict unresolved (Zenodo record says CC BY 4.0, a third party page
says CC BY NC SA 4.0); signer independence unverified. No model has been trained. Waiting at GATE 1.


## Dataset quality audit: NOT STARTED, processing incomplete (2026-10-30 19:50)

Verified: the resumed run (PID 29280) is alive and processing; **38 of 44 zips are processed** (38 part records, 3,283 feature
files; Places 1 to 4 finished at 103, 106, 104 and 86 usable videos, none unmatched or failed). Pronouns_1of2 is in progress;
**6 zips remain**: Pronouns_1of2, Pronouns_2of2, Seasons_1of1, Society_1of3, Society_2of3, Society_3of3 (all downloaded and
intact). The final `manifest.csv` does not exist yet (it is written only when all 44 are done; the earlier one-zip trial manifest
is kept as `manifest.trial_1zip_STALE.csv` and must not be used). The audit (integrity, split integrity against the authors' lists of
3,127 / 348 / 817, statistics, `docs/evaluation/*` deliverables) was **not run**, as required when processing is incomplete.
Licensing remains unresolved and signer independence unverified; no model has been trained.

---

## Streaming monitor (2026-10-30 19:42)

PID 3392 was **not running** when checked. Its log (`stream_resume2.log`) shows it downloaded and processed 30 more zips
(Adjectives_4of8 to People_5of5, 0 failures, every processed video usable) and then stopped while processing Places_1of4,
with no error (the file's own modified time, 12:18, is stale; the zips on disk date to about 14:24, so it stopped
around then, probably when its session ended). Verified now: **34 of 44 zips processed** (34 part records, 2,969 feature
files); the **other 10 zips are fully downloaded and intact** (sizes match Zenodo: Places 1 to 4, Pronouns 1 to 2, Seasons 1,
Society 1 to 3), so the download is complete and only processing remains; no partial downloads; 36 to 39 GB free. The
interrupted Places_1of4 had a leftover extract folder, which the script clears and redoes (feature file names are
deterministic, so nothing duplicates).

Because the process had already died, I resumed it once (PID 29280, log `stream_resume3.log`, no other instance running)
instead of leaving the dataset stalled. At the 30 s check it had begun processing Places_1of4. A resumed process can stop
with its session; re-running the same command is safe. No manifest exists yet; validation, training and evaluation have not
run and will not until all 44 zips are processed. Observation for later: zips of categories such as Home, Days_and_Time and
Animals contain videos that are not in the authors' split lists (e.g. Home: 49 of 98 videos in Home_1of4); they are skipped, not
used, and the split verifier will report them. The license conflict is still unresolved.

---

## Streaming recovery check (2026-10-30 12:20)

The original streaming process (PID 25032) was **not running**: it stopped with the previous session on 2026-10-29 (no
traceback; the last log lines are a transient download failure, "peer closed connection", for Adjectives_4of8). Verified
state: 4 of 44 zips complete (Electronics_2of2, Adjectives_1of8 to 3of8; 367 feature files = 55 + 3 x 104, matching the four
part records), 6 prefetched zips intact (Pronouns_1of2, Pronouns_2of2, Seasons_1of1, Society_1of3 to 3of3; sizes match Zenodo),
3 incomplete `.part` files (cannot be resumed because Zenodo has no range support; the script overwrites them), `tmp/` empty,
48 to 50 GB free. No manifest (the stale one was renamed earlier). Resume logic inspected in `include_stream.py`: finished zips
are skipped via `_parts/*.csv`, complete zips are reused, partial downloads restart. One new run was started (PID 3392,
logs `stream_resume2.log`); a first attempt via a different launcher exited at once and left nothing running. Because the run is a
child of the session, it may stop again when the session ends; re-running the same command is safe. **Training stays blocked**
while the license conflict is unresolved; nothing else was changed.

---

## Dataset processing check (2026-10-29 23:50)

Process state: the streaming run (`training.include_stream`, PID 25032) is **still running**; no second instance was started.
Completed zips: Electronics_2of2, Adjectives_1of8, Adjectives_2of8 (3 of 44; 104/104 usable videos in each Adjectives zip, 0
failures, 0 unmatched). Adjectives_3of8 was being processed; 6 more zips were prefetched. Free disk 49 GB. No errors in
`stream.log`. The manifest does not exist yet (written at the end), so validation, training and evaluation have **not** been run;
no model exists.

Split mapping: the authors' lists total 4,292 videos (train 3,127, val 348, test 817), exactly the record's video count.
`training/verify_include_split.py` (new, 4 tests) cross-checks lists against processed zips (never-seen videos, videos in two
splits, split mismatches, manifest row count) and exits 2 on any problem; run it before training. Signer IDs are unavailable, so
**the split is predefined and signer independence is unverified**; results must not be called signer-independent.

License (not resolved): the Zenodo record metadata, the creators' own record, says CC BY 4.0 (open access). A third-party
IEEE DataPort page for a derived dataset states the original is CC BY-NC-SA 4.0; the AI4Bharat site gave no statement. I
cannot confirm which is right, so use is restricted to what both allow: non-commercial academic research with attribution (Sridhar
et al., ACM MM 2020), with **no redistribution** of the videos or derived landmark tensors (`data/` is git-ignored). The earlier
"license resolved" wording came from a button label, not from evidence.

Next actions when the run finishes: (1) patch `data/processed/include/dataset_info.json` license text (the running process still
writes the older wording), (2) `verify_include_split`, (3) `validate_dataset`, (4) `train`, (5) `evaluate`.

---

## Dataset download: IN PROGRESS (started 2026-10-29 after your approval)

`training/include_stream.py` is downloading INCLUDE zip by zip, converting to landmark features and deleting videos (see
`DATASET_GUIDE.md`). 1 of 44 zips is done (Electronics_2of2: 55 videos, all usable); the rest is running in the background
with logs at `data/raw/include/stream.log`. Observed speed is roughly 1 to 2 MB/s in total, so expect many hours. **No model
is trained and no metrics exist yet.** When `data/processed/include/manifest.csv` appears: validate, train, evaluate with
the commands in `MODEL_TRAINING.md` (the manifest has the authors' predefined split; signer independence is unverified).
Environment note: Python 3.11 disappeared from the machine and `backend/.venv` was rebuilt on 3.11.15 (via uv); 98 + 3
backend tests pass again.

---

## Phase 14 (final completion audit): complete, 2026-10-29

Classification: **software foundation reached; functional prototype NOT reached; research-ready NOT reached.** Full matrix with
evidence: `docs/PROJECT_COMPLETION_AUDIT.md`. Acceptance run: `scripts\test.ps1` exit 0 (98 pytest, 34 vitest, `tsc`, ESLint,
`next build`), `scripts\dev.ps1` started both servers, live API checks, browser check on Next 16 / React 19, container
build and run, dependency audits clean. Blocked: dataset (license decision, 56.75 GB), model, verified clips, real-camera test.
Unexpected files from another tool appeared in the repo root at 22:38 (see audit section 5); not touched.

---

## Phase 9 (recognition pipeline and real-time infrastructure): complete, 2026-10-29

Re-verified baseline before changes: 70 backend tests, 27 frontend tests, `tsc` clean. Servers from earlier sessions were
no longer running. **Defect found in earlier reporting:** `apiPost` did not surface server `detail` messages (the Phase 7
summary said it did); fixed in `frontend/src/lib/api.ts`.

Changes: bounded buffer with tracking-loss reset (`lib/landmarks.ts`, `useLandmarkCapture.ts`); in-flight guard and
stale-response discard in `WebcamPanel.tsx`; model loaded at startup via `lifespan`; feature-dim/seq_len validation in
`artifacts.py`; recognizer ValueError mapped to 422; `backend/benchmarks/measure.py`; `tests/test_pipeline_audit.py`
(10 tests); 3 new buffer tests. Docs: `EXPERIMENT_PLAN.md` (new), `MODEL_TRAINING.md`.

Results: `pytest` 80 passed; `vitest` 27 passed; lint and `tsc` clean. Latency (one run, n=100 each, i5-13450HX,
Python 3.11.9, localhost, synthetic payloads; `docs/benchmarks/phase9_latency.json`): preprocessing of 60 frames median
9.6 ms; GET /api/health round trip median 6.6 ms; POST /api/landmarks/extract (146 KB) median 56.7 ms, p95 148.6 ms;
Python MediaPipe on a blank frame median 53.2 ms (no person; lower bound only). **Not measured:** browser extraction,
model inference (no model), end to end, frame rate, memory. These are not benchmarks of the full system.

Remaining blockers: no dataset/model; webcam never tested on a real camera; no clips.

---

## Phase 13 (security, deployment, production readiness): complete; **not ready for public deployment**

Dependencies upgraded and verified: Next 14.2.18 to 16.4.3 with React 19.2, R3F 9.8.2, Drei 10.7.9, ESLint 9 flat config,
vitest 5 + vite 7 (`npm audit`: 0 vulnerabilities, from 4 incl. 1 critical, then 6 in dev tooling); FastAPI 0.162 / Starlette
1.10 (`pip-audit`: none, from 14 Starlette advisories); PyTorch 2.5.1 to 2.13.0 (from 6+ advisories). Security fixes: request
body cap (413), `/api/model/status` no longer leaks absolute paths, load-failure details logged not returned, frontend security
headers. Containers: `backend/Dockerfile` (1.48 GB), `frontend/Dockerfile` (460 MB), `docker-compose.yml`, `.dockerignore`;
both images **built and run** (API :18000, web :13000, browser showed "Backend connected" across containers); `docker compose up`
not run (default ports busy). `scripts/setup.ps1` executed end to end (exit 0, idempotent re-run). Full details, hosting
assessment and the list of reasons it is not public-ready: `docs/DEPLOYMENT_READINESS.md`. `pytest` 98 passed, `vitest` 34
passed, `tsc`, ESLint and `next build` clean on the new stack; UI re-verified in the browser (rig self-test, status panel).
No CSP, rate limiting or TLS config; camera under `Permissions-Policy: camera=(self)` not tested on a real camera.

## Phase 12 (avatar and ISL sign animations): infrastructure complete; **sign content BLOCKED (0 clips)**

Audit in `docs/AVATAR_ASSET_AUDIT.md`: no GLB model, procedural 20-bone humanoid, 0 clips, no sign reviewed. Built:
per-sign provenance registry (`backend/config/sign_registry.json`, `app/avatar/sign_registry.py`, `GET /api/avatar/registry`;
status is computed from files and only reaches `verified` with a valid clip, license, attribution, reference, visual review
and signer review); player `stop`, `reset`, `dispose` and 0.2 s blending between signs; rig and imported-skeleton
validation (`lib/avatar/skeleton.ts`); UI shows the original sentence, gloss, per-token status, current token, unsupported
tokens and all controls. Docs: `AVATAR_ASSET_AUDIT.md`, `DEMO_GUIDE.md`.

Verification: `pytest` 95 passed (6 registry tests, shipped-registry consistency); `vitest` 34 passed (7 new player and
skeleton tests); lint and `tsc` clean. **Manual**: a temporary generic arm-raise clip registered under HELLO and WATER was
played in the browser: chips showed "clip not signer-reviewed", FOOD "unsupported: no animation", "Signing HELLO (1 of 2)"
with the current chip highlighted, the avatar raised its arm, and the unregistered clips were flagged. The temporary
clips were then deleted (`animations/` is empty). This verifies the pipeline, **not any ISL sign**.
Not done: GLB import (no asset), reduced-motion handling beyond user-initiated playback, finger-segment articulation.

## Phase 11 (real dataset and training): infrastructure complete; **dataset and model BLOCKED**

Investigated INCLUDE through the Zenodo API (details in `DATASET_GUIDE.md`): CC BY 4.0, open, 56.75 GB, no signer metadata,
authors' train/test split without validation, conflicting third-party license statement. **Nothing was downloaded; waiting
for your decision.** No dataset passed validation, so no model was trained and **no evaluation results exist**;
`backend/models/` is empty.

Built: `training.make_manifest` (labels, signer regex, split file, duplicate hashing, exclusions file), predefined-split
support, class weights, macro precision/recall, duplicate and length reporting in the validator, exclusions written by
`preprocess_videos`, training that refuses unvalidated data, `training.evaluate` (held-out test split, latency).
Fixed: a corrupt checkpoint raised an uncaught pickle/struct error instead of `ModelLoadError` (found by a new test).
Tests: `pytest` 89 passed (9 new in `test_phase11_tools.py`, all synthetic).

## Phase 10 (documentation and IEEE alignment): complete

Created `docs/PROJECT_REPORT.md` (Mermaid architecture, every claim labelled implemented/tested/verified/planned,
Results marked PENDING, placeholders for authors) and `docs/IEEE_PAPER_CHECKLIST.md` (verdict: insufficient evidence for
submission). References [1] MediaPipe, [2] GRU/RNN encoder-decoder, [6] PyTorch were checked via web search results of
their arXiv/NeurIPS pages; [3] INCLUDE via its Zenodo record; [4] ISL-CSLTR via its Mendeley page; [5] CISLR via the ACL
Anthology listing. Author lists for [4]/[5] and paper-internal numbers were not checked. Commands in the README were
checked against existing scripts/modules (the `.ps1` scripts are executed in Phase 13). No target venue chosen, so no
template compliance is claimed.

---

**Current phase: Phase 8 (final verification) complete.** All phases are implemented as working infrastructure.
**Neither direction yields real ISL output**: no dataset is downloaded, no model is trained, and there are no sign
animation clips. Live-webcam extraction was never exercised on a real camera.

## Environment

Windows 11 Home 10.0.26300; Python 3.11.9 venv (3.14.6 is the system default); Node 24.18.0; npm 11.16.0; Git 2.44.0.
Backend: FastAPI 0.115.6, Pydantic 2.10.3, NumPy 2.1.3, PyTorch 2.5.1 (CPU), MediaPipe 0.10.14, OpenCV contrib 4.10.0.84.
Frontend: Next 14.2.18, React 18.3.1, three 0.169.0, R3F 8.17.10, Drei 9.114.3, Tailwind 3.4, Vitest 2.

## Implemented, and how it was verified

| Area | Status | Evidence |
|---|---|---|
| FastAPI app, CORS (explicit origins), `/docs`, `X-Process-Time-Ms` header | Done | pytest; live curl |
| Dashboard, tabs, live status panel (backend, webcam, extractor, model, animations) | Done | vitest; browser |
| Webcam panel, permission/device errors, in-browser MediaPipe load | Done; **real camera never tested** | browser (permission-denied path, extractor init, file loads) |
| Landmark normalization/validation, `POST /api/landmarks/extract` | Done | pytest (9) |
| BiGRU model, artifacts, inference, `GET /api/model/status`, `POST /api/signs/recognize`, training script | Done; **no real model** | pytest with synthetic data only |
| Dataset tools: provenance (ISL-only), validator, video preprocessing, consented recorder | Done; real video and camera recording untested | pytest (blank synthetic video) |
| Translation: labels to gloss, gloss to English, English to gloss, vocabulary endpoint | Done; **placeholder vocabulary** | pytest (15+) |
| Avatar: procedural humanoid, clip format, registry, plan endpoint, sequential player, English to Sign panel | Done; **zero sign clips** | pytest, vitest, browser (rig self-test moved the arm) |
| Sign to English pipeline `POST /api/signs/translate`, Recognize button, latency display | Done; success path only with a synthetic model | pytest integration (8); browser (disabled path) |

## Phase 8 verification (run 2026-10-29)

- `backend\.venv\Scripts\python -m pytest -q`: **70 passed**. `pip check`: no broken requirements.
- Frontend: `npx tsc --noEmit` clean; `npx vitest run` **24 passed** (5 files); `npm run lint` no warnings or
  errors; `npm run build` compiled successfully (static `/`, 98.2 kB first load).
- Live API (backend :8010, frontend :3011): CORS allowed the configured origin, sent no CORS header for
  `http://evil.example`, and a preflight `OPTIONS` for POST returned 200 with the allowed origin and methods.
- Edge cases against the live API: empty text, wordless text, malformed JSON, empty gloss list, empty frames list,
  wrong landmark types and empty avatar plan each returned 422. Recognition with no model returned 503.
  Unknown words (`quantum entanglement`) returned coverage 0.0 with both words unsupported. Unknown gloss `FLY`
  gave empty English with `FLY` unsupported. A `HELLO` avatar plan reported the clip missing and `playable: false`.
  `/api/model/status` reported `not_trained`. OpenAPI lists 10 paths and `/docs` returns 200.
- Browser (earlier phases, same code paths): Sign tab shows Recognize disabled with the no-model message; English tab
  translated "Hello, water please" to HELLO WATER with all glosses "(no animation)".
- **Not verified:** a real webcam in Chrome/Edge; recognition with a real model; any sign animation; mobile layout;
  keyboard-only operation beyond native control semantics; the WebGL-unavailable fallback; `scripts/*.ps1` (syntax
  parsed only, not executed end to end); end-to-end latency with MediaPipe running (only one localhost sample of
  61 ms for translate+plan, not a benchmark).

## Blockers and known limitations

1. **No dataset.** Candidates are researched in `DATASET_GUIDE.md` (INCLUDE, ISL-CSLTR, CISLR). INCLUDE is about
   57 GB, has a reported license conflict (CC BY 4.0 vs CC BY-NC-SA 4.0), and its signer count and split independence
   are unknown. Downloading is your decision.
2. **No sign clips.** Needs ISL signers/linguists; see `AVATAR.md`.
3. **Vocabulary and ordering rules are unvalidated placeholders** (`TRANSLATION.md`).
4. One isolated sign per recognition request; no continuous-sign segmentation; no facial or non-manual features.
5. **`npm audit` (production deps): 4 advisories** (1 critical in `next`, 1 high in its bundled `postcss`, 2 moderate
   in `uuid`/`@react-three/drei`). The `next` fixes require a major upgrade to Next 16, which was not attempted. Not a
   public deployment; do not expose before upgrading. Whether the advisories apply to this local app was not assessed.
6. Hand labels (left/right) are used as MediaPipe reports them, with no mirroring correction.
7. No Git commits were made. Untracked folders `.jetro/` and `.snapshots/` at the repo root and a stray
   `node_modules/` (leftover from an abandoned first attempt in this folder) were not created by this project's code
   and were left untouched; `node_modules/` is git-ignored.
8. Measurements for a paper (accuracy, macro-F1, per-class, confusion matrix, translation coverage, animation
   coverage, end-to-end latency) have **not** been taken, because no real model, test set or clips exist. The
   tooling to record them exists (`metrics.json`, `coverage` field, latency header).

## Next steps

1. Test the webcam path in Chrome/Edge and report any extraction problems.
2. Decide on a dataset (resolve INCLUDE's license, check signers), download it, then run preprocessing, validation
   and training (commands in `README.md`).
3. Commission or record signer-reviewed clips for the vocabulary and add them to `frontend/public/animations`.
4. Replace the placeholder vocabulary with one reviewed by ISL signers; measure translation coverage on a held-out set.
5. Upgrade Next.js before any public deployment.

## Files

See `README.md` for the layout. Key docs: `ARCHITECTURE.md`, `API_REFERENCE.md`, `DATASET_GUIDE.md`,
`MODEL_TRAINING.md`, `TRANSLATION.md`, `AVATAR.md`. Setup, run, test and train commands are in `README.md` and
`scripts/`.
