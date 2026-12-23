import random

VCC = 3.3


def solve(G, I):
    n = len(I)
    A = [row[:] + [I[r]] for r, row in enumerate(G)]
    for c in range(n):
        piv = max(range(c, n), key=lambda r: abs(A[r][c]))
        A[c], A[piv] = A[piv], A[c]
        div = A[c][c]
        for k in range(c, n + 1):
            A[c][k] /= div
        for r in range(n):
            if r == c:
                continue
            f = A[r][c]
            for k in range(c, n + 1):
                A[r][k] -= f * A[c][k]
    return [A[r][n] for r in range(n)]


def r2r(nbits, r_series, r_shunt, vcc=VCC):
    out = []
    for code in range(1 << nbits):
        N = nbits
        G = [[0.0] * N for _ in range(N)]
        I = [0.0] * N

        def add(a, b, r, vsrc=0.0):
            g = 1.0 / r
            if a is not None:
                G[a][a] += g
                I[a] += vsrc * g
            if b is not None:
                G[b][b] += g
            if a is not None and b is not None:
                G[a][b] -= g
                G[b][a] -= g

        add(0, None, r_shunt[0])
        for bit in range(nbits):
            level = (code >> bit) & 1
            add(bit, None, r_shunt[bit + 1], vsrc=vcc if level else 0.0)
        for i in range(nbits - 1):
            add(i, i + 1, r_series[i])
        out.append(solve(G, I)[N - 1])
    return out


def report(label, r, tw, tol=0.01, n=2000):
    nbits = 5
    ideal = r2r(nbits, [r] * (nbits - 1), [tw] * (nbits + 1))
    s = sorted(ideal)
    gaps = [s[i + 1] - s[i] for i in range(len(s) - 1)]
    rng = random.Random(2)
    worst_gap = 1e9
    worst_err = 0.0
    fails = 0
    for _ in range(n):
        rs = [r * rng.uniform(1 - tol, 1 + tol) for _ in range(nbits - 1)]
        rsh = [tw * rng.uniform(1 - tol, 1 + tol) for _ in range(nbits + 1)]
        v = r2r(nbits, rs, rsh)
        ss = sorted(v)
        g = min(ss[i + 1] - ss[i] for i in range(len(ss) - 1))
        worst_gap = min(worst_gap, g)
        err = max(abs(v[c] - ideal[c]) for c in range(len(v)))
        worst_err = max(worst_err, err)
        for code, meas in enumerate(v):
            nearest = min(range(32), key=lambda c: abs(meas - ideal[c]))
            if nearest != code:
                fails += 1
                break
    lines.append(
        f"{label} nominal_min_gap_mV {min(gaps)*1000:.1f} "
        f"worst_gap_mV {worst_gap*1000:.1f} worst_err_mV {worst_err*1000:.1f} "
        f"misdecode {fails}/{n} low_mV {min(ideal)*1000:.1f} high_mV {max(ideal)*1000:.1f}"
    )


lines = []
report("R10k_2R20k", 10e3, 20e3)
report("R5k1_2R10k", 5.1e3, 10e3)
report("R10k_2R_two10k", 10e3, 20e3)  # same electrically as 20k
open(r"c:\AderbTech\GitHub\Hardware\HW-SH001\Hardware\_r2r5_out.txt", "w", encoding="utf-8").write("\n".join(lines))
