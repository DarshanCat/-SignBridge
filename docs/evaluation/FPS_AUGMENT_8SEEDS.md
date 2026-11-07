# Frame rate augmentation, 8 seeds per arm (validation only)

Authors' predefined split, signer independence not verified. INCLUDE v2, 347 validation sequences. **The test split was not read by any of the work here**; no model is a final model. Baseline: the 1D CNN without augmentation, seeds 0 to 7 (seeds 0 to 2 are the earlier three-seed models, seeds 3 to 7 were trained for this comparison with `--no-test`). Augmented: the same CNN and settings (epochs_max 60, patience 10, max_gap 3, batch 16, lr 0.001, seq_len 32, hidden 128, no other augmentation) trained with `--fps-augment 6 12.5`, seeds 0 to 7. Validation sequences are thinned to each rate as in `FPS_EFFECT.md` (three sampling phases averaged); the 12.5 row is the plain validation score. Interval columns are differences augmented minus baseline in macro-F1 points: **paired** pairs seed k of one arm with seed k of the other (same initial weights) with a t interval over the 8 differences; **Welch** treats the two arms as independent groups of 8 (the safer reading, since the pairing only shares the starting weights).

## Validation macro-F1, mean ± SD over 8 seeds

| Frame rate | Baseline | Augmented | Paired difference, points (95% interval) | Seeds where augmented is higher | Welch difference, points (95% interval) |
|---|---|---|---|---|---|
| 12.5 (training rate) | 0.9127 ± 0.0091 | 0.9161 ± 0.0176 | +0.34 (-1.29 to +1.97), no clear change | 5 of 8 | +0.34 (-1.21 to +1.89), no clear change (df 10.5) |
| 8.0 (GPU delegate rate) | 0.8883 ± 0.0152 | 0.9020 ± 0.0163 | +1.37 (-1.00 to +3.74), no clear change | 5 of 8 | +1.37 (-0.32 to +3.06), no clear change (df 13.9) |
| 6.7 (live, CPU delegate) | 0.8856 ± 0.0130 | 0.8955 ± 0.0182 | +0.99 (-1.44 to +3.42), no clear change | 4 of 8 | +0.99 (-0.73 to +2.70), no clear change (df 12.7) |

## Per seed

| Seed | base 12.5 | base 8.0 | base 6.7 | aug 12.5 | aug 8.0 | aug 6.7 | epochs base, aug |
|---|---|---|---|---|---|---|---|
| 0 | 0.9039 | 0.8597 | 0.8660 | 0.9211 | 0.9112 | 0.9109 | 46, 60 |
| 1 | 0.9123 | 0.8801 | 0.8789 | 0.9111 | 0.9001 | 0.8957 | 51, 50 |
| 2 | 0.9217 | 0.8977 | 0.8989 | 0.9127 | 0.8900 | 0.8800 | 60, 48 |
| 3 | 0.9274 | 0.8870 | 0.8792 | 0.9386 | 0.9181 | 0.9129 | 52, 60 |
| 4 | 0.9134 | 0.8959 | 0.8956 | 0.9145 | 0.8969 | 0.8944 | 56, 53 |
| 5 | 0.9111 | 0.9018 | 0.8925 | 0.8810 | 0.8741 | 0.8630 | 60, 35 |
| 6 | 0.8982 | 0.8782 | 0.8732 | 0.9351 | 0.9256 | 0.9170 | 45, 60 |
| 7 | 0.9131 | 0.9058 | 0.9009 | 0.9142 | 0.8999 | 0.8902 | 60, 49 |

Spread at 6.7 fps, lowest to highest seed: baseline 0.8660 to 0.9009, augmented 0.8630 to 0.9170.

## Reading

- At the live rate (6.7 fps) the augmented CNN is +0.99 points of validation macro-F1 from the baseline on average; the Welch interval contains zero and the paired interval contains zero; the augmented model is higher in 4 of 8 seeds.
- At the training rate (12.5 fps) the difference is +0.34 points (interval contains zero).
- Intervals describe seed to seed variation of the training; all models share the same 347 validation sequences, so sampling noise of that set is not in them. Everything is a simulation of the frame rate on stored landmarks (`FPS_EFFECT.md`), not a live accuracy. Adopting the augmentation would be a decision on these validation numbers, and a final model would still need its one test evaluation, which was not done.
