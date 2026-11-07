"""Small statistics helpers without scipy: the Student t quantile (by inverting the t distribution function with the regularized incomplete beta function),
and the confidence intervals for a mean difference (paired over seeds, and Welch's for two independent groups)."""
import math
import statistics as st


def _betacf(a: float, b: float, x: float) -> float:
    tiny, qab, qap, qam = 1e-300, a + b, a + 1.0, a - 1.0
    c, d = 1.0, 1.0 - qab * x / qap
    d = 1.0 / (d if abs(d) > tiny else tiny)
    h = d
    for m in range(1, 300):
        m2 = 2 * m
        aa = m * (b - m) * x / ((qam + m2) * (a + m2))
        d = 1.0 + aa * d
        d = 1.0 / (d if abs(d) > tiny else tiny)
        c = 1.0 + aa / c
        c = c if abs(c) > tiny else tiny
        h *= d * c
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2))
        d = 1.0 + aa * d
        d = 1.0 / (d if abs(d) > tiny else tiny)
        c = 1.0 + aa / c
        c = c if abs(c) > tiny else tiny
        delta = d * c
        h *= delta
        if abs(delta - 1.0) < 1e-14:
            break
    return h


def betainc(a: float, b: float, x: float) -> float:
    """Regularized incomplete beta function I_x(a, b)."""
    if x <= 0:
        return 0.0
    if x >= 1:
        return 1.0
    front = math.exp(math.lgamma(a + b) - math.lgamma(a) - math.lgamma(b) + a * math.log(x) + b * math.log(1 - x))
    if x < (a + 1) / (a + b + 2):
        return front * _betacf(a, b, x) / a
    return 1.0 - front * _betacf(b, a, 1 - x) / b


def t_cdf(t: float, df: float) -> float:
    p = 0.5 * betainc(df / 2, 0.5, df / (df + t * t))
    return 1 - p if t > 0 else p


def t_quantile(p: float, df: float) -> float:
    """The t value with t_cdf = p (for example p = 0.975 gives the two sided 95 percent factor)."""
    lo, hi = 0.0, 1000.0
    for _ in range(200):
        mid = (lo + hi) / 2
        if t_cdf(mid, df) < p:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def paired_interval(a: list[float], b: list[float], level: float = 0.95) -> dict:
    """b minus a, seed by seed: mean difference and its t interval over the n differences."""
    d = [y - x for x, y in zip(a, b)]
    m, sd = st.mean(d), st.stdev(d)
    half = t_quantile(0.5 + level / 2, len(d) - 1) * sd / math.sqrt(len(d))
    return {"per_seed": d, "mean": m, "lo": m - half, "hi": m + half, "clear": not (m - half <= 0 <= m + half), "wins": sum(x > 0 for x in d), "n": len(d)}


def welch_interval(a: list[float], b: list[float], level: float = 0.95) -> dict:
    """b minus a for two independent groups (unequal variances): mean difference, Welch-Satterthwaite degrees of freedom and the t interval."""
    va, vb = st.variance(a) / len(a), st.variance(b) / len(b)
    se = math.sqrt(va + vb)
    df = (va + vb) ** 2 / (va ** 2 / (len(a) - 1) + vb ** 2 / (len(b) - 1))
    m = st.mean(b) - st.mean(a)
    half = t_quantile(0.5 + level / 2, df) * se
    return {"mean": m, "lo": m - half, "hi": m + half, "df": df, "clear": not (m - half <= 0 <= m + half)}
