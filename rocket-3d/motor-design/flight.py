import math, json, sys
import numpy as np
sys.path.insert(0, '..')
G0 = 9.80665; RE = 6371000
def atm(h):
    if h<11000: T=288.15-0.0065*h; p=101325*(T/288.15)**5.2559
    elif h<20000: T=216.65; p=22632*math.exp(-9.80665*(h-11000)/(287.05*T))
    elif h<32000: T=216.65+0.001*(h-20000); p=5474.9*(T/216.65)**-34.163
    elif h<47000: T=228.65+0.0028*(h-32000); p=868.02*(T/228.65)**-12.201
    elif h<51000: T=270.65; p=110.91*math.exp(-9.80665*(h-47000)/(287.05*T))
    elif h<71000: T=270.65-0.0028*(h-51000); p=66.939*(T/270.65)**12.201
    elif h<86000: T=214.65-0.002*(h-71000); p=3.9564*(T/214.65)**17.082
    else: T=186.87; p=0.3734*math.exp(-(h-86000)/5800)
    return p/(287.05*T), math.sqrt(1.4*287.05*T), p
def cd(M):
    if M<0.8: return 0.30
    if M<1.2: return 0.30+0.25*(M-0.8)/0.4
    if M<2: return 0.55-0.20*(M-1.2)/0.8
    return max(0.28,0.35-0.03*(M-2))
def fly(m_dry, curves, D=0.25, verbose=False):
    tab = curves['table']; T = np.array(tab['t']); FV = np.array(tab['Fvac']); MD = np.array(tab['mdot']); Ae = curves['Ae']
    A = math.pi*D*D/4; dt = 0.01
    h = v = 0.0; m = m_dry + curves['mp']; step = 0; apT = None; maxq = (0, 0); rec = []
    tburn = T[-1]
    while True:
        t = step*dt; rho, a, p = atm(h); gr = G0*(RE/(RE + h))**2
        F = md = 0.0
        if t < tburn:
            F = max(0.0, np.interp(t, T, FV) - p*Ae); md = np.interp(t, T, MD)
        M = abs(v)/a; q = 0.5*rho*v*v; Dg = q*cd(M)*A*(1 if v >= 0 else -1)
        acc = (F - Dg)/m - gr
        if q > maxq[0]: maxq = (q, t)
        if step % 5 == 0: rec.append((t, h, v, m, F, M, q))
        v += acc*dt; h += v*dt; m -= md*dt; step += 1
        if v < 0 and apT is None: apT = t
        if apT is not None and t > apT + 2: break
    rec = np.array(rec)
    i = np.argmax(rec[:, 1])
    return dict(apogee=rec[i, 1], t_ap=rec[i, 0], maxq=maxq, vmax=rec[:, 2].max(), mach=rec[:, 5].max(), twr0=(np.interp(0, T, FV) - 101325*Ae)/((m_dry + curves['mp'])*G0), rec=rec)
if __name__ == "__main__":
    c = json.load(open('motor_curves.json'))
    for dry in (85, 90, 95, 100):
        r = fly(dry, c)
        print(dry, round(r['apogee']/1000, 1), 'km  t_ap', round(r['t_ap']), 'maxq', round(r['maxq'][0]/1000), 'kPa @', round(r['maxq'][1], 1), 's  vmax', round(r['vmax']), 'Mach', round(r['mach'], 2), 'TWR0', round(r['twr0'], 1))
