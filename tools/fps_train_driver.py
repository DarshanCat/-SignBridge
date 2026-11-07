"""Train the CNN for the frame rate comparison, validation only (--no-test), same settings as the three-seed baseline (epochs_max 60, patience 10, max_gap 3, batch 16, lr 0.001,
seq_len 32, hidden 128, no other augmentation). Arms: aug = with --fps-augment 6 12.5 (data/models_fps/s<seed>/cnn), base = without (data/models_base/s<seed>/cnn).
One lane per seed runs the arms in the order given; checkpointed and resumable (a finished model is skipped, an interrupted one resumes).
usage (repository root): backend\.venv\Scripts\python tools\fps_train_driver.py --seed 3 --arms base aug --threads 3   (quote paths that contain spaces when launching)"""
import argparse
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = {"aug": ROOT / "data" / "models_fps", "base": ROOT / "data" / "models_base"}


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--seed", type=int, required=True)
    p.add_argument("--arms", nargs="+", choices=["base", "aug"], default=["aug"])
    p.add_argument("--threads", type=int, default=5)
    a = p.parse_args()
    for arm in a.arms:
        OUT[arm].mkdir(parents=True, exist_ok=True)
        d = OUT[arm] / f"s{a.seed}" / "cnn"
        log = OUT[arm] / f"driver_s{a.seed}.log"
        if (d / "metrics.json").is_file():
            log.open("a").write(f"{time.strftime('%H:%M:%S')} done already\n")
            continue
        resume = (d / "checkpoint_last.pt").is_file()
        cmd = [sys.executable, "-u", "-m", "training.train", "--manifest", str(ROOT / "data" / "processed" / "include_v2" / "manifest.csv"), "--out", str(d), "--arch", "cnn",
               "--seed", str(a.seed), "--epochs", "60", "--patience", "10", "--max-gap", "3", "--threads", str(a.threads), "--no-test", "--checkpoint"]
        cmd += ["--fps-augment", "6", "12.5"] if arm == "aug" else []
        cmd += ["--resume"] if resume else []
        log.open("a").write(f"{time.strftime('%H:%M:%S')} start {'resume' if resume else 'fresh'}\n")
        with (OUT[arm] / f"s{a.seed}_cnn.train.log").open("a", encoding="utf-8") as lf:
            rc = subprocess.run(cmd, cwd=ROOT / "backend", stdout=lf, stderr=subprocess.STDOUT).returncode
        log.open("a").write(f"{time.strftime('%H:%M:%S')} end rc {rc}\n")
        if rc != 0:
            return rc
    return 0


if __name__ == "__main__":
    sys.exit(main())
