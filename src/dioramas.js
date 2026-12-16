import * as THREE from 'three';
import { clamp, lerp, easeInOutCubic } from './math.js';

// Sculpted multi-lobe 3D anatomical brain assembly (never a single sphere)
function createBrainSculpture(matLib, stressed = false) {
  const root = new THREE.Group();
  const baseMat = (stressed ? matLib.brainStressed : matLib.brainHealthy).clone();

  const lobeSpecs = [
    // Left & Right frontal, parietal, temporal, occipital clusters
    [-0.36, 0.22, 0.38, 0.42, 0.36, 0.48],
    [0.36, 0.22, 0.38, 0.42, 0.36, 0.48],
    [-0.38, 0.32, -0.10, 0.44, 0.40, 0.46],
    [0.38, 0.32, -0.10, 0.44, 0.40, 0.46],
    [-0.48, -0.05, 0.08, 0.32, 0.26, 0.44],
    [0.48, -0.05, 0.08, 0.32, 0.26, 0.44],
    [-0.30, 0.08, -0.52, 0.34, 0.32, 0.36],
    [0.30, 0.08, -0.52, 0.34, 0.32, 0.36],
  ];

  const lobeGeo = new THREE.SphereGeometry(1, 24, 18);
  const lobes = [];
  lobeSpecs.forEach(([x, y, z, sx, sy, sz], idx) => {
    const m = new THREE.Mesh(lobeGeo, baseMat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.isFrontal = idx < 2;
    root.add(m);
    lobes.push(m);
  });

  // Striated cerebellum
  const cereb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14), baseMat);
  cereb.scale.set(1.25, 0.68, 0.85);
  cereb.position.set(0, -0.34, -0.45);
  cereb.castShadow = true;
  root.add(cereb);

  // Brainstem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.65, 16), matLib.porcelain);
  stem.position.set(0, -0.62, -0.22);
  stem.rotation.x = 0.22;
  stem.castShadow = true;
  root.add(stem);

  // Translucent cranium halo ring
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.12, 0.018, 12, 64),
    matLib.cyanGlass
  );
  halo.rotation.x = Math.PI * 0.46;
  root.add(halo);

  root.userData = { baseMat, lobes, halo };
  return root;
}

export function buildAllDioramas(matLib) {
  const dioramas = {};

  // 1. Brain + Cortisol Surge
  {
    const g = new THREE.Group();
    const brain = createBrainSculpture(matLib, false);
    brain.position.y = 0.35;
    g.add(brain);

    const particles = [];
    const pGeo = new THREE.SphereGeometry(0.065, 12, 10);
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(pGeo, matLib.crimsonGlow);
      const ang = (i / 28) * Math.PI * 2;
      const rad = 0.45 + (i % 4) * 0.22;
      m.userData = { ang, rad, offset: i * 0.27 };
      g.add(m);
      particles.push(m);
    }

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.22, 48), matLib.obsidianPedestal);
    pedestal.position.y = -1.25;
    pedestal.receiveShadow = true;
    g.add(pedestal);

    g.userData.update = (u, t) => {
      brain.rotation.y = -0.35 + u * 0.85;
      brain.position.y = 0.35 + Math.sin(t * 2.2) * 0.06;
      const stressMix = easeInOutCubic(clamp((u - 0.15) / 0.7, 0, 1));
      brain.userData.baseMat.color.setHex(0xf4b942).lerp(new THREE.Color(0x9a4b4f), stressMix);
      brain.userData.baseMat.emissive.setHex(0x6b4508).lerp(new THREE.Color(0x8c1b1e), stressMix);
      particles.forEach((p) => {
        const phase = (u * 1.8 + p.userData.offset) % 1;
        const r = p.userData.rad * (1.2 - phase * 0.5);
        p.position.set(
          Math.cos(p.userData.ang + t * 0.8) * r,
          lerp(-1.15, 0.85, phase),
          Math.sin(p.userData.ang + t * 0.8) * r
        );
        const s = Math.sin(phase * Math.PI) * (0.6 + stressMix * 0.7);
        p.scale.setScalar(Math.max(0.01, s));
      });
    };
    dioramas.brain_cortisol = g;
  }

  // 2. Mental Replay Loop
  {
    const g = new THREE.Group();
    const brain = createBrainSculpture(matLib, true);
    brain.scale.setScalar(0.75);
    brain.position.y = 0.15;
    g.add(brain);

    const track = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.045, 16, 80), matLib.crimsonGlow);
    track.rotation.x = Math.PI * 0.42;
    track.rotation.y = 0.25;
    g.add(track);

    const cards = [];
    const cardGeo = new THREE.BoxGeometry(0.46, 0.32, 0.04);
    for (let i = 0; i < 6; i++) {
      const card = new THREE.Mesh(cardGeo, i % 2 === 0 ? matLib.crimsonGlow : matLib.obsidianPedestal);
      card.castShadow = true;
      g.add(card);
      cards.push(card);
    }

    g.userData.update = (u, t) => {
      brain.rotation.y = Math.sin(t * 1.4) * 0.4;
      track.rotation.z = t * 0.9;
      cards.forEach((c, i) => {
        const ang = (i / cards.length) * Math.PI * 2 + t * 1.35;
        c.position.set(
          Math.cos(ang) * 1.55,
          0.15 + Math.sin(ang) * 0.45,
          Math.sin(ang) * 1.45
        );
        c.lookAt(0, 0.15, 0);
      });
    };
    dioramas.replay_loop = g;
  }

  // 3. 60 Studies — Sculpted Beating Heart & Cortisol Vials
  {
    const g = new THREE.Group();
    const heartGroup = new THREE.Group();
    const hMat = matLib.crimsonGlow.clone();
    const leftChamber = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 18), hMat);
    leftChamber.position.set(-0.28, 0.22, 0);
    const rightChamber = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 18), hMat);
    rightChamber.position.set(0.28, 0.22, 0);
    const apex = new THREE.Mesh(new THREE.ConeGeometry(0.74, 1.12, 24), hMat);
    apex.rotation.z = Math.PI;
    apex.position.set(0, -0.28, 0);
    heartGroup.add(leftChamber, rightChamber, apex);
    heartGroup.position.set(0, 0.35, 0);
    g.add(heartGroup);

    // 3 Glass Vials rising with cortisol bars
    const vials = [];
    for (let i = -1; i <= 1; i++) {
      const vg = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.15, 20), matLib.cyanGlass);
      const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.0, 16), matLib.goldGlow);
      fill.position.y = -0.5;
      vg.add(shell, fill);
      vg.position.set(i * 0.95, -0.85, -0.3);
      g.add(vg);
      vials.push(fill);
    }

    g.userData.update = (u, t) => {
      const beat = Math.pow(Math.max(0, Math.sin(t * 7.8)), 4);
      const sc = 0.85 + beat * 0.2;
      heartGroup.scale.setScalar(sc);
      heartGroup.rotation.y = Math.sin(t * 0.9) * 0.35;
      hMat.emissiveIntensity = 0.65 + beat * 0.9;
      vials.forEach((v, idx) => {
        const level = clamp(0.25 + u * 0.72 + idx * 0.08, 0.15, 0.96);
        v.scale.y = level;
        v.position.y = -0.5 + level * 0.5;
      });
    };
    dioramas.telemetry_heart = g;
  }

  // 4. Prefrontal Cortex & Macro Synapse Erosion
  {
    const g = new THREE.Group();
    const branchGroup = new THREE.Group();
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.1, -0.6, -0.2),
      new THREE.Vector3(-0.7, 0.1, 0.1),
      new THREE.Vector3(0.6, 0.35, -0.1),
      new THREE.Vector3(2.2, 0.85, 0.2)
    ]);
    const mainTube = new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 48, 0.09, 12, false), matLib.goldGlow);
    branchGroup.add(mainTube);

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.4, 0.9, -0.4),
      new THREE.Vector3(-0.2, 0.15, 0.05),
      new THREE.Vector3(0.9, -0.45, 0.3),
      new THREE.Vector3(2.0, -0.8, -0.2)
    ]);
    const subTube = new THREE.Mesh(new THREE.TubeGeometry(subCurve, 40, 0.065, 10, false), matLib.goldGlow);
    branchGroup.add(subTube);

    const buds = [];
    const budGeo = new THREE.SphereGeometry(0.11, 14, 12);
    const stalkGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8);
    for (let i = 0; i < 20; i++) {
      const f = (i + 1) / 21;
      const pt = (i % 2 === 0 ? mainCurve : subCurve).getPoint(f);
      const bGroup = new THREE.Group();
      const stalk = new THREE.Mesh(stalkGeo, matLib.porcelain);
      stalk.position.y = 0.14;
      const bud = new THREE.Mesh(budGeo, matLib.goldGlow.clone());
      bud.position.y = 0.30;
      bGroup.add(stalk, bud);
      bGroup.position.copy(pt);
      bGroup.rotation.z = (i % 2 === 0 ? 1 : -1) * (0.4 + (i % 3) * 0.35);
      bGroup.rotation.x = ((i * 0.7) % 1.2) - 0.6;
      bGroup.userData = { threshold: 0.25 + (i / 20) * 0.65, budMat: bud.material };
      branchGroup.add(bGroup);
      buds.push(bGroup);
    }
    g.add(branchGroup);

    g.userData.update = (u, t) => {
      branchGroup.rotation.y = Math.sin(t * 0.5) * 0.18;
      branchGroup.rotation.x = Math.cos(t * 0.4) * 0.08;
      buds.forEach((b) => {
        const wear = clamp((u - b.userData.threshold) * 3.5, 0, 1);
        const s = lerp(1.0, 0.18, easeInOutCubic(wear));
        b.scale.setScalar(s);
        b.userData.budMat.color.setHex(0xf4b942).lerp(new THREE.Color(0x525a69), wear);
        b.userData.budMat.emissiveIntensity = lerp(0.9, 0.08, wear);
      });
    };
    dioramas.synapse_erosion = g;
  }

  // 5. 1-Month Stress — Shifting Attention Rings
  {
    const g = new THREE.Group();
    const rings = [];
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(0.55 + i * 0.34, 0.045, 14, 48),
        i === 0 ? matLib.crimsonGlow : matLib.obsidianPedestal
      );
      g.add(r);
      rings.push(r);
    }
    const targetA = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), matLib.cyanGlass);
    targetA.position.set(-1.15, 0.65, 0.2);
    const targetB = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), matLib.goldGlow);
    targetB.position.set(1.15, -0.55, 0.2);
    g.add(targetA, targetB);

    g.userData.update = (u, t) => {
      rings.forEach((r, idx) => {
        const stutter = Math.sin(t * (3 + idx * 1.5)) * 0.18;
        r.rotation.x = idx * 0.5 + stutter;
        r.rotation.y = t * (0.45 + idx * 0.2) * (idx % 2 === 0 ? 1 : -1);
      });
      targetA.rotation.y = t * 1.4;
      targetB.rotation.y = -t * 1.4;
    };
    dioramas.attention_rings = g;
  }

  // 6. High Alert — Small Problem Growing into Giant Monolith
  {
    const g = new THREE.Group();
    // Corridor pillars for depth cue
    const pillarGeo = new THREE.BoxGeometry(0.24, 3.6, 0.24);
    for (let i = 0; i < 6; i++) {
      const z = -i * 1.4 + 1.2;
      const lp = new THREE.Mesh(pillarGeo, matLib.obsidianPedestal);
      lp.position.set(-1.7, 0.3, z);
      const rp = new THREE.Mesh(pillarGeo, matLib.obsidianPedestal);
      rp.position.set(1.7, 0.3, z);
      g.add(lp, rp);
    }

    const problemBlock = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matLib.crimsonGlow);
    problemBlock.castShadow = true;
    g.add(problemBlock);

    const exitPortal = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 14, 48), matLib.goldGlow);
    exitPortal.position.set(0, 0.4, -3.5);
    g.add(exitPortal);

    g.userData.update = (u, t) => {
      const grow = easeInOutCubic(clamp(u * 1.2, 0, 1));
      const s = lerp(0.28, 1.85, grow);
      problemBlock.scale.set(s, s * 1.2, s);
      problemBlock.position.set(0, -0.9 + s * 0.6, lerp(-0.8, 0.65, grow));
      problemBlock.rotation.y = t * 0.35;
      exitPortal.scale.setScalar(lerp(1.0, 0.45, grow));
    };
    dioramas.threat_corridor = g;
  }

  // 7. Naming the Feeling — Amygdala Alarm Quiets
  {
    const g = new THREE.Group();
    const coreMat = matLib.crimsonGlow.clone();
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.65, 2), coreMat);
    core.position.y = 0.2;
    g.add(core);

    const waveRings = [];
    for (let i = 0; i < 4; i++) {
      const wr = new THREE.Mesh(
        new THREE.TorusGeometry(0.95 + i * 0.32, 0.022, 12, 64),
        matLib.cyanGlass.clone()
      );
      wr.position.y = 0.2;
      g.add(wr);
      waveRings.push(wr);
    }

    g.userData.update = (u, t) => {
      const calm = easeInOutCubic(clamp((u - 0.1) / 0.75, 0, 1));
      coreMat.color.setHex(0xe85d56).lerp(new THREE.Color(0x7cc6fe), calm);
      coreMat.emissive.setHex(0xe85d56).lerp(new THREE.Color(0x2d74b3), calm);
      coreMat.emissiveIntensity = lerp(1.3, 0.55, calm);
      const pulse = 1 + Math.sin(t * lerp(9.0, 2.0, calm)) * lerp(0.12, 0.03, calm);
      core.scale.setScalar(pulse);
      core.rotation.y = t * 0.45;
      waveRings.forEach((wr, idx) => {
        wr.rotation.x = Math.PI * 0.35 + idx * 0.22;
        wr.rotation.y = t * 0.25 * (idx % 2 === 0 ? 1 : -1);
        wr.material.opacity = lerp(0.18, 0.55, calm);
      });
    };
    dioramas.amygdala_calm = g;
  }

  // 8. Repeating Loop vs. Stepped Plan Bridge
  {
    const g = new THREE.Group();
    const leftLoop = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.09, 16, 48), matLib.crimsonGlow);
    leftLoop.position.set(-1.35, 0.25, 0);
    g.add(leftLoop);

    const steps = [];
    for (let i = 0; i < 5; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.48), matLib.goldGlow);
      step.position.set(0.35 + i * 0.45, -0.55 + i * 0.32, 0);
      step.castShadow = true;
      g.add(step);
      steps.push(step);
    }

    g.userData.update = (u, t) => {
      leftLoop.rotation.z = -t * 2.2;
      steps.forEach((s, idx) => {
        const reveal = clamp((u - 0.32 - idx * 0.08) * 4.0, 0.05, 1.0);
        s.scale.set(reveal, reveal, reveal);
      });
    };
    dioramas.loop_vs_bridge = g;
  }

  // 9. 1 Calmer Month — Twin Brains Full Recovery
  {
    const g = new THREE.Group();
    const leftBrain = createBrainSculpture(matLib, true);
    leftBrain.scale.setScalar(0.68);
    leftBrain.position.set(-0.92, 0.25, 0);

    const rightBrain = createBrainSculpture(matLib, false);
    rightBrain.scale.setScalar(0.68);
    rightBrain.position.set(0.92, 0.25, 0);

    g.add(leftBrain, rightBrain);

    g.userData.update = (u, t) => {
      const recover = easeInOutCubic(clamp(u * 1.15, 0, 1));
      leftBrain.rotation.y = t * 0.55;
      rightBrain.rotation.y = t * 0.55;
      leftBrain.userData.baseMat.color.setHex(0x6b778c).lerp(new THREE.Color(0xf4b942), recover);
      leftBrain.userData.baseMat.emissive.setHex(0x451214).lerp(new THREE.Color(0x6b4508), recover);
    };
    dioramas.brain_recovery = g;
  }

  // 10. Reframe Prism ("How else could I look at this?")
  {
    const g = new THREE.Group();
    const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.45, 3), matLib.cyanGlass);
    prism.position.y = 0.2;
    prism.castShadow = true;
    g.add(prism);

    const inBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 12), matLib.crimsonGlow);
    inBeam.rotation.z = Math.PI / 2;
    inBeam.position.set(-1.55, 0.2, 0);
    g.add(inBeam);

    const outBeams = [];
    for (let i = -1; i <= 1; i++) {
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.4, 12), matLib.goldGlow);
      ob.rotation.z = Math.PI / 2 - i * 0.24;
      ob.position.set(1.55, 0.2 + i * 0.36, 0);
      g.add(ob);
      outBeams.push(ob);
    }

    g.userData.update = (u, t) => {
      prism.rotation.y = t * 0.65;
      prism.position.y = 0.2 + Math.sin(t * 2.0) * 0.06;
      const spread = easeInOutCubic(clamp(u * 1.4, 0, 1));
      outBeams.forEach((ob, idx) => {
        ob.scale.y = Math.max(0.05, spread);
      });
    };
    dioramas.reframe_prism = g;
  }

  return dioramas;
}
