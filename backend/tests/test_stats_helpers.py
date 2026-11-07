"""The t quantile and interval helpers used by the frame rate reports, against textbook values."""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools" / "fps_effect"))
from stats import paired_interval, t_cdf, t_quantile, welch_interval  # noqa: E402


@pytest.mark.parametrize("df,expected", [(1, 12.706), (2, 4.303), (7, 2.365), (10, 2.228), (14, 2.145), (30, 2.042)])
def test_t_quantile_matches_the_table_for_95_percent(df, expected) -> None:
    assert t_quantile(0.975, df) == pytest.approx(expected, abs=0.001)


def test_t_cdf_is_symmetric_and_centred() -> None:
    assert t_cdf(0.0, 5) == pytest.approx(0.5) and t_cdf(1.3, 9) + t_cdf(-1.3, 9) == pytest.approx(1.0)


def test_paired_interval_with_three_seeds_equals_the_earlier_hand_constant() -> None:
    r = paired_interval([0.9039, 0.9123, 0.9217], [0.8660, 0.8789, 0.8989])
    assert r["mean"] == pytest.approx(-0.03137, abs=1e-4) and r["lo"] == pytest.approx(-0.0508, abs=1e-3) and r["hi"] == pytest.approx(-0.0121, abs=1e-3) and r["clear"] and r["wins"] == 0


def test_welch_interval_known_case() -> None:
    a = [10.0, 11.0, 9.0, 10.5, 9.5]
    b = [12.0, 13.0, 11.5, 12.5, 13.5]
    r = welch_interval(a, b)
    assert r["mean"] == pytest.approx(2.5) and r["df"] == pytest.approx(8.0, abs=0.01) and r["clear"]  # equal sizes and variances: df = 2 (n - 1) = 8
    assert welch_interval(a, a)["clear"] is False
