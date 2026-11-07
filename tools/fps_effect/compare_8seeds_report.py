"""docs/evaluation/FPS_AUGMENT_8SEEDS.md from fps_augment_8seeds.json. usage (repository root): python -I tools/fps_effect/compare_8seeds_report.py"""
import json
import statistics as st
from pathlib import Path

EV = Path(__file__).resolve().parents[2] / "docs" / "evaluation"
d = json.loads((EV / "fps_augment_8seeds.json").read_text(encoding="utf-8"))
b, a, seeds = d["baseline"], d["fps_augment"], [str(s) for s in d["seeds"]]
rates = [str(r) for r in d["rates"]]
name = {"12.5": "12.5 (training rate)", "8.0": "8.0 (GPU delegate rate)", "6.7": "6.7 (live, CPU delegate)"}
ms = lambda xs: f"{st.mean(xs):.4f} ± {st.stdev(xs):.4f}"
iv = lambda x: f"{x['mean'] * 100:+.2f} ({x['lo'] * 100:+.2f} to {x['hi'] * 100:+.2f}){'' if x['clear'] else ', no clear change'}"
o = []
P = o.append
P("# Frame rate augmentation, 8 seeds per arm (validation only)\n")
P("Authors' predefined split, signer independence not verified. INCLUDE v2, 347 validation sequences. **The test split was not read by any of the work here**; no model is a final model. "
  "Baseline: the 1D CNN without augmentation, seeds 0 to 7 (seeds 0 to 2 are the earlier three-seed models, seeds 3 to 7 were trained for this comparison with `--no-test`). "
  "Augmented: the same CNN and settings (epochs_max 60, patience 10, max_gap 3, batch 16, lr 0.001, seq_len 32, hidden 128, no other augmentation) trained with `--fps-augment 6 12.5`, seeds 0 to 7. "
  "Validation sequences are thinned to each rate as in `FPS_EFFECT.md` (three sampling phases averaged); the 12.5 row is the plain validation score. "
  "Interval columns are differences augmented minus baseline in macro-F1 points: **paired** pairs seed k of one arm with seed k of the other (same initial weights) with a t interval over the 8 differences; "
  "**Welch** treats the two arms as independent groups of 8 (the safer reading, since the pairing only shares the starting weights).\n")
P("## Validation macro-F1, mean ± SD over 8 seeds\n")
P("| Frame rate | Baseline | Augmented | Paired difference, points (95% interval) | Seeds where augmented is higher | Welch difference, points (95% interval) |")
P("|---|---|---|---|---|---|")
for r in rates:
    bv = [b[s][r]["macro_f1"] for s in seeds]
    av = [a[s][r]["macro_f1"] for s in seeds]
    p, w = d["paired"][r], d["welch"][r]
    P(f"| {name[r]} | {ms(bv)} | {ms(av)} | {iv(p)} | {p['wins']} of {p['n']} | {iv(w)} (df {w['df']:.1f}) |")
P("\n## Per seed\n")
P("| Seed | " + " | ".join(f"base {r}" for r in rates) + " | " + " | ".join(f"aug {r}" for r in rates) + " | epochs base, aug |")
P("|---|" + "---|" * (2 * len(rates) + 1))
for s in seeds:
    P(f"| {s} | " + " | ".join(f"{b[s][r]['macro_f1']:.4f}" for r in rates) + " | " + " | ".join(f"{a[s][r]['macro_f1']:.4f}" for r in rates) + f" | {b[s]['epochs_run']}, {a[s]['epochs_run']} |")
spread = lambda arm: (min(arm[s]["6.7"]["macro_f1"] for s in seeds), max(arm[s]["6.7"]["macro_f1"] for s in seeds))
P(f"\nSpread at 6.7 fps, lowest to highest seed: baseline {spread(b)[0]:.4f} to {spread(b)[1]:.4f}, augmented {spread(a)[0]:.4f} to {spread(a)[1]:.4f}.\n")
P("## Reading\n")
w67, p67, w125 = d["welch"]["6.7"], d["paired"]["6.7"], d["welch"]["12.5"]
P(f"- At the live rate (6.7 fps) the augmented CNN is {w67['mean'] * 100:+.2f} points of validation macro-F1 from the baseline on average; "
  + ("the Welch interval excludes zero" if w67["clear"] else "the Welch interval contains zero") + " and "
  + ("the paired interval excludes zero" if p67["clear"] else "the paired interval contains zero") + f"; the augmented model is higher in {p67['wins']} of {p67['n']} seeds.")
P(f"- At the training rate (12.5 fps) the difference is {w125['mean'] * 100:+.2f} points ({'interval excludes zero' if w125['clear'] else 'interval contains zero'}).")
P("- Intervals describe seed to seed variation of the training; all models share the same 347 validation sequences, so sampling noise of that set is not in them. Everything is a simulation of the frame rate on stored landmarks (`FPS_EFFECT.md`), not a live accuracy. "
  "Adopting the augmentation would be a decision on these validation numbers, and a final model would still need its one test evaluation, which was not done.")
(EV / "FPS_AUGMENT_8SEEDS.md").write_text("\n".join(o) + "\n", encoding="utf-8", newline="\n")
print("\n".join(o))
