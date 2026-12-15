import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AUTOMATIONS, FallingItem, MaterialDef } from './types';

export const PIT_RIM_RADIUS = 13.5;
export const PIT_BOTTOM_Y = -28.0;
export const PIT_TOP_FILL_Y = -0.9;
export const PLAYER_MIN_RADIUS = 14.35;
export const PLAYER_MAX_RADIUS = 26.5;

export interface AutomationBay {
  index: number;
  angle: number;
  padPos: THREE.Vector3;
  chuteTip: THREE.Vector3;
  inwardDir: THREE.Vector3;
  machineGroup: THREE.Group | null;
  slats: THREE.Object3D[];
  beaconMat: THREE.MeshStandardMaterial | null;
  level: number;
}

interface DustPuff {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  active: boolean;
}

export class QuarryWorld {
  public readonly scene: THREE.Scene;
  public readonly loader = new GLTFLoader();
  public readonly deskPosition = new THREE.Vector3(7.2, 0, 14.8);
  public readonly registerInteractMeshes: THREE.Object3D[] = [];
  public readonly automationBays: AutomationBay[] = [];

  private readonly sunLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly pitLight: THREE.PointLight;
  private readonly clearSkyColor = new THREE.Color(0x8ec5e8);
  private readonly rainSkyColor = new THREE.Color(0x3a4a5c);
  private readonly clearFogColor = new THREE.Color(0xc8d8e4);
  private readonly rainFogColor = new THREE.Color(0x344354);

  private groundMat!: THREE.MeshStandardMaterial;
  private pitWallMat!: THREE.MeshStandardMaterial;
  private fillMound!: THREE.Mesh;
  private fillMoundMat!: THREE.MeshStandardMaterial;
  private pitWall!: THREE.Mesh;
  private currentPitBottomY = PIT_BOTTOM_Y;
  private conveyorTemplate: THREE.Group | null = null;
  private registerLedMat: THREE.MeshStandardMaterial | null = null;
  private registerPulse = 0;

  // Falling item mesh pool
  private readonly itemPool: THREE.Mesh[] = [];
  private readonly shapeGeos: Record<MaterialDef['shape'], THREE.BufferGeometry>;
  private readonly shapeMats = new Map<string, THREE.MeshStandardMaterial>();

  // Dust impact puffs
  private readonly dustPuffs: DustPuff[] = [];

  // Rain streaks
  private rainLines!: THREE.LineSegments;
  private rainPositions!: Float32Array;
  private readonly rainCount = 1200;
  private rainVisualBlend = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.scene.background = this.clearSkyColor.clone();
    this.scene.fog = new THREE.FogExp2(this.clearFogColor.getHex(), 0.0115);

    // Physical lighting: Hemisphere fill + crisp shadow-casting Directional sun + pit depth fill
    this.hemiLight = new THREE.HemisphereLight(0xd9f0ff, 0x8b6b4a, 1.55);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.8);
    this.sunLight.position.set(26, 42, 22);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 110;
    const d = 32;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    // Subtle warm bounce light inside the pit so the bottom strata and fill mound stay readable
    this.pitLight = new THREE.PointLight(0xffd299, 140, 52, 1.6);
    this.pitLight.position.set(0, -6, 0);
    this.scene.add(this.pitLight);

    this.shapeGeos = {
      clod: new THREE.DodecahedronGeometry(0.55, 0),
      gravel: new THREE.IcosahedronGeometry(0.48, 0),
      rock: new THREE.DodecahedronGeometry(0.65, 0),
      girder: new THREE.BoxGeometry(1.35, 0.28, 0.34),
      slab: new THREE.BoxGeometry(1.05, 0.32, 0.85),
      ore: new THREE.OctahedronGeometry(0.68, 0),
    };

    this.buildTerrainAndPit();
    this.buildRimPropsAndMesas();
    this.initAutomationBays();
    this.initItemPool();
    this.initDustPool();
    this.initRainSystem();
    this.loadHeroModels();
  }

  private loadTexture(path: string, repeatX: number, repeatY: number, isColor: boolean): THREE.Texture {
    const tex = new THREE.TextureLoader().load(path);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return tex;
  }

  private buildTerrainAndPit(): void {
    const groundColor = this.loadTexture('assets/textures/quarry_ground.png', 1, 1, true);
    const groundNorm = this.loadTexture('assets/textures/quarry_ground_normal.png', 1, 1, false);
    const groundRough = this.loadTexture('assets/textures/quarry_ground_roughness.png', 1, 1, false);

    this.groundMat = new THREE.MeshStandardMaterial({
      map: groundColor,
      normalMap: groundNorm,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: groundRough,
      roughness: 0.88,
      metalness: 0.05,
    });

    // Outer quarry ground plane with circular hole for the pit
    const outerGeo = new THREE.RingGeometry(PIT_RIM_RADIUS, 88, 48, 6);
    outerGeo.rotateX(-Math.PI / 2);
    // Remap UVs to world XZ for clean organic tiling (~8.3m per tile)
    const pos = outerGeo.attributes.position;
    const uv = outerGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      uv.setXY(i, x * 0.12, z * 0.12);
      // Slight gentle outer quarry undulation far from the rim
      const r = Math.hypot(x, z);
      if (r > 29) {
        const hill = Math.sin(x * 0.07) * Math.cos(z * 0.07) * 2.2 + ((r - 29) * 0.14);
        pos.setY(i, hill);
      }
    }
    outerGeo.computeVertexNormals();
    const outerMesh = new THREE.Mesh(outerGeo, this.groundMat);
    outerMesh.receiveShadow = true;
    this.scene.add(outerMesh);

    // Massive Pit Walls (terraced stepped cylinder descending to PIT_BOTTOM_Y)
    const rockColor = this.loadTexture('assets/textures/pit_rock.png', 8, 4, true);
    const rockNorm = this.loadTexture('assets/textures/pit_rock_normal.png', 8, 4, false);
    const rockRough = this.loadTexture('assets/textures/pit_rock_roughness.png', 8, 4, false);

    this.pitWallMat = new THREE.MeshStandardMaterial({
      map: rockColor,
      normalMap: rockNorm,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: rockRough,
      roughness: 0.9,
      metalness: 0.05,
      side: THREE.BackSide,
    });

    const pitDepth = Math.abs(PIT_BOTTOM_Y) + 2;
    const wallGeo = new THREE.CylinderGeometry(PIT_RIM_RADIUS, PIT_RIM_RADIUS * 0.78, pitDepth, 32, 12, true);
    const wPos = wallGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const x = wPos.getX(i);
      const y = wPos.getY(i);
      const z = wPos.getZ(i);
      const ang = Math.atan2(z, x);
      // Stepped quarry terrace ledges + rocky irregularity
      const step = Math.sin(y * 0.65) * 0.42;
      const crag = Math.sin(ang * 7 + y * 0.3) * 0.35 + Math.cos(ang * 13) * 0.18;
      const r = Math.hypot(x, z);
      const scale = (r + step + crag) / Math.max(r, 0.001);
      wPos.setX(i, x * scale);
      wPos.setZ(i, z * scale);
    }
    wallGeo.computeVertexNormals();
    this.pitWall = new THREE.Mesh(wallGeo, this.pitWallMat);
    this.pitWall.position.y = -pitDepth * 0.5 + 0.1;
    this.pitWall.receiveShadow = true;
    this.scene.add(this.pitWall);

    // Thick concrete/stone rim collar lip around the pit edge
    const metalTex = this.loadTexture('assets/textures/industrial_metal.png', 12, 1, true);
    const rimMat = new THREE.MeshStandardMaterial({
      map: metalTex,
      color: 0xd9a742,
      roughness: 0.65,
      metalness: 0.35,
    });
    const rimCollar = new THREE.Mesh(
      new THREE.TorusGeometry(PIT_RIM_RADIUS + 0.18, 0.32, 8, 40),
      rimMat
    );
    rimCollar.rotation.x = Math.PI / 2;
    rimCollar.position.y = 0.08;
    rimCollar.receiveShadow = true;
    rimCollar.castShadow = true;
    this.scene.add(rimCollar);

    // Dynamic Rising Pit Fill Mound
    const fillTex = this.loadTexture('assets/textures/pit_fill.png', 4, 4, true);
    this.fillMoundMat = new THREE.MeshStandardMaterial({
      map: fillTex,
      roughness: 0.92,
      metalness: 0.06,
    });
    const moundGeo = new THREE.CylinderGeometry(PIT_RIM_RADIUS * 0.96, PIT_RIM_RADIUS * 0.96, 3.0, 28, 3);
    const mPos = moundGeo.attributes.position;
    for (let i = 0; i < mPos.count; i++) {
      const y = mPos.getY(i);
      if (y > 0) {
        const x = mPos.getX(i);
        const z = mPos.getZ(i);
        const r = Math.hypot(x, z);
        const dome = Math.max(0, 1 - (r / PIT_RIM_RADIUS) ** 2) * 1.65;
        const lumps = Math.sin(x * 0.9) * Math.cos(z * 0.9) * 0.42 + Math.sin(x * 2.1 + z * 1.7) * 0.18;
        mPos.setY(i, y + dome + lumps);
      }
    }
    moundGeo.computeVertexNormals();
    this.fillMound = new THREE.Mesh(moundGeo, this.fillMoundMat);
    this.fillMound.position.y = this.currentPitBottomY - 1.5;
    this.fillMound.receiveShadow = true;
    this.scene.add(this.fillMound);
  }

  private buildRimPropsAndMesas(): void {
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf0a81e, roughness: 0.55, metalness: 0.25 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x2a333d, roughness: 0.5, metalness: 0.7 });
    const lampGlow = new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: 0xffe49e,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });

    // Rim bollard posts (leaving open dumping zones, especially in front of spawn)
    const postGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.05, 8);
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      // Skip directly in front of player spawn (+Z, ang ~ PI/2)
      const deg = ((ang * 180) / Math.PI + 360) % 360;
      if (deg > 72 && deg < 112) continue;
      const r = PIT_RIM_RADIUS + 0.55;
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(Math.cos(ang) * r, 0.52, Math.sin(ang) * r);
      post.castShadow = true;
      post.receiveShadow = true;
      this.scene.add(post);
    }

    // 4 Tall Quarry Floodlight Towers around the outer perimeter
    const poleGeo = new THREE.CylinderGeometry(0.14, 0.22, 9.5, 8);
    const headGeo = new THREE.BoxGeometry(1.4, 0.45, 0.55);
    const bulbGeo = new THREE.BoxGeometry(1.15, 0.26, 0.12);
    for (let i = 0; i < 4; i++) {
      const ang = Math.PI * 0.34 + i * (Math.PI / 2);
      const r = 24.0;
      const tower = new THREE.Group();
      tower.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
      tower.lookAt(0, 0, 0);

      const pole = new THREE.Mesh(poleGeo, darkSteel);
      pole.position.y = 4.75;
      pole.castShadow = true;
      tower.add(pole);

      const head = new THREE.Mesh(headGeo, darkSteel);
      head.position.set(0, 9.5, 0.35);
      head.rotation.x = 0.45;
      tower.add(head);

      const bulb = new THREE.Mesh(bulbGeo, lampGlow);
      bulb.position.set(0, 9.38, 0.62);
      bulb.rotation.x = 0.45;
      tower.add(bulb);

      this.scene.add(tower);
    }

    // Material Supply Pile to left of spawn (-6.8, 0, 16.5)
    const supplyGroup = new THREE.Group();
    supplyGroup.position.set(-6.8, 0, 16.2);
    const dirtPile = new THREE.Mesh(
      new THREE.ConeGeometry(2.6, 1.85, 9),
      new THREE.MeshStandardMaterial({ color: 0x7b5230, roughness: 0.94 })
    );
    dirtPile.position.y = 0.9;
    dirtPile.castShadow = true;
    dirtPile.receiveShadow = true;
    supplyGroup.add(dirtPile);

    const gravelPile = new THREE.Mesh(
      new THREE.ConeGeometry(2.0, 1.45, 8),
      new THREE.MeshStandardMaterial({ color: 0x8d949c, roughness: 0.9 })
    );
    gravelPile.position.set(-2.3, 0.7, -1.2);
    gravelPile.castShadow = true;
    gravelPile.receiveShadow = true;
    supplyGroup.add(gravelPile);
    this.scene.add(supplyGroup);

    // Distant low-poly quarry cliffs / boulders framing the horizon
    const boulderGeo = new THREE.DodecahedronGeometry(1, 0);
    const boulderMat = new THREE.MeshStandardMaterial({ color: 0x8f7153, roughness: 0.92 });
    for (let i = 0; i < 22; i++) {
      const ang = (i / 22) * Math.PI * 2 + 0.12;
      const dist = 36 + (i % 4) * 7.5;
      const rock = new THREE.Mesh(boulderGeo, boulderMat);
      const sx = 3.5 + (i % 3) * 2.4;
      const sy = 2.6 + ((i * 7) % 5) * 1.5;
      const sz = 3.2 + ((i * 3) % 4) * 2.0;
      rock.scale.set(sx, sy, sz);
      rock.position.set(Math.cos(ang) * dist, sy * 0.42, Math.sin(ang) * dist);
      rock.rotation.set(i * 0.4, i * 1.1, 0);
      rock.receiveShadow = true;
      this.scene.add(rock);
    }
  }

  private initAutomationBays(): void {
    // Place 6 bays evenly around the pit rim, keeping +Z (ang ~ PI/2) open for player & desk
    const bayAngles = [
      -Math.PI * 0.5,        // North (directly across pit from spawn — very visible!)
      -Math.PI * 0.18,       // North-East
      -Math.PI * 0.82,       // North-West
      Math.PI * 0.08,        // East
      Math.PI * 0.92,        // West
      -Math.PI * 0.34,       // North-North-East
    ];

    const padGeo = new THREE.BoxGeometry(2.6, 0.14, 3.8);
    const padMat = new THREE.MeshStandardMaterial({ color: 0x39434d, roughness: 0.85, metalness: 0.25 });

    for (let i = 0; i < AUTOMATIONS.length; i++) {
      const ang = bayAngles[i];
      const padRadius = PIT_RIM_RADIUS + 2.1;
      const padPos = new THREE.Vector3(Math.cos(ang) * padRadius, 0, Math.sin(ang) * padRadius);
      const inwardDir = new THREE.Vector3(-Math.cos(ang), 0, -Math.sin(ang)).normalize();
      const chuteTip = new THREE.Vector3(
        Math.cos(ang) * (PIT_RIM_RADIUS - 0.65),
        1.75,
        Math.sin(ang) * (PIT_RIM_RADIUS - 0.65)
      );

      // Concrete foundation pad with subtle accent trim
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.set(padPos.x, 0.07, padPos.z);
      pad.lookAt(0, 0.07, 0);
      pad.receiveShadow = true;
      this.scene.add(pad);

      this.automationBays.push({
        index: i,
        angle: ang,
        padPos,
        chuteTip,
        inwardDir,
        machineGroup: null,
        slats: [],
        beaconMat: null,
        level: 0,
      });
    }
  }

  private loadHeroModels(): void {
    // Load physical operator desk + cash register GLB
    this.loader.load(
      'assets/models/cash_register_desk.glb',
      (gltf) => {
        const root = gltf.scene;
        root.position.copy(this.deskPosition);
        // Face slightly toward spawn & pit edge
        root.rotation.y = -0.52;
        root.scale.setScalar(1.18);
        root.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            this.registerInteractMeshes.push(child);
            const mat = child.material as THREE.MeshStandardMaterial;
            if (mat && mat.name === 'LEDScreen') {
              this.registerLedMat = mat;
            }
          }
        });
        this.scene.add(root);
      },
      undefined,
      () => {
        // Fallback placeholder if GLB fails
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 1.2, 1.2),
          new THREE.MeshStandardMaterial({ color: 0x6b4423 })
        );
        box.position.set(this.deskPosition.x, 0.6, this.deskPosition.z);
        this.registerInteractMeshes.push(box);
        this.scene.add(box);
      }
    );

    // Load conveyor dropper template for automation bays
    this.loader.load('assets/models/conveyor_dropper.glb', (gltf) => {
      this.conveyorTemplate = gltf.scene;
      // Instantiate any bays already upgraded from saved state
      for (const bay of this.automationBays) {
        if (bay.level > 0 && !bay.machineGroup) {
          this.spawnConveyorVisual(bay);
        }
      }
    });
  }

  public syncAutomationVisual(bayIndex: number, level: number): void {
    const bay = this.automationBays[bayIndex];
    if (!bay) return;
    bay.level = level;
    if (level > 0 && !bay.machineGroup && this.conveyorTemplate) {
      this.spawnConveyorVisual(bay);
    }
    if (bay.machineGroup) {
      const s = 1.0 + (level - 1) * 0.06;
      bay.machineGroup.scale.set(s, s, s);
    }
  }

  private spawnConveyorVisual(bay: AutomationBay): void {
    if (!this.conveyorTemplate) return;
    const clone = this.conveyorTemplate.clone(true);
    clone.position.copy(bay.padPos);
    // Conveyor chute points along -Z in exported GLB, so lookAt(0, 0, 0) points it straight into the pit!
    clone.lookAt(0, 0, 0);

    const slats: THREE.Object3D[] = [];
    let beaconMat: THREE.MeshStandardMaterial | null = null;
    const accent = AUTOMATIONS[bay.index]?.accentColor ?? 0xf5a623;

    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.name.startsWith('Slat_')) {
          slats.push(child);
        }
        const origMat = child.material as THREE.MeshStandardMaterial;
        if (origMat && origMat.name === 'HopperOrange') {
          const tinted = origMat.clone();
          tinted.color.setHex(accent);
          child.material = tinted;
        }
        if (origMat && origMat.name === 'BeaconAmber') {
          beaconMat = origMat.clone();
          child.material = beaconMat;
        }
      }
    });

    bay.machineGroup = clone;
    bay.slats = slats;
    bay.beaconMat = beaconMat;
    this.scene.add(clone);
  }

  private initItemPool(): void {
    const poolSize = 110;
    const defaultMat = new THREE.MeshStandardMaterial({ color: 0x7b5230, roughness: 0.85 });
    for (let i = 0; i < poolSize; i++) {
      const m = new THREE.Mesh(this.shapeGeos.clod, defaultMat);
      m.visible = false;
      m.castShadow = false;
      m.receiveShadow = true;
      this.scene.add(m);
      this.itemPool.push(m);
    }
  }

  private getMaterialForDef(def: MaterialDef): THREE.MeshStandardMaterial {
    let mat = this.shapeMats.get(def.id);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        color: def.color,
        roughness: def.shape === 'girder' ? 0.45 : def.shape === 'ore' ? 0.32 : 0.86,
        metalness: def.shape === 'girder' ? 0.72 : def.shape === 'ore' ? 0.35 : 0.06,
        emissive: def.shape === 'ore' ? new THREE.Color(0x136a75) : new THREE.Color(0x000000),
        emissiveIntensity: def.shape === 'ore' ? 0.8 : 0,
      });
      this.shapeMats.set(def.id, mat);
    }
    return mat;
  }

  public acquireItemMesh(def: MaterialDef): number {
    for (let i = 0; i < this.itemPool.length; i++) {
      const m = this.itemPool[i];
      if (!m.visible) {
        m.geometry = this.shapeGeos[def.shape];
        m.material = this.getMaterialForDef(def);
        m.scale.setScalar(def.scale);
        m.visible = true;
        return i;
      }
    }
    return -1;
  }

  public releaseItemMesh(idx: number): void {
    if (idx >= 0 && idx < this.itemPool.length) {
      this.itemPool[idx].visible = false;
    }
  }

  public syncFallingItems(items: FallingItem[]): void {
    for (const it of items) {
      if (it.meshIndex < 0) continue;
      const m = this.itemPool[it.meshIndex];
      m.position.set(it.x, it.y, it.z);
      m.rotation.set(it.rx, it.ry, it.rz);
    }
  }

  private initDustPool(): void {
    const geo = new THREE.DodecahedronGeometry(0.45, 0);
    for (let i = 0; i < 42; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xd9c2a3,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.dustPuffs.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.6, active: false });
    }
  }

  public spawnImpactBurst(x: number, y: number, z: number, colorHex: number): void {
    let spawned = 0;
    for (const puff of this.dustPuffs) {
      if (puff.active) continue;
      puff.active = true;
      puff.life = 0;
      puff.maxLife = 0.42 + Math.random() * 0.25;
      puff.mesh.visible = true;
      puff.mesh.position.set(x, y + 0.2, z);
      puff.mesh.scale.setScalar(0.55 + Math.random() * 0.4);
      const mat = puff.mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(colorHex).lerp(new THREE.Color(0xe6d6be), 0.5);
      mat.opacity = 0.8;
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 2.8;
      puff.vx = Math.cos(ang) * spd;
      puff.vy = 2.0 + Math.random() * 2.5;
      puff.vz = Math.sin(ang) * spd;
      spawned++;
      if (spawned >= 3) break;
    }
  }

  private initRainSystem(): void {
    this.rainPositions = new Float32Array(this.rainCount * 6);
    for (let i = 0; i < this.rainCount; i++) {
      const x = (Math.random() - 0.5) * 62;
      const y = Math.random() * 34 - 8;
      const z = (Math.random() - 0.5) * 62;
      const idx = i * 6;
      this.rainPositions[idx] = x;
      this.rainPositions[idx + 1] = y;
      this.rainPositions[idx + 2] = z;
      this.rainPositions[idx + 3] = x - 0.14;
      this.rainPositions[idx + 4] = y - 1.15;
      this.rainPositions[idx + 5] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xb9dcff,
      transparent: true,
      opacity: 0.0,
    });
    this.rainLines = new THREE.LineSegments(geo, mat);
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);
  }

  public pulseRegister(): void {
    this.registerPulse = 1.0;
  }

  public setPitTier(tier: number): void {
    // Each completed tier deepens the visible quarry by 22%, without moving the rim.
    const safeTier = Math.max(1, Math.min(40, Math.floor(tier)));
    const depthScale = 1 + (safeTier - 1) * 0.22;
    const wallHeight = Math.abs(PIT_BOTTOM_Y) + 2;
    this.currentPitBottomY = PIT_BOTTOM_Y * depthScale;
    this.pitWall.scale.y = depthScale;
    this.pitWall.position.y = -wallHeight * depthScale * 0.5 + 0.1;
    this.fillMound.position.y = this.currentPitBottomY - 1.5;
    this.pitLight.position.y = this.currentPitBottomY + Math.min(22, Math.abs(this.currentPitBottomY) * 0.78);
  }

  public getFillSurfaceY(fillRatio: number): number {
    const clamped = Math.max(0, Math.min(1, fillRatio));
    return this.currentPitBottomY + clamped * (PIT_TOP_FILL_Y - this.currentPitBottomY);
  }

  public update(dt: number, elapsed: number, fillRatio: number, isRaining: boolean): void {
    // Update rising pit fill mound height
    const targetSurfaceY = this.getFillSurfaceY(fillRatio);
    const targetMoundY = targetSurfaceY - 1.4;
    this.fillMound.position.y += (targetMoundY - this.fillMound.position.y) * Math.min(1, dt * 6);

    // Animate cash register LED pulse on earnings
    if (this.registerPulse > 0) {
      this.registerPulse = Math.max(0, this.registerPulse - dt * 3.5);
      if (this.registerLedMat) {
        this.registerLedMat.emissiveIntensity = 2.0 + this.registerPulse * 4.0;
      }
    }

    // Animate active automated conveyors (belt slats + blinking amber beacons)
    const speedFactor = isRaining ? 0.68 : 1.0;
    for (const bay of this.automationBays) {
      if (!bay.machineGroup || bay.level <= 0) continue;
      if (bay.beaconMat) {
        bay.beaconMat.emissiveIntensity = 1.4 + Math.sin(elapsed * 5 + bay.index) * 0.9;
      }
      for (let i = 0; i < bay.slats.length; i++) {
        const slat = bay.slats[i];
        // Scroll slat toward -Z (over pit edge) and wrap
        slat.position.z -= dt * (1.2 + bay.level * 0.25) * speedFactor;
        if (slat.position.z < -1.6) {
          slat.position.z += 3.2;
        }
        slat.position.y = 1.56 - slat.position.z * 0.08;
      }
    }

    // Update impact dust puffs
    for (const puff of this.dustPuffs) {
      if (!puff.active) continue;
      puff.life += dt;
      if (puff.life >= puff.maxLife) {
        puff.active = false;
        puff.mesh.visible = false;
        continue;
      }
      puff.mesh.position.x += puff.vx * dt;
      puff.mesh.position.y += puff.vy * dt;
      puff.mesh.position.z += puff.vz * dt;
      puff.vy -= 4.5 * dt;
      const t = puff.life / puff.maxLife;
      puff.mesh.scale.setScalar(0.6 + t * 1.35);
      (puff.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.72;
    }

    // Dynamic Weather Transition (Clear <-> Heavy Rainstorm)
    const targetRain = isRaining ? 1 : 0;
    this.rainVisualBlend += (targetRain - this.rainVisualBlend) * Math.min(1, dt * 2.2);

    const bg = this.scene.background as THREE.Color;
    bg.lerpColors(this.clearSkyColor, this.rainSkyColor, this.rainVisualBlend);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.lerpColors(this.clearFogColor, this.rainFogColor, this.rainVisualBlend);
    fog.density = 0.0115 + this.rainVisualBlend * 0.011;

    this.sunLight.intensity = 2.8 - this.rainVisualBlend * 1.45;
    this.hemiLight.intensity = 1.55 - this.rainVisualBlend * 0.45;

    // Slick wet surfaces during rain!
    this.groundMat.roughness = 0.88 - this.rainVisualBlend * 0.56;
    this.pitWallMat.roughness = 0.90 - this.rainVisualBlend * 0.48;
    this.fillMoundMat.roughness = 0.92 - this.rainVisualBlend * 0.50;

    // Rain particle streak motion
    const rainMat = this.rainLines.material as THREE.LineBasicMaterial;
    rainMat.opacity = this.rainVisualBlend * 0.58;
    this.rainLines.visible = this.rainVisualBlend > 0.02;
    if (this.rainLines.visible) {
      const posArr = this.rainPositions;
      const fallStep = 28 * dt;
      const windStep = 3.2 * dt;
      for (let i = 0; i < this.rainCount; i++) {
        const idx = i * 6;
        posArr[idx] -= windStep;
        posArr[idx + 1] -= fallStep;
        posArr[idx + 3] -= windStep;
        posArr[idx + 4] -= fallStep;
        if (posArr[idx + 1] < -10) {
          const rx = (Math.random() - 0.5) * 62;
          const ry = 22 + Math.random() * 6;
          const rz = (Math.random() - 0.5) * 62;
          posArr[idx] = rx;
          posArr[idx + 1] = ry;
          posArr[idx + 2] = rz;
          posArr[idx + 3] = rx - 0.14;
          posArr[idx + 4] = ry - 1.15;
          posArr[idx + 5] = rz;
        }
      }
      this.rainLines.geometry.attributes.position.needsUpdate = true;
    }
  }
}
