// põe a gente (modelos do add-on) no mundo da prévia
function boneco(id, x, y, z, vira = 0, o = {}) {
  if (!window.DATA[id]) { console.error('sem modelo', id); return null; }
  const m = build(id); m.root.traverse((q) => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } });
  for (const [n, g] of Object.entries(m.bones)) { const r = (o.pose && o.pose[n]) || g.userData.base; g.rotation.set(-r[0] * D2R, -r[1] * D2R, r[2] * D2R, 'ZYX'); }
  const g = new THREE.Group(); g.add(m.root); g.scale.setScalar((o.s || 1) * (window.DATA[id].esc || 1) * .94 / 16); g.position.set(x, y, z); g.rotation.set((o.rx || 0) * D2R, Math.PI - vira * D2R, (o.rz || 0) * D2R, 'YXZ'); (o.em || scene).add(g); return m;
}
const POSES = { sentado: { right_leg: [85, 0, 0], left_leg: [85, 0, 0], right_arm: [-40, 0, 0], left_arm: [-40, 0, 0] } };
function porGente(L) {
  L.forEach((p, i) => {
    let id = p.tipo; if (p.tipo === 'espartano' && p.pose === 'estoca') id = 'espartano_estoca'; if (p.tipo === 'espartano' && p.pose === 'parado') id = 'espartano_parado'; if (id === 'hilota') id = 'campones';
    boneco(id, p.x + .5, p.y - (p.pose === 'sentado' ? .62 : 0), p.z + .5, p.vira, { pose: p.pose === 'sentado' ? { right_leg: [-85, 0, 4], left_leg: [-85, 0, -4] } : undefined });
  });
}

function cenaDaVila(nome) {
  if (P.get('defesa')) {   // espartanos defendendo a ágora dos plebeus
    const L = [['espartano_estoca', -1.4, 7.6, 268], ['espartano', -3.2, 5.6, 280], ['capitao', -4.4, 8.4, 262], ['espartano_estoca', -.9, 4.2, 275]], I = [['m_automato', 1.7, 7.4, 90], ['m_aracne', 2.6, 4.4, 80], ['m_feiticeira', 5, 8, 98], ['m_sombra', 5.4, 5.4, 92]];
    for (const [id, x, z, v] of L.concat(I)) boneco(id, x, 1, z, v);
    for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.07, .07, .07), new THREE.MeshBasicMaterial({ color: [0xfff1a0, 0xffc04a][i % 2] })); m.position.set(.45 + Math.sin(i * 2.4) * .35, 2.2 + (i % 5) * .17, (i % 2 ? 7.4 : 4.3) + Math.cos(i * 1.7) * .35); scene.add(m); }
  }
  if (nome === 'litoral') { const B = (id, x, z, vira, o) => boneco(id, x, -.12, z, vira, { s: 1 / .94, ...o }); B('trirreme', -13.5, 38.5, 90, { rz: 1 }); B('argo', 12.6, 25, 0, { rz: -1 }); B('barquinho', -13.5, 15, 200); B('barquinho', -1.6, 14, 20); boneco('barquinho', 6.4, .5, 4.2, 70, { s: 1 / .94, rz: 14 }); }
}
