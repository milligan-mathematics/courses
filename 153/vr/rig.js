// The headset side of the engine: head and hands, thumbstick walking, comfort shading, pointing. The chapters don't know it exists.
import { Engine, THREE, clamp, glowMat, COL } from '../toyshop-at-midnight/engine.js';

// Signs and glows in the game face the screen. In a headset they should face the player and stay upright when the head tilts.
const sv = THREE.ShaderLib.sprite, from = 'mvPosition.xy += rotatedPosition;';
if (!sv.vertexShader.includes(from)) console.warn('sprite shader changed: signs will tilt with the head');
sv.vertexShader = sv.vertexShader.replace(from, `vec3 toEye = -normalize(mvPosition.xyz), upV = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), rt = cross(upV, toEye); float rl = length(rt), vs = length(viewMatrix[0].xyz); // vs: how much smaller the world looks to a scaled-up player
  rt = rl > .02 ? rt / rl : vec3(1., 0., 0.); mvPosition.xyz += (rt * rotatedPosition.x + cross(toEye, rt) * rotatedPosition.y) * vs;`);

const FWD = new THREE.Vector3(0, 0, -1);
export class HeadsetEngine extends Engine {
  constructor(canvas, { size = 1, sharp = 1.2 } = {}) { // size: how many world units to a meter, so a big world can feel close; sharp: pixels, compared with the headset's own default
    super(canvas); const r = this.renderer; r.xr.enabled = true; r.xr.setFramebufferScaleFactor(sharp); this.S = size; this.hold = 0; this.strain = 0; this.onStrain = () => {}; this.rig0 = null; r.xr.setReferenceSpaceType('local-floor');
    this.rig = new THREE.Group(); this.scene.add(this.rig); this.lens = new THREE.PerspectiveCamera(72, 1, 0.08, 900); this.rig.add(this.lens); // the headset draws through the lens; `camera` keeps standing where the player's eyes are, in world terms, for the chapters to read
    this.hp = new THREE.Vector3(0, 1.6, 0); this.hq = new THREE.Quaternion(); this.head = new THREE.Vector3(); this.dir = new THREE.Vector3(); this.headYaw = 0; this.headPitch = 0; this.aidYaw = 0; this.aidPitch = 0; this.yawSet = null; this.pitSet = 0; this.askYaw = null; this.asked = 0; this.floor = true; this.pressed = null;
    this.rigYaw = 0; this.off = new THREE.Vector3(); this.lift = 0; this.own = new THREE.Vector3(); this.blocked = 0; this.shade = 0; this.dark = 1; this.fps = 0; this.gaps = [];
    this.set = { snap: true, shade: true }; this.hands = {}; this.was = {}; this.onPress = () => {}; this.onFrame = () => {}; this.busyPointer = () => null;
    this.veil = new THREE.Mesh(new THREE.SphereGeometry(10, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { k: { value: 0 }, dark: { value: 1 } },
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float k, dark; varying vec3 d; void main(){ float a = acos(clamp(-normalize(d).z, -1., 1.)); gl_FragColor = vec4(.008, .009, .02, max(dark, k * smoothstep(.5, .95, a))); }' }));
    this.veil.renderOrder = 900; this.veil.frustumCulled = false; this.lens.add(this.veil); this.veil.visible = false;
    for (const i of [0, 1]) { const ray = r.xr.getController(i), grip = r.xr.getControllerGrip(i); this.rig.add(ray, grip);
      ray.addEventListener('connected', e => { const h = e.data.handedness; if (h !== 'left' && h !== 'right') return; if (!grip.userData.made) { grip.userData.made = true; grip.add(wand(h === 'left' ? COL.v : COL.u)); } this.hands[h] = { ray, grip, src: e.data }; if (h === 'right') ray.add(this.beam); });
      ray.addEventListener('disconnected', () => { for (const h in this.hands) if (this.hands[h].ray === ray) delete this.hands[h]; }); }
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0035, 1, 8, 1, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2), glowMat(COL.white, 0.5, { depthTest: false })); this.beam.renderOrder = 1100; this.beam.frustumCulled = false; this.beam.scale.z = 1.6;
    this.live = false; let last = 0;
    r.setAnimationLoop((t, f) => { const raw = t - last, dt = clamp(raw / 1000 || 0.011, 0.001, 0.05); last = t; if (this.lost) return; this.mine = true; try { this.frame(dt, raw, f); } finally { this.mine = false; } });
    r.xr.addEventListener('sessionstart', () => { this.live = true; this.veil.visible = true; this.dark = 1; this.fresh = true; this.strain = 0; this.gaps = []; r.xr.setFoveation(0); });
    r.xr.addEventListener('sessionend', () => { this.live = false; this.veil.visible = false; this.hands = {}; this.rig.position.set(0, 0, 0); this.rig.scale.setScalar(1); this.rig.rotation.set(0, 0, 0); this.keys.clear(); this.stick.x = this.stick.y = 0; this.resize(); });
  }
  // The base class starts its own drawing loop. In a headset only the headset's loop may run, so these answer only to frame().
  adapt() {}
  step(dt) { if (this.mine) super.step(dt); }
  render() { if (this.mine) { this.renderer.render(this.scene, this.live ? this.lens : this.camera); this.draws++; } }
  lock() { if (!this.live) super.lock(); }
  resize() { if (!this.renderer.xr?.isPresenting) super.resize(); }

  frame(dt, raw, f) {
    if (!this.live) { this.step(dt); this.render(); return; }
    const pose = f?.getViewerPose(this.renderer.xr.getReferenceSpace()); if (!pose) { this.render(); return; }
    const { position: a, orientation: b } = pose.transform; this.hp.set(a.x, a.y, a.z); this.hq.set(b.x, b.y, b.z, b.w);
    const d = FWD.clone().applyQuaternion(this.hq); if (Math.abs(d.y) < 0.97) this.headYaw = Math.atan2(-d.x, -d.z); this.headPitch = Math.asin(clamp(d.y, -1, 1));
    if (this.fresh) { this.fresh = false; this.recenter(true); this.onReady?.(); }
    if (raw < 200) { this.gaps.push(raw); if (this.gaps.length > 200) this.gaps.shift(); }
    if ((this.beat = (this.beat ?? 0) + 1) % 200 === 0 && this.strain < 3 && this.gaps.length === 200 && this.rate() < 0.88 * (this.session()?.frameRate || 72)) { this.strain++; this.gaps = []; this.renderer.xr.setFoveation([0, 0.4, 0.8, 1][this.strain]); this.onStrain(this.strain); } // full sharpness to the edges, unless this headset can't keep up
    const away = this.session()?.visibilityState !== 'visible', held = this.paused; this.input(dt); if (away) this.paused = true;
    this.tick(dt); if (away && this.paused) this.paused = held;
    this.scalePoints(); this.onFrame(dt); this.render();
  }
  // One step of the game with the head where it is now.
  tick(dt) {
    const p = this.p, L = this.level; this.heed(false); if (this.wasAt && this.wasAt.L === L && p.pos.distanceTo(this.wasAt.p) > 1.5 * this.S) this.dark = 1; // a scene put the player somewhere else between frames
    p.yaw = this.yawSet = this.rigYaw + this.headYaw + this.aidYaw; p.pitch = this.pitSet = this.headPitch + this.aidPitch; if (this.floor) p.eye = this.hp.y + this.lift;
    const was = p.pos.clone(); this.own.set(0, 0, 0); this.blocked = 0; super.step(dt); this.heed(true, dt); this.wasAt = { L: this.level, p: p.pos.clone() };
    // Comfort: shade the edges when the world slides by, and go dark when the story carries the player somewhere quickly.
    const mine = this.own.length() / dt / this.S, pushed = L === this.level ? p.pos.clone().sub(was).sub(this.own).length() / dt / this.S : 0;
    if (this.hold || (L === this.level && p.pos.distanceTo(was) - this.own.length() > 1.5 * this.S) || (this.frozen && pushed > 14 && !L?.seeRides)) this.dark = 1; else this.dark = Math.max(0, this.dark - dt * 2.2);
    const want = this.set.shade && (mine > 0.6 || pushed > 0.6) ? 1 : 0; this.shade += (want - this.shade) * (1 - Math.exp(-dt * (want ? 9 : 5)));
    this.veil.material.uniforms.k.value = this.shade * 0.94; this.veil.material.uniforms.dark.value = this.dark; this.veil.visible = this.shade > 0.01 || this.dark > 0;
    if (!this.paused && this.blocked > 0.35 && this.tried) { this.hum = (this.hum ?? 0) - dt; if (this.hum <= 0) { this.hum = 0.07; this.buzz('left', 0.12 + 0.3 * this.blocked, 60); } } // the edge of your span, in your hand
    if (this.shake > 0.05 && !this.paused) { this.rumble = (this.rumble ?? 0) - dt; if (this.rumble <= 0) { this.rumble = 0.08; for (const h of ['left', 'right']) this.buzz(h, 0.5 * this.shake, 70); } } // the ground shakes in your hands, not in your eyes
  }
  // Chapters sometimes turn the player. In a headset only the player turns the player's head, so:
  // a tiny push toward the answer becomes an offset the chapter sees but the eyes don't, and a real turn happens in the dark, once it is over.
  heed(after, dt = 0) {
    const p = this.p; if (this.yawSet === null || this.level?.keepHead) return; const arc = a => Math.atan2(Math.sin(a), Math.cos(a)), dy = arc(p.yaw - this.yawSet), dp = p.pitch - this.pitSet, moved = Math.abs(dy) > 1e-7 || Math.abs(dp) > 1e-7;
    if (moved && Math.abs(dy) < 0.006 && Math.abs(dp) < 0.006 && this.askYaw === null) { this.aidYaw += dy; this.aidPitch += dp; } else if (Math.abs(dy) > 1e-7) { this.askYaw = p.yaw; this.asked = 0; } else if (after) { const k = Math.exp(-3 * dt); this.aidYaw *= k; this.aidPitch *= k; }
    this.yawSet = p.yaw; this.pitSet = p.pitch; if (!after || this.askYaw === null) return;
    if (++this.asked > 2 || this.dark >= 1) { const far = Math.abs(arc(this.askYaw - this.rigYaw - this.headYaw)) > 0.35; if (far) { this.dark = 1; this.faceYaw(this.askYaw); this.place(); } this.askYaw = null; this.aidYaw = this.aidPitch = 0; }
  }
  session() { return this.renderer.xr.getSession(); }
  rate() { const g = this.gaps.slice().sort((a, b) => a - b); return g.length ? Math.round(1000 / g[g.length >> 1]) : 0; }

  setLevel(level) {
    super.setLevel(level); this.floor = this.p.eye !== 0; this.wasAt = null; this.askYaw = null; this.aidYaw = this.aidPitch = 0; const m = level.move.bind(level);
    level.move = (pos, d, e) => { const b = pos.clone(), n = d.length(); m(pos, d, e); this.own.copy(pos).sub(b); this.blocked = n > 1e-4 ? clamp(1 - this.own.length() / n, 0, 1) : 0; };
    if (this.live) { this.rigYaw = this.p.yaw - this.headYaw; this.recenter(true); this.dark = 1; }
  }
  recenter(height = false) { this.off.set(this.hp.x, 0, this.hp.z); if (height) this.lift = !this.floor ? -this.hp.y : this.hp.y < 1.4 ? clamp(1.55 - this.hp.y, 0, 1) : 0; } // sitting down still gives a standing view; in a world without a floor (eye 0) the head itself is the player
  place() {
    if (!this.live) { super.place(); return; }
    const g = this.rig, o = this.off.clone().multiplyScalar(this.S).applyAxisAngle(g.up, this.rigYaw); g.scale.setScalar(this.S); g.rotation.y = this.rigYaw; g.position.copy(this.p.pos).sub(o); g.position.y += this.lift * this.S;
    this.lens.position.copy(this.hp); this.lens.quaternion.copy(this.hq); g.updateMatrixWorld(true); this.head.setFromMatrixPosition(this.lens.matrixWorld); this.lens.getWorldDirection(this.dir);
    const c = this.camera; c.position.copy(this.head); this.lens.getWorldQuaternion(c.quaternion); c.fov = this.lens.fov; c.projectionMatrix.copy(this.lens.projectionMatrix); c.projectionMatrixInverse.copy(this.lens.projectionMatrixInverse); c.updateMatrixWorld(); this.sky.position.copy(this.head);
  }
  turn(a) { this.recenter(); this.rigYaw += a; }
  faceYaw(y) { this.recenter(); this.rigYaw = y - this.headYaw; }

  input(dt) {
    const k = this.keys; this.stick.x = this.stick.y = 0; let fast = false, down = null;
    for (const h of ['left', 'right']) {
      const gp = this.hands[h]?.src.gamepad; if (!gp) continue; const w = this.was[h] ??= [], b = i => (gp.buttons[i]?.value ?? 0) > 0.55,  x = gp.axes[2] ?? 0, y = gp.axes[3] ?? 0;
      const hit = i => { const n = b(i), e = n && !w[i]; w[i] = n; return e; }; fast ||= b(1); if (b(0)) down = h;
      if (hit(0)) this.onPress('trigger', h); if (hit(3)) this.recenter(true); if (hit(4)) this.onPress(h === 'left' ? 'X' : 'A', h); if (hit(5)) this.onPress(h === 'left' ? 'Y' : 'B', h);
      if (h === 'left') { const r = Math.hypot(x, y), q = r > 0.18 ? Math.min(1, (r - 0.18) / 0.74) / r : 0; this.stick.x = x * q; this.stick.y = y * q; }
      else if (this.set.snap) { if (Math.abs(x) > 0.65 && !w.turned) { w.turned = true; this.turn(-Math.sign(x) * Math.PI / 6); } else if (Math.abs(x) < 0.35) w.turned = false; }
      else if (Math.abs(x) > 0.2) { this.rigYaw -= Math.sign(x) * (Math.abs(x) - 0.2) * 2.1 * dt; }
    }
    this.pressed = down; fast ? k.add('ShiftLeft') : k.delete('ShiftLeft');
  }
  buzz(h, power = 0.4, ms = 40) { try { this.hands[h]?.src.gamepad?.hapticActuators?.[0]?.pulse(clamp(power, 0, 1), ms)?.catch?.(() => {}); } catch { /* no motors */ } }
  ray(h = 'right') { const m = this.hands[h]?.ray; if (!m?.visible) return null; const o = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld), d = FWD.clone().transformDirection(m.matrixWorld); return new THREE.Ray(o, d); }

  pick() { // what the right hand points at, or failing that what the player looks at
    if (!this.live) { super.pick(); return; }
    const old = this.target, L = this.level, ray = this.ray(); let best = null, score = 1e9; this.target = null;
    if ((this.frozen && !L.pickWhileFrozen) || this.busyPointer()) return;
    for (const hand of [true, false]) {
      if (hand && !ray) continue; if (best) break;
      for (const it of L.items) {
        if (it.off || (it.when && !it.when())) continue; if (it.always) { if (!hand && !best) best = it; continue; } const at = (typeof it.pos === 'function' ? it.pos() : it.pos).clone(), r = at.distanceTo(this.head), range = (it.r ?? 4) + (hand ? 0.8 : 0); if (!it.aim && r > range) continue;
        if (hand) { const v = at.sub(ray.origin), a = v.angleTo(ray.direction); if (a < (it.aim ? it.aim * 1.15 : 0.24) && a < score) { best = it; score = a; } continue; }
        const cos = at.sub(this.head).dot(this.dir) / r; if (it.aim) { if (!ray && Math.acos(clamp(cos, -1, 1)) < it.aim && score > 1e6) best = it; continue; } if (cos < 0.5 && r > 2.2) continue; const s = r * (1.6 - cos); if (s < score) { best = it; score = s; }
      }
    }
    this.target = best; if (best && best !== old) this.buzz('right', 0.25, 25);
  }
  scalePoints() { // three.js sizes points for the flat page; correct them for the headset's lens
    if ((this.tock = (this.tock ?? 0) + 1) % 30 !== 1) return; const c = this.renderer.xr.getCamera().cameras[0]; if (!c?.viewport?.w) return;
    const k = c.viewport.w * c.projectionMatrix.elements[5] / this.canvas.height / this.S; this.pointScale = k; this.level.group.traverse(o => { if (o.isPoints && o.material.sizeAttenuation && !o.userData.own) { const u = o.material.userData; u.base ??= o.material.size; o.material.size = u.base * k; } });
  }
}

function wand(color) {
  const g = new THREE.Group(), body = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.085, 4, 12).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2b3158, fog: false })), ring = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.005, 8, 28), new THREE.MeshBasicMaterial({ color, fog: false })), halo = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.012, 8, 28), glowMat(color, 0.22));
  ring.position.z = halo.position.z = -0.045; g.add(body, ring, halo); return g;
}
