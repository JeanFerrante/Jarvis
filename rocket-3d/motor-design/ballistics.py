import math, json
import numpy as np
from grain import *

G0 = 9.80665
Ro = 0.119            # grain outer radius (m): case 3.5 mm Al wall + 2.5 mm liner inside the 0.125 m skin
R_REF, P_REF = 1.75e-3, 4.0e6
a_br = R_REF / P_REF**N_EXP
GAM = 1.21            # effective exhaust gamma (two-phase)
ETA_CF = 0.955        # thrust-coefficient efficiency (divergence, boundary layer, two-phase)

def atm_p(h):
    if h < 11000: T = 288.15 - 0.0065*h; return 101325*(T/288.15)**5.2559
    if h < 20000: return 22632*math.exp(-G0*(h-11000)/(287.05*216.65))
    if h < 32000: T = 216.65 + 0.001*(h-20000); return 5474.9*(T/216.65)**-34.163
    if h < 47000: T = 228.65 + 0.0028*(h-32000); return 868.02*(T/228.65)**-12.201
    if h < 51000: return 110.91*math.exp(-G0*(h-47000)/(287.05*270.65))
    if h < 71000: T = 270.65 - 0.0028*(h-51000); return 66.939*(T/270.65)**12.201
    if h < 86000: T = 214.65 - 0.002*(h-71000); return 3.9564*(T/214.65)**17.082
    return 0.3734*math.exp(-(h-86000)/5800)

def area_ratio_to_pe(eps, g=GAM):
    """Solve exit pressure ratio Pe/Pc for area ratio eps (bisection on isentropic relation)."""
    lo, hi = 1e-6, 0.5
    f = lambda pr: (( (2/(g+1))**(1/(g-1)) * pr**(-1/g) ) / math.sqrt((g+1)/(g-1)*(1 - pr**((g-1)/g))))
    for _ in range(200):
        mid = 0.5*(lo + hi)
        if f(mid) > eps: lo = mid
        else: hi = mid
    return 0.5*(lo + hi)

def cf_vac(eps, g=GAM):
    pr = area_ratio_to_pe(eps, g)
    G = math.sqrt(g)*(2/(g+1))**((g+1)/(2*(g-1)))
    return G*math.sqrt(2*g/(g-1)*(1 - pr**((g-1)/g))) / G * 1.0 if False else \
           math.sqrt(2*g*g/(g-1)*(2/(g+1))**((g+1)/(g-1))*(1 - pr**((g-1)/g))) + eps*pr, pr

def grain_curves(perf, nsteps=240):
    disk = Point(0, 0).buffer(Ro, resolution=160)
    a0 = perf.area; ws, P, A = [], [], []
    wmax = 0.075
    for k in range(nsteps + 1):
        w = wmax*k/nsteps
        b = perf.buffer(w, resolution=32)
        inside = b.boundary.intersection(disk.buffer(-1e-6))
        ws.append(w); P.append(inside.length); A.append(b.intersection(disk).area - a0)
    return np.array(ws), np.array(P), np.array(A), a0, disk.area

P_EXT = 1.2e6         # below this chamber pressure the composite propellant stops burning (sliver left unburnt)
def march(ws, P, L, At0, ad, a0, erosion=4.0e-5, dt=0.02):
    t, w, rt = 0.0, 0.0, math.sqrt(At0/math.pi)
    rows = []
    while w < ws[-1] and t < 60:
        per = float(np.interp(w, ws, P)); Ab = per*L
        if Ab < 1e-3: break
        At = math.pi*rt*rt
        pc = (RHO*a_br*CSTAR*Ab/At)**(1/(1 - N_EXP))
        r = a_br*pc**N_EXP
        if pc < P_EXT and t > 5: break
        rows.append((t, pc, RHO*r*Ab, Ab, At, w))
        step = min(dt, 0.0005/r)
        w += r*step; t += step; rt += erosion*step
    return rows
