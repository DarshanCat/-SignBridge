# Self-training module: design (planned, not implemented)

Date 2026-11-29. **Status: design only.** No code for this module exists, nothing was trained and there are no results. It describes the next step after `TRAINING_PLAN_SELF_RECORDED.md`. Authors' predefined split, signer independence not verified, applies to every INCLUDE number mentioned. Nothing here may be reported as a result.

## 1. What "auto training" means here

An automated, gated retraining pipeline: new reviewed data accumulates, a training run starts by itself, the new model is compared with the deployed one on data it never saw, and it replaces the deployed model only if it passes. It is **not** online learning: the deployed model never changes its weights while people use it, because updates from unreviewed predictions drift and cannot be audited.

Why it is needed (from the measured limits): a closed vocabulary of 262 classes (the 50 grammar words cannot be recognized), a loss between offline and browser input, 6.7 fps live against 12.5 fps training, and no data from new signers or webcams.

## 2. The loop

```
 collect  ->  select  ->  review gate  ->  retrain  ->  gate  ->  release / rollback
   ^                                                                     |
   +---------------------------- new data -------------------------------+
```

| Stage | Rule | What exists now | What is new |
|---|---|---|---|
| Collect | Landmarks only, signer ID never a name, consent, no video | Record sign tab with quality rules, `data/recorded/<SIGNER>/<GLOSS>/` (git-ignored) | Opt-in capture of live signs the user confirmed or corrected |
| Select | Prefer samples the model is unsure about (confidence band below the threshold, chosen on validation) or two models disagree | Top three and confidence returned by `/ws/predict` | A candidate queue and the band |
| Review gate | A fluent ISL signer approves each label before any training use | Signer review tab and `/api/review/*` (for clips) | Label review of takes and corrections |
| Retrain | Same preprocessing, split by signer, several seeds, INCLUDE replayed | `training.train`, `make_combined_manifest`, `backend/config/signer_roles.json` | A trigger (enough new reviewed takes) and a run script |
| Gate | See section 3 | Threshold chosen on validation, test evaluated once | Automatic candidate against deployed comparison |
| Release | Version, manifest, seeds, rollback | `backend/models/` files and `threshold.json` | Versioned registry, stored manifests, one-step rollback |

## 3. Promotion gate (rules, to be fixed before the first experiment)

A candidate replaces the deployed model only if all of these hold. Numbers marked "to set" must be written down before any result is seen and not changed afterwards.

1. **Better on new signers:** macro-F1 on the validation signers is higher than the deployed model's, with a paired interval over seeds that excludes zero (otherwise: no clear change, no promotion).
2. **No regression on INCLUDE:** macro-F1 on the INCLUDE validation split does not fall below the deployed model's by more than a margin (to set).
3. **Calibration kept:** the threshold is recomputed on validation by the existing rule (lowest value with at least 95 percent accuracy on answered validation samples); coverage at that threshold is reported and must not fall below a floor (to set).
4. **Test once:** the test signer and the INCLUDE test split are evaluated once for the model that would be released, never to choose between candidates.
5. **Human release:** the first versions are released by a person who reads the comparison; automatic release is considered only after several clean cycles.

## 4. Data rules

- **Split by signer.** Test signers are fixed before any result and never trained on, validated on or tuned on; one person in two splits is an error (the manifest builder already refuses it).
- **Labels come from reviewed data.** A model prediction is never its own label. A sampled, audited share of confident pseudo-labels may add training data; they are never used for validation or test.
- **Independent validation.** Validation data is not drawn with the selection rule (which favours hard samples), so that it stays representative.
- **Replay.** INCLUDE samples are mixed into every run so the 262 classes are not forgotten.
- **Privacy.** Consent per signer, landmarks only, deletion per signer ID, `data/recorded/` stays out of git.

## 5. Failure modes and how they are met

| Risk | Safeguard |
|---|---|
| Wrong labels from people who are not fluent in ISL | Data is called ISL only after a signer reviews it; until then results say "recognizes what these recorders did" |
| Feedback loop from pseudo-labels | Excluded from validation and test, audited sample, human release |
| Forgetting old classes | INCLUDE replay and the non-regression gate |
| One new signer dominates | Per-signer results, at least a validation and a test signer separate from training |
| A bad model goes live | Gate, human release, one-step rollback |
| Over-claiming | A model trained on a few signers is described as such; every INCLUDE number keeps its label |

## 6. Evaluation plan

For the deployed model and each candidate: macro-F1 and top-1 on held-out signers; accuracy and coverage at the threshold; calibration of the confidence; the same on the INCLUDE validation split; per-signer results; several seeds with paired intervals. The recording plan currently allows one test signer (S05), which describes that person and says little about people in general.

## 7. Milestones

1. Record the planned sessions (signer roles are fixed in `signer_roles.json`) and have a signer review them.
2. Train once by hand with the existing tools and fill the gate numbers marked "to set" from that run before looking at the candidate comparison.
3. Write the run script and the registry (version, manifest, seeds, rollback), then the trigger.
4. Run the loop on a small number of cycles with human release and report the results with their labels.

## 8. What it will not do

It does not give continuous sentence recognition (that needs sentence-level data and a different model), it does not create avatar clips or fingerspelling letters, and it does not remove the need for a signer to review data.

## 9. Where it appears

Paper: `paper/system/main.tex`, Section "Planned Work: A Self-Training Module", written as future work and marked not implemented. No percentage of the work is claimed for it anywhere, because nothing measures one.
