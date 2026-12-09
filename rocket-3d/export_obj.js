// Builds the same rocket as the web page and writes Wavefront OBJ + MTL (metres, Y up, nose toward +Y).
const fs = require('fs'), path = require('path');
const THREE = require('./node_modules/three/build/three.js');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const block = html.split('/*BUILD_START*/')[1].split('/*BUILD_END*/')[0];
const { makeMats, makeRocket, SPEC } = new Function('THREE', block + '\nreturn { makeMats, makeRocket, SPEC };')(THREE);
const rk = makeRocket(THREE, makeMats(THREE));
rk.root.updateMatrixWorld(true);

const outDir = process.argv[2];
const base = 'karman-120';
let obj = '# KARMAN-120 sounding rocket, concept model. Units: metres. Y up, nose at +Y, nozzle exit at y=0.\n# Groups: Airframe, Fins, Internals (hide Internals for an exterior-only model).\nmtllib ' + base + '.mtl\n';
let vBase = 1, nBase = 1; const used = new Map();
const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
let tris = 0;
rk.root.traverse(o => {
  if (!o.isMesh) return;
  const g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal, idx = g.index;
  nm.getNormalMatrix(o.matrixWorld);
  const grp = o.parent && o.parent.name ? o.parent.name : 'Part';
  obj += 'g ' + grp + '_' + o.name + '\nusemtl ' + o.material.name + '\n';
  used.set(o.material.name, o.material);
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); obj += 'v ' + v.x.toFixed(5) + ' ' + v.y.toFixed(5) + ' ' + v.z.toFixed(5) + '\n'; }
  for (let i = 0; i < nor.count; i++) { n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); obj += 'vn ' + n.x.toFixed(4) + ' ' + n.y.toFixed(4) + ' ' + n.z.toFixed(4) + '\n'; }
  const count = idx ? idx.count : pos.count;
  for (let i = 0; i < count; i += 3) {
    const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
    obj += 'f ' + (vBase + a) + '//' + (nBase + a) + ' ' + (vBase + b) + '//' + (nBase + b) + ' ' + (vBase + c) + '//' + (nBase + c) + '\n'; tris++;
  }
  vBase += pos.count; nBase += nor.count;
});
let mtl = '# KARMAN-120 materials\n';
used.forEach((m, name) => { const c = m.color; mtl += 'newmtl ' + name + '\nKd ' + c.r.toFixed(4) + ' ' + c.g.toFixed(4) + ' ' + c.b.toFixed(4) + '\nKa 0 0 0\nKs ' + (m.metalness * 0.8).toFixed(2) + ' ' + (m.metalness * 0.8).toFixed(2) + ' ' + (m.metalness * 0.8).toFixed(2) + '\nNs ' + Math.round((1 - m.roughness) * 200) + '\nd 1\nillum 2\n\n'; });
fs.writeFileSync(path.join(outDir, base + '.obj'), obj);
fs.writeFileSync(path.join(outDir, base + '.mtl'), mtl);
const box = new THREE.Box3().setFromObject(rk.root), size = box.getSize(new THREE.Vector3());
console.log('triangles', tris, 'size (m)', size.x.toFixed(2), size.y.toFixed(2), size.z.toFixed(2), 'materials', used.size);
