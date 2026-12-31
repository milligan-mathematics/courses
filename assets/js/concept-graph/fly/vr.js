// The concept graph in a headset. fly.js runs the world; this file supplies the hands, the boards and the menus.
import { THREE } from './engine.js';
import { HeadsetEngine } from './rig.js';
import { Panel, missed } from './panel.js';
import { Stage } from './stage.js';
export { HeadsetEngine };

const V3 = THREE.Vector3, INK = 'rgba(16,14,26,.9)', LINE = 'rgba(200,190,220,.35)', PER = 5; // connections on a board at a time
export function setup(F) {
  const { $, engine: e, sound, pref } = F;
  // Two boards hang in the world beside the idea you are at: what it says on the right, where you can go on the left. They never move while you read.
  const boards = new THREE.Group(), onBoard = new Stage(e), textP = onBoard.set(new Panel({ width: 430, size: 21, unit: 0.0027, bg: INK, edge: LINE, pad: 22 }), 29, 0, 2.05), waysP = onBoard.set(new Panel({ width: 430, size: 21, unit: 0.0027, bg: INK, edge: LINE, pad: 18 }), -29, 0, 2.05); boards.add(textP, waysP); boards.visible = false; F.group.add(boards);
  const stage = new Stage(e), sayP = stage.set(new Panel({ width: 500, size: 22, unit: 0.0029, anchor: 'top', align: 'center', bg: 'rgba(8,7,16,.8)', edge: 'rgba(0,0,0,0)', order: 1010 }), 0, -17);
  const hand = new THREE.Group(), handP = new Panel({ width: 360, size: 19, unit: 0.00066, anchor: 'bottom', bg: INK, edge: LINE }); hand.rotation.order = 'YXZ'; hand.add(handP);
  const tagP = new Panel({ width: 520, size: 23, anchor: 'top', align: 'center', edge: '#ffc857', bg: INK, order: 1005 }), menuP = new Panel({ width: 600, size: 20, unit: 0.0021, bg: INK, edge: LINE, order: 1050 });
  e.rig.add(stage, hand, menuP); F.group.add(tagP); stage.visible = hand.visible = false;

  let sayFor = 0, stamp = 0, page = 0, menu = null, seenAt = null, tagged = null;
  const hang = n => { const d = n.pos.clone().sub(e.head); boards.position.copy(e.head); boards.rotation.set(0, Math.atan2(-d.x, -d.z), 0); boards.scale.setScalar(F.S); vr.age = 0; };
  const vr = {
    missed, panels: { textP, waysP, sayP, handP, tagP, menuP, boards },
    say(h, s) { const me = ++vr.words; sayP.load(h).then(() => { if (me !== vr.words) return; sayP.set(h); sayFor = s; }); }, words: 0,
    slate() { const { title, from } = F.now(); handP.set(`${title ? `<b>${title}</b>` : '<b>Flying free</b>'}<div class="sub">${F.seen.size} of ${F.nodes.length} ideas visited</div><div class="sub"><b class="g">B</b> what it rests on, then where it leads<br><b class="g">A</b> ${from ? 'connect it from the flag' : 'plant a flag'} &nbsp; <b class="g">X</b> lights off<br><b class="g">Y</b> menu and places to go</div>`); },
    async info(n, ways = []) {
      const me = ++stamp; if (!n) { boards.visible = false; seenAt = null; return; } if (n !== seenAt) page = 0;
      const { plan } = F.now(), tour = plan && plan.stops[plan.k].n === n ? plan.stops[plan.k] : null, last = plan && plan.k === plan.stops.length - 1, some = ways.slice(page * PER, page * PER + PER); let head = '';
      const text = `<p class="sub"><span class="${F.strandOf(n)}">●</span> ${F.isBig(n) ? 'Big idea' : `${F.KIND[n.k]}, ${F.where(n)}`}</p><h2>${n.n}</h2>${tour?.say ? `<p class="g">${tour.say}</p>` : ''}<p>${n.t}</p>${n.s ? `<p class="big">${n.s}</p>` : ''}${n.g ? `<img src="${F.BASE}/assets/img/concept-graph/${n.g[0]}">` : ''}`;
      const go = some.map(([x, h], i) => { const b = { id: 'way' + (page * PER + i), html: `<b>${F.other(x, n).n}</b><div class="sub">${x.why}</div>`, head: h === head ? '' : h }; head = h; return b; }); if (ways.length > PER) go.push({ id: 'more', label: `More (${page * PER + 1} to ${page * PER + some.length} of ${ways.length})` });
      await Promise.all([textP.load(text), waysP.load('', go)]); if (me !== stamp) return;
      textP.set(text, plan ? [{ id: 'next', label: last ? 'Finish' : 'Next stop', go: true }] : []); waysP.set('', go);
      if (n !== seenAt || !boards.visible) hang(n); seenAt = n; sayFor = Math.min(sayFor, 0.8); boards.visible = !menu; if (menu) vr.back = true;
    },
    tag(n, near, from) { tagged = n; tagP.set(n ? `<b class="${F.strandOf(n)}">●</b> <b>${n.n}</b><div class="sub">${F.where(n)}</div><b class="g">Trigger:</b> ${near ? 'ride there' : 'go there'}${from && from !== n ? `<br><b class="g">A:</b> connect from ${from.n}` : ''}` : ''); },
    busy: () => !!menu || !!vr.on, on: null, age: 1, closeMenu,
  };

  /* ---------- menus ---------- */
  const HOW = '<p><b class="g">Left stick</b> fly where you look &nbsp; <b class="g">Right stick</b> turn</p><p><b class="g">Right trigger</b> go to the idea you point at</p><p><b class="g">B</b> light up what it rests on, then where it leads</p><p><b class="g">A</b> plant a flag, then connect it to another idea</p><p><b class="g">X</b> lights off &nbsp; <b class="g">Y</b> menu &nbsp; <b class="g">Grip</b> faster</p>', back = { id: 'pause', label: 'Back' };
  const MENUS = {
    hello: () => ['<h2>Fly through the ideas</h2><p>Every shape is an idea from a math class. Low ones hold up the high ones.</p>' + HOW, [{ id: 'fly', label: F.seen.size ? 'Keep flying' : 'Take off', go: true }, { id: 'tours', label: 'Take a tour' }]],
    pause: () => ['<h2>Paused</h2>' + HOW + `<p class="soft">${e.rate()} frames a second</p>`, [{ id: 'resume', label: 'Keep flying', go: true }, { id: 'new', label: 'Somewhere new' }, { id: 'tours', label: 'Guided tours' }, { id: 'classes', label: 'Classes' }, { id: 'bigs', label: 'Big ideas' }, { id: 'dark', label: 'Lights off' }, { id: 'ride', label: `Between ideas: ${pref.gentle ? 'fade' : 'fly'}` }, { id: 'snap', label: `Turning: ${e.set.snap ? 'in steps' : 'smooth'}` }, { id: 'shade', label: `Edges darken: ${e.set.shade ? 'on' : 'off'}` }, { id: 'sound', label: `Sound: ${sound.on ? 'on' : 'off'}` }, { id: 'center', label: 'Reset my position' }, { id: 'leave', label: 'Leave VR' }]],
    tours: () => ['<h2>Guided tours</h2>', [...F.data.threads.map(t => ({ id: 'walk:' + t.id, label: t.title })), back]],
    classes: () => ['<h2>Classes</h2><p class="soft">Light up one class and see it whole.</p>', [...F.signs.map(c => ({ id: 'course:' + c.id, label: c.title })), back]],
    bigs: () => ['<h2>Big ideas</h2>', [...F.nodes.filter(F.isBig).map(n => ({ id: 'idea:' + n.id, label: n.n })), back]],
  };
  function openMenu(kind) { const was = menu; menu = kind; e.paused = true; sound.hush(true); if (!was) { vr.back = boards.visible; boards.visible = stage.visible = hand.visible = tagP.visible = false; const y = e.headYaw; menuP.position.copy(e.hp).add(new V3(-Math.sin(y) * 1.6, -0.05, -Math.cos(y) * 1.6)); menuP.rotation.set(0, y, 0); } menuP.o.cols = kind === 'hello' ? 1 : 2; menuP.hot = null; menuP.set(...MENUS[kind]()); }
  function closeMenu() { if (!menu) return; menu = null; menuP.set(''); stage.visible = hand.visible = true; stage.empty = true; boards.visible = !!vr.back && !!seenAt; if (vr.moved && seenAt) hang(seenAt); vr.moved = false; vr.slate(); }
  function choose(id) {
    e.buzz('right', 0.5, 40); sound.note(74, { len: 0.3, vol: 0.12 }); const [k, a] = id.split(':');
    if (MENUS[k]) { if (k === 'pause' && vr.first) k === 'pause' && openMenu('hello'); else openMenu(k); return; } vr.first = false;
    if (k === 'fly') { const go = F.route(); F.resume(); if (go && !F.now().here) go(); else vr.say('Push the left stick to fly where you look. Point at an idea with your right hand, and pull the trigger to go there.', 8); }
    else if (k === 'resume') F.resume(); else if (k === 'new') F.surprise(); else if (k === 'dark') { F.clear(); F.resume(); } else if (k === 'walk') F.start(F.walkPlan(F.data.threads.find(t => t.id === a))); else if (k === 'course') F.visitCourse(a); else if (k === 'idea') F.goTo(F.byId.get(a));
    else if (k === 'leave') e.session()?.end(); else if (k === 'center') e.recenter(true);
    else { if (k === 'ride') pref.gentle = e.gentle = !pref.gentle; if (k === 'sound') { pref.sound = sound.toggle(); if (pref.sound) sound.hush(true); } if (k === 'snap' || k === 'shade') { e.set[k] = !e.set[k]; pref['vr' + k] = e.set[k]; } F.savePref(); openMenu('pause'); }
  }
  function press(id) { if (id === 'next') F.next(); else if (id === 'more') { page = (page + 1) * PER < vr.ways.length ? page + 1 : 0; vr.info(seenAt, vr.ways); } else if (id.startsWith('way')) F.way(+id.slice(3)); }
  const info = vr.info; vr.info = (n, ways) => { if (ways) vr.ways = ways; return info(n, ways); };

  /* ---------- every frame in the headset ---------- */
  const caster = new THREE.Raycaster(), v = new V3(); let beamTo = 1.5;
  function hits(p) { const r = e.ray(); if (!r || !p.visible) return null; p.updateWorldMatrix(true, false); caster.ray.copy(r); return caster.intersectObject(p, false)[0] ?? null; }
  e.onFrame = dt => {
    let hit = null; vr.on = null;
    if (menu) { hit = hits(menuP); if (menuP.aim(hit?.uv) && menuP.hot) e.buzz('right', 0.2, 20); }
    else if (boards.visible) for (const p of [textP, waysP]) { const h = hits(p); if (p.aim(h?.uv) && p.hot) e.buzz('right', 0.2, 20); if (h) { hit = h; vr.on = p; } }
    beamTo = hit ? hit.distance / F.S : tagged ? Math.min(60, tagged.pos.distanceTo(e.head) / F.S) : 1.5; e.beam.visible = !!e.hands.right; e.beam.scale.z = beamTo; e.beam.material.color.set(hit || tagged ? 0xffcf70 : 0xf5f1eb); e.beam.material.opacity = hit || tagged ? 0.9 : 0.4;
    if (menu) return; vr.age += dt; for (const p of [textP, waysP]) p.material.opacity = Math.min(1, vr.age / 0.4);
    if ((sayFor -= dt) <= 0) sayP.visible = false; stage.tick(dt, sayP.visible);
    const l = e.hands.left; hand.visible = !!l?.grip.visible; if (hand.visible) { hand.position.copy(l.grip.position); hand.position.y += 0.075; v.copy(e.hp).sub(hand.position); hand.rotation.set(-Math.atan2(v.y, Math.hypot(v.x, v.z)), Math.atan2(v.x, v.z), 0); }
    tagP.visible = !!tagged && !F.now().going; if (tagP.visible) { const far = tagged.pos.distanceTo(e.head); tagP.position.copy(tagged.pos); tagP.position.y -= tagged.size * 1.3 + far * 0.05; tagP.size(tagP.position.distanceTo(e.head) / 2.1).face(e.head); }
    if (!Object.keys(e.hands).length) { vr.lonely = (vr.lonely ?? 0) + dt; if (vr.lonely > 4) { vr.lonely = -20; vr.say('Pick up the two controllers to go on.', 5); } } else vr.lonely = 0;
  };
  e.onPress = (b, h) => {
    if (menu) { if (b === 'trigger' || b === 'A') { if (menuP.hot) choose(menuP.hot); } else if (b === 'Y' && !vr.first) choose('resume'); return; } if (e.paused) return;
    if (b === 'Y') { openMenu('pause'); return; } if (h === 'left' && b === 'trigger') { F.next(); return; }
    if (b === 'trigger') { if (vr.on) { if (vr.on.hot) { e.buzz('right', 0.6, 50); sound.note(76, { len: 0.3, vol: 0.12 }); press(vr.on.hot); } } else { e.buzz('right', 0.6, 50); F.act('click'); } return; }
    F.act({ B: 'q', A: 'f', X: 'x' }[b]);
  };
  e.onStrain = k => { F.haloMat.uniforms.cap.value = [260, 200, 130, 80][k]; F.dust.visible = k < 2; }; // a slower headset gets smaller glows

  /* ---------- coming and going ---------- */
  e.set.snap = pref.vrsnap ?? true; e.set.shade = pref.vrshade ?? true; const cam = e.camera, flat = [cam.near, cam.far, 62];
  e.onReady = () => { e.faceYaw(e.p.yaw); vr.first = !F.now().here && !vr.been; vr.been = true; vr.moved = true; menu = null; openMenu(vr.first ? 'hello' : 'pause'); };
  e.renderer.xr.addEventListener('sessionstart', () => { cam.near = 0.05; cam.far = 4200 / F.S; F.haloMat.uniforms.s.value = F.S; e.scene.fog.density *= F.S; e.level.speed = 36; const n = F.now().here; if (n) F.info(n); });
  e.renderer.xr.addEventListener('sessionend', () => { cam.near = flat[0]; cam.far = flat[1]; F.haloMat.uniforms.s.value = 1; e.scene.fog.density /= F.S; e.level.speed = flat[2]; e.hold = 0; menu = null; menuP.set(''); boards.visible = stage.visible = hand.visible = tagP.visible = false; e.paused = true; sound.hush(true); $('hud').hidden = true; $('title').hidden = false; $('vr').textContent = 'Go back in'; const n = F.now().here; if (n) F.info(n); });
  $('vr').hidden = false; $('vr').onclick = async () => {
    $('vr').disabled = true; sound.start(); if (!sound.pad) sound.ambient([38, 50, 57, 62, 66]);
    try { await Promise.all([500, 600, 700, 800].map(w => document.fonts.load(`${w} 20px "Libre Franklin"`))); const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] }); $('title').hidden = true; await e.renderer.xr.setSession(s); }
    catch (x) { console.warn(x); $('title').hidden = false; $('count').textContent = `The headset did not start VR (${x.message || x.name}). Try again, or reload the page.`; } $('vr').disabled = false;
  };
  return vr;
}
