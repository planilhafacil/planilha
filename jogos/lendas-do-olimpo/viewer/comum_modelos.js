// ---------------------------------------------------------------- Molang e chaves
function molang(expr, q) {
  if (typeof expr === 'number') return expr;
  let s = String(expr).toLowerCase()
    .replace(/query\.property\('([^']+)'\)/g, (m, a) => 'q.prop("' + a + '")')
    .replace(/math\.sin\(/g, 'S(').replace(/math\.cos\(/g, 'C(').replace(/math\.max\(/g, 'Math.max(').replace(/math\.min\(/g, 'Math.min(').replace(/math\.abs\(/g, 'Math.abs(')
    .replace(/query\.([a-z_]+)/g, 'q.$1').replace(/variable\.([a-z_]+)/g, '(q.v.$1||0)');
  const S = (a) => Math.sin(a * D2R), C = (a) => Math.cos(a * D2R);
  try { return Function('q', 'S', 'C', 'return (' + s + ')')(q, S, C); } catch (e) { console.error('molang', expr, e); return 0; }
}
function chaves(obj, t, q) {
  const ks = Object.keys(obj).map((k) => [+k, obj[k]]).sort((a, b) => a[0] - b[0]);
  const val = (i) => { const v = ks[Math.max(0, Math.min(ks.length - 1, i))][1]; return (Array.isArray(v) ? v : (v.post || v.pre)).map((e) => molang(e, q)); };
  if (t <= ks[0][0]) return val(0);
  if (t >= ks[ks.length - 1][0]) return val(ks.length - 1);
  let i = 0; while (i < ks.length - 2 && t > ks[i + 1][0]) i++;
  const f = (t - ks[i][0]) / (ks[i + 1][0] - ks[i][0]);
  const liso = !Array.isArray(ks[i][1]) && ks[i][1].lerp_mode === 'catmullrom';
  const p1 = val(i), p2 = val(i + 1);
  if (!liso) return p1.map((a, j) => a + (p2[j] - a) * f);
  const p0 = val(i - 1), p3 = val(i + 2);
  return p1.map((_, j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * f + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * f * f + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * f * f * f));
}

// ---------------------------------------------------------------- modelos Bedrock
function faceUV(geo, uv) { const w = geo.texture_width, h = geo.texture_height; const [u, v] = uv.uv, [sw, sh] = uv.uv_size; return [u / w, v / h, (u + sw) / w, (v + sh) / h]; }
function makeCube(c, geo, mat) {
  const sx = c.size[0], sy = c.size[1], sz = c.size[2], inf = c.inflate || 0;
  const g = new THREE.BoxGeometry(Math.max(sx + 2 * inf, 0.001), Math.max(sy + 2 * inf, 0.001), Math.max(sz + 2 * inf, 0.001));
  const order = ['west', 'east', 'up', 'down', 'south', 'north'];
  const uvAttr = g.attributes.uv;
  for (let f = 0; f < 6; f++) {
    const fu = c.uv[order[f]];
    if (!fu) { for (let k = 0; k < 4; k++) uvAttr.setXY(f * 4 + k, 0, 0); continue; }
    const [u0, v0, u1, v1] = faceUV(geo, fu);
    uvAttr.setXY(f * 4 + 0, u0, 1 - v0); uvAttr.setXY(f * 4 + 1, u1, 1 - v0); uvAttr.setXY(f * 4 + 2, u0, 1 - v1); uvAttr.setXY(f * 4 + 3, u1, 1 - v1);
  }
  const m = new THREE.Mesh(g, mat);
  const cx = -(c.origin[0] + sx / 2), cy = c.origin[1] + sy / 2, cz = c.origin[2] + sz / 2;
  if (c.rotation) {
    const pv = c.pivot, piv = new THREE.Group(); piv.position.set(-pv[0], pv[1], pv[2]);
    piv.rotation.set(-c.rotation[0] * D2R, -c.rotation[1] * D2R, c.rotation[2] * D2R, 'ZYX');
    m.position.set(cx + pv[0], cy - pv[1], cz - pv[2]); piv.add(m); return piv;
  }
  m.position.set(cx, cy, cz); return m;
}
const IMGS = {};
function build(id) {
  const d = DATA[id], geo = d.geo['minecraft:geometry'][0], desc = geo.description;
  const tex = new THREE.Texture(IMGS[id]); tex.needsUpdate = true; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.encoding = THREE.sRGBEncoding; tex.flipY = true;
  const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide });
  const root = new THREE.Group(), bones = {};
  for (const b of geo.bones) { const grp = new THREE.Group(); grp.userData = { b }; bones[b.name] = grp; }
  for (const b of geo.bones) {
    const grp = bones[b.name], par = b.parent ? bones[b.parent] : null, pp = par ? par.userData.b.pivot : [0, 0, 0];
    grp.userData.pos0 = [-(b.pivot[0] - pp[0]), b.pivot[1] - pp[1], b.pivot[2] - pp[2]];
    grp.position.set(...grp.userData.pos0);
    grp.userData.base = b.rotation || [0, 0, 0];
    for (const c of (b.cubes || [])) { const m = makeCube(c, desc, mat); m.position.x += b.pivot[0]; m.position.y -= b.pivot[1]; m.position.z -= b.pivot[2]; grp.add(m); }
    (par || root).add(grp);
  }
  return { root, bones, anims: d.anims, id };
}
