import math, random, json
import numpy as np
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union

RHO = 1780.0         # propellant density, kg/m3 (generic composite class)
N_EXP = 0.33         # burn-rate pressure exponent
CSTAR = 1480.0       # delivered characteristic velocity, m/s

def star_perf(N, Rt, rv, delta, fillet, Ro):
    """Star-shaped perforation (the hole), centred on the axis. Rt tip radius, rv valley radius,
    delta = angular width of each tip (rad), fillet = rounding radius (m)."""
    pts = []
    for i in range(N):
        a = 2*math.pi*i/N
        pts += [(Rt*math.cos(a - delta/2), Rt*math.sin(a - delta/2)),
                (Rt*math.cos(a + delta/2), Rt*math.sin(a + delta/2)),
                (rv*math.cos(a + math.pi/N), rv*math.sin(a + math.pi/N))]
    p = Polygon(pts).buffer(0)
    if fillet > 0:
        p = p.buffer(-fillet, resolution=24).buffer(fillet, resolution=24)    # round tips
        p = p.buffer(fillet, resolution=24).buffer(-fillet, resolution=24)    # fillet valleys
    return p

def finocyl_perf(N, rb, sw, Rs, fillet, Ro):
    """Circular bore of radius rb with N radial slots of width sw reaching out to radius Rs."""
    parts = [Point(0, 0).buffer(rb, resolution=48)]
    for i in range(N):
        a = 2*math.pi*i/N
        c, s_ = math.cos(a), math.sin(a)
        x0, x1, hw = 0.0, Rs, sw/2
        parts.append(Polygon([(x0*c - (-hw)*s_, x0*s_ + (-hw)*c), (x1*c - (-hw)*s_, x1*s_ + (-hw)*c),
                              (x1*c - hw*s_, x1*s_ + hw*c), (x0*c - hw*s_, x0*s_ + hw*c)]))
    p = unary_union(parts)
    if fillet > 0:
        p = p.buffer(fillet, resolution=24).buffer(-fillet, resolution=24)
    return p

def web_curves(perf, Ro, nsteps=120):
    disk = Point(0, 0).buffer(Ro, resolution=128)
    a0 = perf.area
    ws, P, A = [], [], []
    wmax = Ro  # upper bound
    for k in range(nsteps + 1):
        w = wmax*k/nsteps*0.62
        b = perf.buffer(w, resolution=24)
        inside = b.boundary.intersection(disk.buffer(-1e-6))
        ws.append(w); P.append(inside.length); A.append(b.intersection(disk).area - a0)
    return np.array(ws), np.array(P), np.array(A), a0, disk.area

if __name__ == "__main__":
    Ro = 0.119
    perf = star_perf(6, 0.085, 0.040, 0.20, 0.004, Ro)
    ws, P, A, a0, ad = web_curves(perf, Ro)
    print("perf area", a0, "grain area", ad - a0, "loading", (ad - a0)/ad)
    for i in range(0, len(ws), 12): print(round(ws[i]*1000, 1), round(P[i], 3), round((A[i])/(ad - a0), 3))
