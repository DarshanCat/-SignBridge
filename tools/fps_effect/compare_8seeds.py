"""Baseline CNN against the frame rate augmented CNN (--fps-augment 6 12.5), 8 seeds per arm (0 to 7), validation macro-F1 at 12.5, 8 and 6.7 fps. VALIDATION only, no test split.
Seeds 0 to 2 of the baseline are the earlier three-seed models; every other model was trained with --no-test and the same settings. Thinning and phases as in validation_rate.py.
usage (from backend/): python ..\\tools\\fps_effect\\compare_8seeds.py   then (repository root) python -I tools/fps_effect/compare_8seeds_report.py"""
import json
import statistics as st
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import validation_rate as vr  # noqa: E402
from stats import paired_interval, welch_interval  # noqa: E402

ROOT = vr.ROOT
SEEDS = list(range(8))
BASE = {s: (vr.SEEDS[s] if s < 3 else ROOT / "data" / "models_base" / f"s{s}" / "cnn") for s in SEEDS}
AUG = {s: ROOT / "data" / "models_fps" / f"s{s}" / "cnn" for s in SEEDS}


def evaluate(dirs):
    out = {}
    for seed, d in dirs.items():
        model, cfg = vr.load_artifacts(d)
        model.eval()
        meta = json.loads((d / "metrics.json").read_text(encoding="utf-8"))
        hp = meta["hyperparameters"]
        store = vr.load_splits(vr.MANIFEST, int(hp["seed"]), load_test=False).stores["val"]
        row = {"epochs_run": hp["epochs_run"], "fps_augment": hp.get("fps_augment"), "recorded_val_macro_f1": meta["results"]["val"]["macro_f1"], "has_test_result": "test" in meta["results"]}
        for rate in vr.RATES:
            res = [vr.macro_f1(model, cfg, store, rate, p) for p in (vr.PHASES if rate < vr.TRAIN_FPS else [0.0])]
            row[str(rate)] = {"macro_f1": st.mean(r[0] for r in res), "by_phase": [r[0] for r in res], "top1": st.mean(r[1] for r in res)}
        out[str(seed)] = row
        print(seed, d.parent.parent.name, {k: round(v["macro_f1"], 4) for k, v in row.items() if isinstance(v, dict)}, flush=True)
    return out


def main():
    base, aug = evaluate(BASE), evaluate(AUG)
    res = {"baseline": base, "fps_augment": aug, "rates": vr.RATES, "seeds": SEEDS, "note": "validation split only; the test split was not read by this evaluation", "paired": {}, "welch": {}}
    for r in map(str, vr.RATES):
        b = [base[str(s)][r]["macro_f1"] for s in SEEDS]
        a = [aug[str(s)][r]["macro_f1"] for s in SEEDS]
        res["paired"][r] = paired_interval(b, a)
        res["welch"][r] = welch_interval(b, a)
    (ROOT / "docs" / "evaluation" / "fps_augment_8seeds.json").write_text(json.dumps(res, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
