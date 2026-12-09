import math, json, sys
import numpy as np
from ballistics import *
from flight import fly

EPS = 8.0
GR = dict(N=6, rb=0.0323, sw=0.0243, Rs=0.0717, fil=0.006)
perf = finocyl_perf(GR['N'], GR['rb'], GR['sw'], GR['Rs'], GR['fil'], Ro)
WS, PP, AA, A0, AD = grain_curves(perf)

# ---- mass model (bottom-up, kg) ------------------------------------------------------------
R_SKIN, T_CASE, T_LINER = 0.125, 0.0035, 0.0025
def mass_model(L, At0, Ae):
    Rt = math.sqrt(At0/math.pi); Re = math.sqrt(Ae/math.pi)
    Ld = 0.8*(Re - Rt)/math.tan(math.radians(15))
    Lcase = L + 0.12
    m = {}
    m['Case tube (6061-T6, 3.5 mm)'] = 2700*2*math.pi*(R_SKIN - T_CASE/2)*T_CASE*Lcase
    m['Insulation liner (2.5 mm EPDM-class)'] = 1100*2*math.pi*(Ro + T_LINER/2)*T_LINER*L + 0.6
    m['Forward closure + igniter boss'] = 2.0
    m['Aft closure + nozzle retainer'] = 3.5
    m['Nozzle (graphite insert, C-phenolic liner, Al shell)'] = 0.9 + 0.45 + 0.63 + 1.0
    m['Igniter, harness, inhibitors'] = 0.8
    motor_inert = sum(m.values())
    o = {}
    o['Science payload'] = 25.0
    o['Avionics bay (structure + electronics + battery)'] = 6.5
    o['Payload bay shell'] = 4.0
    o['Nose cone + recovery system'] = 7.5
    o['Fins (4x carbon/epoxy sandwich)'] = 6.4
    o['Fasteners, rail buttons, paint, wiring'] = 3.0
    other = sum(o.values())
    margin = 0.10*(other - 25.0 + motor_inert)
    return m, o, motor_inert, other, margin, Ld

def build(L):
    Ab0 = PP[0]*L
    At0 = RHO*a_br*CSTAR*Ab0/(4.0e6)**(1 - N_EXP)
    rows = np.array(march(WS, PP, L, At0, AD, A0))
    t, pc, md, Ab, At, w = rows.T
    mp = RHO*L*(AD - A0)
    cum = np.concatenate([[0], np.cumsum(0.5*(md[1:] + md[:-1])*np.diff(t))])
    mburn = cum[-1]
    cfv, pr = cf_vac(EPS)
    Ae = EPS*At0
    Fvac = ETA_CF*cfv*pc*At
    tt = np.arange(0, t[-1], 0.2)
    tab = dict(t=tt.round(2).tolist(), pc=np.interp(tt, t, pc).round(0).tolist(), mdot=np.interp(tt, t, md).round(4).tolist(), Fvac=np.interp(tt, t, Fvac).round(1).tolist())
    m, o, mi, other, margin, Ld = mass_model(L, At0, Ae)
    dry = mi + other + margin + (mp - mburn)          # unburnt sliver stays on board
    curves = dict(table=tab, Ae=Ae, mp=mburn)
    r = fly(dry, curves)
    return dict(L=L, At0=At0, Ae=Ae, mp=mp, mburn=mburn, t=t, pc=pc, md=md, Fvac=Fvac, cfv=cfv, pr=pr, tab=tab, m=m, o=o, mi=mi, other=other, margin=margin, Ld=Ld, dry=dry, fl=r, cum=cum)

lo, hi = 2.1, 2.9
for _ in range(14):
    mid = 0.5*(lo + hi); r = build(mid)
    if r['fl']['apogee'] < 120500: lo = mid
    else: hi = mid
D = build(round(0.5*(lo + hi), 3))
fl = D['fl']; t = D['t']
print("grain length", D['L'], "m  propellant loaded", round(D['mp'], 1), "kg  burned", round(D['mburn'], 1), "kg  sliver", round(D['mp'] - D['mburn'], 1))
print("dry (incl sliver)", round(D['dry'], 1), "kg  motor inert", round(D['mi'], 1), " other", round(D['other'], 1), " margin", round(D['margin'], 1), " liftoff", round(D['dry'] + D['mburn'], 1))
print("throat dia mm", round(2000*math.sqrt(D['At0']/math.pi), 1), " exit dia mm", round(2000*math.sqrt(D['Ae']/math.pi), 1), " nozzle length m", round(D['Ld'], 3))
print("t_end", round(t[-1], 1), " Pc max", round(D['pc'].max()/1e6, 2), " F_vac max kN", round(D['Fvac'].max()/1e3, 2), " impulse kNs", round(np.trapezoid(D['Fvac'], t)/1e3, 1))
print("apogee", round(fl['apogee']/1000, 2), "km at", round(fl['t_ap']), "s  maxq", round(fl['maxq'][0]/1000), "kPa  Mach", round(fl['mach'], 2), " vmax", round(fl['vmax']), " TWR0", round(fl['twr0'], 2))
rec = fl['rec']
acc = np.gradient(rec[:, 2], rec[:, 0]); gl = (D['Fvac']).max()
print("max thrust/weight at burnout approx g:", round(D['Fvac'][-5]/ (D['dry']*G0), 1))
import pickle; pickle.dump(D, open('final.pkl', 'wb'))
for k, v in D['m'].items(): print(f"  {k}: {v:.1f}")
for k, v in D['o'].items(): print(f"  {k}: {v:.1f}")
