import math, json, pickle
import numpy as np
from ballistics import *
from final import D, GR, perf, EPS, T_CASE, T_LINER, R_SKIN, A0, AD
from shapely.geometry import Point

fl = D['fl']; t = D['t']; rec = fl['rec']
L, At0, Ae = D['L'], D['At0'], D['Ae']
Rt = math.sqrt(At0/math.pi); Re = math.sqrt(Ae/math.pi)

# ---- nozzle contour: throat at x=0, +x downstream (toward exit). 80% Rao-style bell + 30 deg conical convergent
th_n, th_e = math.radians(24), math.radians(8)
Ln = D['Ld']
Nx, Ny = 0.382*Rt*math.sin(th_n), Rt + 0.382*Rt*(1 - math.cos(th_n))
tn, te = math.tan(th_n), math.tan(th_e)
Qx = (Re - Ny + tn*Nx - te*Ln)/(tn - te); Qy = Ny + tn*(Qx - Nx)
pts = []                                   # (axial from exit plane y, radius) listed exit -> throat -> entrance
for i in range(0, 25):                     # Rao-style parabola = quadratic Bezier N -> E, listed exit -> N
    s_ = 1 - i/24
    x = (1 - s_)**2*Nx + 2*s_*(1 - s_)*Qx + s_**2*Ln
    r = (1 - s_)**2*Ny + 2*s_*(1 - s_)*Qy + s_**2*Re
    pts.append((Ln - x, r))
for i in range(1, 9):                      # throat downstream arc N -> throat
    ang = th_n*(1 - i/8)
    pts.append((Ln - 0.382*Rt*math.sin(ang), Rt + 0.382*Rt*(1 - math.cos(ang))))
th_c = math.radians(30); Rcv = 0.085
for i in range(1, 9):                      # throat upstream arc (1.5 Rt)
    ang = th_c*i/8
    pts.append((Ln + 1.5*Rt*math.sin(ang), Rt + 1.5*Rt*(1 - math.cos(ang))))
y_arc, r_arc = pts[-1]
Lc = (Rcv - r_arc)/math.tan(th_c)
pts.append((y_arc + Lc*math.cos(th_c) if False else y_arc + (Rcv - r_arc)/math.tan(th_c), Rcv))
pts = [(round(p[0], 5), round(p[1], 5)) for p in pts]
y_entr = pts[-1][0]

# ---- layout (m, nozzle exit plane = 0)
y_c0 = Ln + 0.02; Lcase = L + 0.12; y_c1 = y_c0 + Lcase; y_g0 = y_entr + 0.012; y_g1 = y_g0 + L
total_len = y_c1 + 0.5 + 0.9 + 1.1

# ---- contours: perforation + burn-back fronts
disk = Point(0, 0).buffer(Ro, resolution=128)
def ring_pts(g, tol=0.00012):
    out = []
    geoms = list(g.geoms) if hasattr(g, 'geoms') else [g]
    for gg in geoms:
        if gg.is_empty: continue
        gg = gg.simplify(tol)
        out.append([[round(x, 5), round(y, 5)] for x, y in gg.coords])
    return out
perf_ring = ring_pts(perf.exterior, 0.00008)
contours = {}
for wmm in (6, 12, 18, 24, 30, 36, 42):
    front = perf.buffer(wmm/1000, resolution=32).boundary.intersection(disk.buffer(-1e-6))
    contours[str(wmm)] = ring_pts(front, 0.00012)

# ---- performance summary
imp = float(np.trapezoid(D['Fvac'], t)); mb = D['mburn']
Fsl0 = D['Fvac'][0] - 101325*Ae
acc = (rec[:, 4]/ rec[:, 3])/G0                       # thrust-only g (not subtracting drag)
i_acc = int(np.argmax(acc))
meop = 5.4e6; sig_h = meop*(R_SKIN - T_CASE)/T_CASE
# rail exit speed: 6 m rail, integrate with sim record
v_rail = None
for r_ in rec:
    if r_[1] >= 6.0: v_rail = r_[2]; break
# ---- tb92 / action time
cum = D['cum']; tb92 = float(np.interp(0.92*mb, cum, t))
t_web = float(t[np.argmax(D['md'] < 0.5*D['md'].max())]) if (D['md'] < 0.5*D['md'].max()).any() else float(t[-1])
t10 = float(t[np.where(D['Fvac'] > 0.1*D['Fvac'].max())[0][-1]])
summary = dict(
    L=round(L, 3), Ro=Ro, mp_loaded=round(D['mp'], 1), mp_burned=round(mb, 1), sliver=round(D['mp'] - mb, 1), loading=round((AD - A0)/AD, 3),
    rho=RHO, cstar=CSTAR, n=N_EXP, r_ref=R_REF, p_ref=P_REF, gamma=GAM, eps=EPS, eta_cf=ETA_CF,
    throat_d=round(2*Rt*1000, 1), exit_d=round(2*Re*1000, 1), nozzle_len=round(Ln, 3), pe_ratio=round(D['pr'], 4), cf_vac=round(D['cfv'], 3),
    pc_start=round(float(D['pc'][0])/1e6, 2), pc_max=round(float(D['pc'].max())/1e6, 2), pc_mean=round(float(np.mean(D['pc'][t < tb92]))/1e6, 2),
    t_b92=round(tb92, 1), t_action=round(t10, 1), t_end=round(float(t[-1]), 1),
    F_vac_max=round(float(D['Fvac'].max())/1e3, 2), F_sl0=round(Fsl0/1e3, 2),
    impulse=round(imp/1e3, 1), isp_vac=round(imp/(mb*G0), 1), isp_sl0=round(Fsl0/(D['md'][0]*G0), 1),
    port_throat=round(A0/At0, 2), port_area_cm2=round(A0*1e4, 1),
    meop=meop/1e6, hoop=round(sig_h/1e6, 0), fs_yield=round(276e6/sig_h, 2), fs_burst=round(310e6/sig_h, 2),
    mass_motor_inert=round(D['mi'], 1), mass_dry=round(D['dry'], 1), mass_liftoff=round(D['dry'] + mb, 1), mass_burnout=round(D['dry'], 1),
    mass_frac_motor=round(D['mp']/(D['mp'] + D['mi']), 3),
    twr0=round(fl['twr0'], 2), a_max_g=round(float(acc.max()), 1), v_rail=round(float(v_rail), 1),
    apogee=round(fl['apogee']/1000, 2), t_ap=round(fl['t_ap'], 1), maxq=round(fl['maxq'][0]/1000, 0), maxq_t=round(fl['maxq'][1], 1), vmax=round(fl['vmax']), mach=round(fl['mach'], 2),
    layout=dict(y_c0=round(y_c0, 4), y_c1=round(y_c1, 4), y_g0=round(y_g0, 4), y_g1=round(y_g1, 4), total=round(total_len, 3), y_entr=y_entr, t_case=T_CASE, t_liner=T_LINER, R=R_SKIN),
    grain=GR,
)
out = dict(summary=summary, nozzle=pts, perf=perf_ring, contours=contours, table=D['tab'], Ae=Ae, mass=dict(motor=D['m'], other=D['o'], margin=round(D['margin'], 1), sliver=round(D['mp'] - mb, 1)), Rt=Rt, Re=Re)
json.dump(out, open('motor.json', 'w'), separators=(',', ':'))
print(json.dumps(summary, indent=1)[:3500])
print('motor.json bytes', len(json.dumps(out, separators=(',', ':'))))
