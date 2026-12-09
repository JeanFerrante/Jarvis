/*BUILD_START*/
/* MOTOR = output of the motor design study (grain, nozzle, thrust curve, masses). */
const MOTOR = /*MOTOR_JSON*/null;
const SPEC = { D: 0.25, R: 0.125, payload: 25 };
function makeMats(THREE){
  const DS = THREE.DoubleSide;
  const std = (name, color, rough, metal, extra) => {
    const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra || {}));
    m.name = name; return m;
  };
  return {
    white:    std('Airframe_White', 0xf1efe8, 0.42, 0.04, { side: DS }),
    orange:   std('Orange_Band',    0xff5a1f, 0.45, 0.05, { side: DS }),
    graphite: std('Graphite',       0x2b2f36, 0.5,  0.3,  { side: DS }),
    steel:    std('Aluminium_Machined', 0x9aa0aa, 0.32, 0.9, { side: DS }),
    cphen:    std('Carbon_Phenolic', 0x3a2a22, 0.85, 0.05, { side: DS }),
    graphIns: std('Graphite_Throat', 0x15161a, 0.6,  0.2,  { side: DS }),
    gold:     std('Payload_Gold',   0xd9a441, 0.28, 0.9,  { side: DS }),
    grain:    std('Propellant',     0xb98d5a, 0.9,  0.0,  { side: DS }),
    inhib:    std('Inhibitor',      0x4d5560, 0.9,  0.0,  { side: DS }),
    liner:    std('Insulation_Liner', 0x6b4f3a, 0.95, 0.0, { side: DS }),
    pcb:      std('PCB',            0x1f9a56, 0.5,  0.2,  { side: DS }),
    battery:  std('Battery',        0x2a55b0, 0.6,  0.1,  { side: DS }),
    glass:    std('Glass',          0x0a1220, 0.08, 0.8,  { side: DS }),
    chute:    std('Parachute',      0xff8a2a, 0.8,  0.0,  { side: DS }),
    red:      std('Igniter_Red',    0xd8322b, 0.6,  0.1,  { side: DS })
  };
}
function makeRocket(THREE, M){
  const LO = MOTOR.summary.layout, R = LO.R;
  const yc0 = LO.y_c0, yc1 = LO.y_c1, yg0 = LO.y_g0, yg1 = LO.y_g1;
  const Lcase = yc1 - yc0, yAv1 = yc1 + 0.5, yPl1 = yAv1 + 0.9, yTip = yPl1 + 1.1;
  const Ro = MOTOR.summary.Ro;
  const root = new THREE.Group(); root.name = 'KARMAN-120';
  const skin = new THREE.Group(); skin.name = 'Airframe';
  const inner = new THREE.Group(); inner.name = 'Internals';
  const finsG = new THREE.Group(); finsG.name = 'Fins';
  root.add(skin, inner, finsG);
  const add = (parent, geo, mat, name, x, y, z) => {
    const m = new THREE.Mesh(geo, mat); m.name = name; m.position.set(x || 0, y || 0, z || 0); parent.add(m); return m;
  };
  const cyl = (r, h, open) => new THREE.CylinderGeometry(r, r, h, 64, 1, open !== false);
  const V2 = a => a.map(p => new THREE.Vector2(p[0], p[1]));
  const ring = (rin, rout, y, parent, mat, name) => {
    const g = new THREE.RingGeometry(rin, rout, 64); g.rotateX(-Math.PI / 2); return add(parent, g, mat, name, 0, y, 0);
  };

  /* --- nozzle: flow path from the design study; carbon-phenolic liner, aluminium shell, graphite throat insert --- */
  const fp = MOTOR.nozzle;                                   // [y, r] exit -> throat -> entrance
  const Ln = MOTOR.summary.nozzle_len;
  add(skin, new THREE.LatheGeometry(V2(fp.map(p => [p[1], p[0]])), 72), M.cphen, 'Nozzle_Liner');
  add(skin, new THREE.LatheGeometry(V2(fp.map(p => [p[1] + 0.011, p[0]])), 72), M.steel, 'Nozzle_Shell');
  { // graphite throat insert: a ring following the flow path around the throat
    const seg = fp.filter(p => Math.abs(p[0] - Ln) < 0.035);
    const prof = seg.map(p => [p[1], p[0]]);
    const top = seg[seg.length - 1], bot = seg[0];
    prof.push([top[1] + 0.03, top[0]], [bot[1] + 0.03, bot[0]], [bot[1], bot[0]]);
    add(skin, new THREE.LatheGeometry(V2(prof), 72), M.graphIns, 'Throat_Insert');
  }
  const lip = new THREE.TorusGeometry(MOTOR.Re + 0.011, 0.005, 10, 72); lip.rotateX(Math.PI / 2);
  add(skin, lip, M.steel, 'Nozzle_Lip');

  /* --- aft skirt and motor case --- */
  add(skin, cyl(R, yc0), M.graphite, 'Aft_Skirt', 0, yc0 / 2, 0);
  add(skin, cyl(R, Lcase), M.white, 'Motor_Case', 0, yc0 + Lcase / 2, 0);
  add(skin, cyl(R + 0.0025, 0.10), M.orange, 'Band_Motor_Aft', 0, yc0 + 0.34, 0);
  add(skin, cyl(R + 0.0025, 0.05), M.orange, 'Band_Motor_Fwd', 0, yc1 - 0.14, 0);
  add(skin, cyl(R + 0.002, 0.012), M.graphite, 'Seam_0', 0, yc0, 0);

  /* --- avionics, payload, nose --- */
  add(skin, cyl(R, 0.5), M.white, 'Avionics_Bay', 0, yc1 + 0.25, 0);
  add(skin, cyl(R + 0.002, 0.012), M.graphite, 'Seam_1', 0, yc1, 0);
  add(skin, cyl(R + 0.002, 0.012), M.graphite, 'Seam_2', 0, yAv1, 0);
  add(skin, cyl(R, 0.9), M.graphite, 'Payload_Bay', 0, yAv1 + 0.45, 0);
  add(skin, cyl(R + 0.0025, 0.03), M.orange, 'Band_Payload', 0, yPl1 - 0.05, 0);
  for (const s of [1, -1]) {
    const g = new THREE.CylinderGeometry(0.032, 0.032, 0.012, 32); g.rotateZ(Math.PI / 2);
    add(skin, g, M.glass, 'Port_' + (s > 0 ? 'A' : 'B'), s * (R + 0.003), yAv1 + 0.45, 0);
  }
  add(skin, new THREE.BoxGeometry(0.012, 0.2, 0.12), M.graphite, 'Hatch', 0, yc1 + 0.25, R + 0.002);
  for (const s of [1, -1]) add(skin, new THREE.BoxGeometry(0.01, 0.16, 0.03), M.graphite, 'Antenna', s * (R + 0.004), yc1 + 0.25, 0);

  const L = 1.1, rho = (R * R + L * L) / (2 * R);
  const ogive = x => Math.sqrt(Math.max(0, rho * rho - (L - x) * (L - x))) + R - rho;   // x from tip
  const nosePts = (x0, x1, n) => { const a = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; a.push([Math.max(0, ogive(x)), yTip - x]); } return a; };
  add(skin, new THREE.LatheGeometry(V2(nosePts(1.1, 0.22, 40)), 64), M.white, 'Nose_Cone');
  add(skin, new THREE.LatheGeometry(V2(nosePts(0.22, 0, 14)), 64), M.orange, 'Nose_Tip');

  /* --- fins (4x clipped delta), root chord on the aft skirt and case --- */
  const fs = new THREE.Shape();
  fs.moveTo(R - 0.01, 0.06); fs.lineTo(R + 0.50, 0.06); fs.lineTo(R + 0.50, 0.38); fs.lineTo(R - 0.01, 1.16); fs.closePath();
  const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, steps: 1 });
  fg.translate(0, 0, -0.007);
  for (let k = 0; k < 4; k++) {
    const th = k * Math.PI / 2;
    add(finsG, fg, M.graphite, 'Fin_' + (k + 1)).rotation.y = th;
    add(finsG, new THREE.BoxGeometry(0.08, 0.30, 0.0185), M.orange, 'Fin_Tip_' + (k + 1),
      Math.cos(th) * (R + 0.46), 0.22, -Math.sin(th) * (R + 0.46)).rotation.y = th;
  }

  /* --- rail lugs (45 deg, between fins) --- */
  for (const y of [yc0 + 0.85, yc1 - 0.45]) {
    const lug = add(skin, new THREE.BoxGeometry(0.05, 0.045, 0.035), M.steel, 'Rail_Lug', Math.cos(Math.PI / 4) * (R + 0.02), y, Math.sin(Math.PI / 4) * (R + 0.02));
    lug.rotation.y = -Math.PI / 4;
  }

  /* --- internals: liner, grain (finocyl, from the design study), closures, igniter --- */
  const Rci = R - LO.t_case;
  add(inner, cyl(Rci - 0.0004, yg1 - yg0 + 0.02), M.liner, 'Insulation_Liner', 0, (yg0 + yg1) / 2 + 0.005, 0);
  { // aft bulkhead / retainer plate and forward closure
    ring(0.085, Rci, LO.y_entr + 0.004, inner, M.steel, 'Aft_Closure_Plate');
    add(inner, cyl(Rci, 0.10), M.steel, 'Aft_Closure_Ring', 0, yc0 + 0.06, 0);
    const dome = new THREE.SphereGeometry(Rci, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    add(inner, dome, M.steel, 'Forward_Closure', 0, yc1 - 0.012, 0).scale.set(1, 0.32, 1);
  }
  const shape = new THREE.Shape(); shape.absarc(0, 0, Ro, 0, Math.PI * 2, false);
  const ringPts = MOTOR.perf[0].map(p => new THREE.Vector2(p[0], p[1]));
  shape.holes.push(new THREE.Path(ringPts));
  const gGeo = new THREE.ExtrudeGeometry(shape, { depth: yg1 - yg0, bevelEnabled: false, curveSegments: 96, steps: 1 });
  gGeo.rotateX(-Math.PI / 2); gGeo.translate(0, yg0, 0);
  add(inner, gGeo, M.grain, 'Propellant_Grain');
  for (const y of [yg0 - 0.004, yg1]) {                      // bonded end inhibitors
    const ig = new THREE.ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: false, curveSegments: 96, steps: 1 });
    ig.rotateX(-Math.PI / 2); ig.translate(0, y, 0); add(inner, ig, M.inhib, 'Grain_Inhibitor');
  }
  add(inner, new THREE.CylinderGeometry(0.02, 0.02, 0.5, 24), M.red, 'Igniter_Pyrogen', 0, yg1 - 0.25, 0);
  add(inner, new THREE.CylinderGeometry(0.012, 0.012, 0.06, 16), M.gold, 'Igniter_Initiator', 0, yg1 + 0.0, 0);

  for (let i = 0; i < 3; i++) add(inner, new THREE.CylinderGeometry(0.10, 0.10, 0.012, 40), M.pcb, 'PCB_' + (i + 1), 0, yc1 + 0.11 + i * 0.11, 0);
  add(inner, new THREE.BoxGeometry(0.11, 0.09, 0.15), M.battery, 'Battery', 0.03, yc1 + 0.44, 0);
  add(inner, new THREE.CylinderGeometry(0.012, 0.012, 0.14, 12), M.gold, 'Antenna_Mast', -0.06, yc1 + 0.40, 0);
  add(inner, cyl(0.075, 0.62, false), M.gold, 'Instrument', 0, yAv1 + 0.37, 0);
  add(inner, new THREE.CylinderGeometry(0.1, 0.1, 0.02, 40), M.steel, 'Mount_Lower', 0, yAv1 + 0.04, 0);
  add(inner, new THREE.CylinderGeometry(0.1, 0.1, 0.02, 40), M.steel, 'Mount_Upper', 0, yPl1 - 0.08, 0);
  add(inner, new THREE.CylinderGeometry(0.04, 0.075, 0.1, 32), M.glass, 'Sensor_Head', 0, yPl1 - 0.17, 0);
  add(inner, cyl(0.095, 0.55, false), M.chute, 'Recovery_Canister', 0, yPl1 + 0.30, 0);

  return {
    root, skin, inner, fins: finsG, R, total: yTip, Lcase, yc0, yc1, yg0, yg1, yAv1, yPl1,
    anchors: {
      nose:    new THREE.Vector3(0, yPl1 + 0.62, 0),
      payload: new THREE.Vector3(0, yAv1 + 0.45, 0),
      avionics:new THREE.Vector3(0, yc1 + 0.25, 0),
      motor:   new THREE.Vector3(0, (yc0 + yc1) / 2 + 0.35, 0),
      fins:    new THREE.Vector3(0, 0.62, 0),
      nozzle:  new THREE.Vector3(0, 0.07, 0)
    }
  };
}
/*BUILD_END*/
