import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ToolId } from './types';
import { PLAYER_MAX_RADIUS, PLAYER_MIN_RADIUS } from './world';

export class PlayerController {
  public readonly camera: THREE.PerspectiveCamera;
  public readonly position = new THREE.Vector3(0, 1.8, 17.8);
  public yaw = 0; // Looking toward -Z (straight across the pit!)
  public pitch = -0.26; // Slightly angled down into the massive pit

  public isPointerLocked = false;
  public activeTool: ToolId = 'shovel';

  private readonly keys = new Set<string>();
  private readonly viewmodelRoot = new THREE.Group();
  private readonly viewmodels: Partial<Record<ToolId, THREE.Group>> = {};
  private swingTimer = 0;
  private swingDuration = 0.28;
  private bobPhase = 0;
  private isDraggingLook = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

  private readonly moveSpeed = 7.4;
  private readonly raycaster = new THREE.Raycaster();
  private readonly centerNDC = new THREE.Vector2(0, 0);

  constructor(camera: THREE.PerspectiveCamera, canvas: HTMLCanvasElement, loader: GLTFLoader) {
    this.camera = camera;
    this.camera.rotation.order = 'YXZ';
    this.camera.add(this.viewmodelRoot);

    // Subtle rim light attached to camera so first-person tools are always crisply lit
    const vmLight = new THREE.DirectionalLight(0xfff4e0, 0.9);
    vmLight.position.set(1.2, 1.6, 1.2);
    this.camera.add(vmLight);

    this.loadViewmodels(loader);
    this.bindInput(canvas);
    this.applyCameraTransform();
  }

  private loadViewmodels(loader: GLTFLoader): void {
    const configs: { id: ToolId; file: string; pos: [number, number, number]; rot: [number, number, number]; scale: number }[] = [
      { id: 'shovel', file: 'assets/models/shovel_vm.glb', pos: [0.46, -0.44, -0.78], rot: [0.16, -0.24, 0.08], scale: 0.72 },
      { id: 'wheelbarrow', file: 'assets/models/wheelbarrow_vm.glb', pos: [0.0, -0.64, -1.05], rot: [0.14, 0, 0], scale: 0.68 },
      { id: 'launcher', file: 'assets/models/launcher_vm.glb', pos: [0.44, -0.38, -0.74], rot: [0.05, -0.1, 0], scale: 0.74 },
    ];

    for (const cfg of configs) {
      loader.load(cfg.file, (gltf) => {
        const g = gltf.scene;
        g.position.set(...cfg.pos);
        g.rotation.set(...cfg.rot);
        g.scale.setScalar(cfg.scale);
        g.visible = this.activeTool === cfg.id;
        g.traverse((c) => {
          if (c instanceof THREE.Mesh) {
            c.castShadow = false;
            c.receiveShadow = false;
          }
        });
        this.viewmodelRoot.add(g);
        this.viewmodels[cfg.id] = g;
      });
    }
  }

  public setTool(tool: ToolId): void {
    this.activeTool = tool;
    for (const [id, g] of Object.entries(this.viewmodels)) {
      if (g) g.visible = id === tool;
    }
  }

  public triggerToolAnimation(duration = 0.28): void {
    this.swingDuration = Math.max(0.16, duration);
    this.swingTimer = this.swingDuration;
  }

  public lookBy(dx: number, dy: number): void {
    const sens = 0.0024;
    this.yaw -= dx * sens;
    this.pitch = Math.max(-1.28, Math.min(1.15, this.pitch - dy * sens));
  }

  private bindInput(canvas: HTMLCanvasElement): void {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.isDraggingLook = false;
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === canvas;
    });

    document.addEventListener('mousemove', (e) => {
      if (this.isPointerLocked) {
        this.lookBy(e.movementX, e.movementY);
      } else if (this.isDraggingLook) {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.lookBy(dx * 1.4, dy * 1.4);
      }
    });

    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 2) {
        this.isDraggingLook = true;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      }
    });
    window.addEventListener('mouseup', () => {
      this.isDraggingLook = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  public requestPointerLock(canvas: HTMLCanvasElement): void {
    if (document.pointerLockElement === canvas) return;
    try {
      const p = canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // Headless or sandboxed browsers may decline pointer lock; fallback controls still work
    }
  }

  public exitPointerLock(): void {
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        // ignore
      }
    }
  }

  public getForwardVector(target = new THREE.Vector3()): THREE.Vector3 {
    this.camera.getWorldDirection(target);
    return target;
  }

  public isLookingAtRegister(registerMeshes: THREE.Object3D[], deskPos: THREE.Vector3): boolean {
    const dist = Math.hypot(this.position.x - deskPos.x, this.position.z - deskPos.z);
    if (dist > 6.2) return false;
    if (dist < 3.4) return true;
    if (registerMeshes.length === 0) return false;
    this.raycaster.setFromCamera(this.centerNDC, this.camera);
    this.raycaster.far = 6.5;
    const hits = this.raycaster.intersectObjects(registerMeshes, false);
    return hits.length > 0;
  }

  public moveTo(x: number, z: number, lookAtX: number, lookAtY: number, lookAtZ: number): void {
    this.position.set(x, 1.8, z);
    const dx = lookAtX - x;
    const dy = lookAtY - 1.8;
    const dz = lookAtZ - z;
    this.yaw = Math.atan2(-dx, -dz);
    const horiz = Math.hypot(dx, dz);
    this.pitch = Math.max(-1.25, Math.min(1.1, Math.atan2(dy, horiz)));
    this.applyCameraTransform();
  }

  public update(dt: number, canControl: boolean, isRaining: boolean): void {
    let moveForward = 0;
    let moveRight = 0;

    if (canControl) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;

      // Hardware gamepad polling
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads[0];
      if (pad) {
        if (Math.abs(pad.axes[0]) > 0.18) moveRight += pad.axes[0];
        if (Math.abs(pad.axes[1]) > 0.18) moveForward -= pad.axes[1];
        if (Math.abs(pad.axes[2]) > 0.18) this.yaw -= pad.axes[2] * dt * 2.4;
        if (Math.abs(pad.axes[3]) > 0.18) {
          this.pitch = Math.max(-1.25, Math.min(1.1, this.pitch - pad.axes[3] * dt * 1.9));
        }
      }
    }

    const len = Math.hypot(moveForward, moveRight);
    if (len > 0.01) {
      moveForward /= Math.max(1, len);
      moveRight /= Math.max(1, len);
      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);
      const speed = this.moveSpeed * (isRaining ? 0.9 : 1.0);
      this.position.x += (fwdX * moveForward + rightX * moveRight) * speed * dt;
      this.position.z += (fwdZ * moveForward + rightZ * moveRight) * speed * dt;
      this.bobPhase += dt * 9.5;
    }

    // Clamp player to the walkable ring around the pit rim (never falls into the pit!)
    const r = Math.hypot(this.position.x, this.position.z);
    if (r < PLAYER_MIN_RADIUS) {
      const scale = PLAYER_MIN_RADIUS / Math.max(r, 0.001);
      this.position.x *= scale;
      this.position.z *= scale;
    } else if (r > PLAYER_MAX_RADIUS) {
      const scale = PLAYER_MAX_RADIUS / r;
      this.position.x *= scale;
      this.position.z *= scale;
    }

    // Keep player from clipping through the operator's desk
    const deskDx = this.position.x - 7.2;
    const deskDz = this.position.z - 14.8;
    const deskDist = Math.hypot(deskDx, deskDz);
    if (deskDist < 2.05) {
      const push = 2.05 / Math.max(deskDist, 0.001);
      this.position.x = 7.2 + deskDx * push;
      this.position.z = 14.8 + deskDz * push;
    }

    // Animate viewmodel bob + tool action swing/dump/recoil
    let swingX = 0;
    let swingY = 0;
    let swingZ = 0;
    let swingPitch = 0;

    if (this.swingTimer > 0) {
      this.swingTimer = Math.max(0, this.swingTimer - dt);
      const p = 1 - this.swingTimer / this.swingDuration;
      const arch = Math.sin(p * Math.PI);
      if (this.activeTool === 'shovel') {
        swingPitch = arch * 0.65;
        swingZ = -arch * 0.24;
        swingY = arch * 0.14;
      } else if (this.activeTool === 'wheelbarrow') {
        swingPitch = -arch * 0.72;
        swingZ = -arch * 0.28;
        swingY = arch * 0.18;
      } else {
        // Gravity launcher kickback recoil
        const kick = Math.sin(Math.min(1, p * 2.2) * Math.PI) * (1 - p);
        swingZ = kick * 0.24;
        swingPitch = kick * 0.22;
      }
    }

    const bobY = Math.sin(this.bobPhase) * 0.022 * (len > 0.01 ? 1 : 0);
    const bobX = Math.cos(this.bobPhase * 0.5) * 0.018 * (len > 0.01 ? 1 : 0);
    this.viewmodelRoot.position.set(bobX + swingX, bobY + swingY, swingZ);
    this.viewmodelRoot.rotation.set(swingPitch, 0, 0);

    this.applyCameraTransform();
  }

  public applyCameraTransform(): void {
    this.camera.position.copy(this.position);
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = 0;
  }
}
