import * as THREE from 'three';
import { createMaterialLibrary } from './materials.js';
import { buildAllDioramas } from './dioramas.js';
import { clamp, lerp, easeInOutCubic } from './math.js';

export class SceneManager {
  constructor(canvas, shotsConfig) {
    this.shotsConfig = shotsConfig;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(1080, 1920, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f1218);
    this.scene.fog = new THREE.FogExp2(0x0f1218, 0.065);

    this.camera = new THREE.PerspectiveCamera(42, 1080 / 1920, 0.1, 60);

    // Three-point editorial lighting (key + cool rim + warm under-fill)
    this.scene.add(new THREE.HemisphereLight(0x9ec5fe, 0x1b1612, 0.65));

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 2.6);
    this.keyLight.position.set(3.5, 6.0, 4.5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x7cc6fe, 1.8);
    this.rimLight.position.set(-4.0, 3.5, -4.0);
    this.scene.add(this.rimLight);

    this.accentLight = new THREE.PointLight(0xe85d56, 35, 14, 2);
    this.accentLight.position.set(0, -1.2, 2.2);
    this.scene.add(this.accentLight);

    this.matLib = createMaterialLibrary();

    // Grounded architectural studio floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), this.matLib.studioFloor);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.36;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Subtle floating studio dust motes
    const moteCount = 90;
    const positions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      positions[i * 3] = ((i * 73) % 100 / 100 - 0.5) * 9.0;
      positions[i * 3 + 1] = ((i * 41) % 100 / 100 - 0.2) * 5.0;
      positions[i * 3 + 2] = ((i * 29) % 100 / 100 - 0.5) * 7.0;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({ color: 0xf4b942, size: 0.035, transparent: true, opacity: 0.45 })
    );
    this.scene.add(this.motes);

    this.dioramas = buildAllDioramas(this.matLib);
    Object.values(this.dioramas).forEach((d) => {
      d.visible = false;
      this.scene.add(d);
    });
  }

  getActiveShot(normTime) {
    const shots = this.shotsConfig.shots;
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      if (normTime >= s.startNorm && normTime < s.endNorm) {
        const u = clamp((normTime - s.startNorm) / (s.endNorm - s.startNorm || 1), 0, 1);
        return { shot: s, index: i, u };
      }
    }
    const last = shots[shots.length - 1];
    return { shot: last, index: shots.length - 1, u: 1 };
  }

  renderAt(time, duration) {
    const norm = clamp(time / (duration || 1), 0, 1);
    const { shot, index, u } = this.getActiveShot(norm);

    Object.entries(this.dioramas).forEach(([key, group]) => {
      const active = key === shot.diorama;
      group.visible = active;
      if (active && group.userData.update) {
        group.userData.update(u, time);
      }
    });

    // Shift accent lighting mood (crimson tension -> golden/cyan clarity after Shot 7)
    const calmMode = index >= 6;
    this.accentLight.color.setHex(calmMode ? 0xf4b942 : 0xe85d56);

    // Deterministic camera interpolation + restrained handheld drift + impact vibration
    const cam = shot.camera;
    const e = easeInOutCubic(u);
    const driftX = Math.sin(time * 0.9) * cam.driftAmp;
    const driftY = Math.cos(time * 0.7) * cam.driftAmp * 0.7;
    const vibeX = cam.vibeAmp > 0 ? Math.sin(time * 58) * cam.vibeAmp : 0;
    const vibeY = cam.vibeAmp > 0 ? Math.cos(time * 67) * cam.vibeAmp * 0.75 : 0;

    this.camera.fov = cam.fov;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(
      lerp(cam.posStart[0], cam.posEnd[0], e) + driftX + vibeX,
      lerp(cam.posStart[1], cam.posEnd[1], e) + driftY + vibeY,
      lerp(cam.posStart[2], cam.posEnd[2], e)
    );
    this.camera.lookAt(cam.lookAt[0], cam.lookAt[1], cam.lookAt[2]);

    this.motes.rotation.y = time * 0.04;
    this.renderer.render(this.scene, this.camera);
    return { shot, index, u, norm };
  }
}
