import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Maximize2,
  Minimize2,
  RotateCcw,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Layers,
} from 'lucide-react';
import type { ComponentNode, VehicleConfig, ViewModeId } from '../types/automotive';
import { createGarageFloorTexture, createRadialShadowTexture } from '../three/materials';
import { buildMonteCarlo3D } from '../three/monteCarloModel';
import { buildGti3D } from '../three/gtiModel';
import type { BuiltVehicleScene } from '../three/vehicleBuilderCommon';
import { getViewModePreset, resolveConnectedComponents, VIEW_MODE_PRESETS } from '../three/viewModes';

interface VehicleViewport3DProps {
  vehicle: VehicleConfig;
  components: ComponentNode[];
  selectedComponentId: string | null;
  onSelectComponent: (componentId: string | null) => void;
  viewMode: ViewModeId;
  onChangeViewMode: (mode: ViewModeId) => void;
  explodeAmount: number;
  onChangeExplodeAmount: (val: number) => void;
  hoodOpen: boolean;
  onToggleHood: () => void;
  doorsOpen: boolean;
  onToggleDoors: () => void;
  trunkOpen: boolean;
  onToggleTrunk: () => void;
  showBodyPanels: boolean;
  onToggleBodyPanels: () => void;
  hiddenComponentIds: string[];
  onResetScene: () => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const VehicleViewport3D: React.FC<VehicleViewport3DProps> = ({
  vehicle,
  components,
  selectedComponentId,
  onSelectComponent,
  viewMode,
  onChangeViewMode,
  explodeAmount,
  onChangeExplodeAmount,
  hoodOpen,
  onToggleHood,
  doorsOpen,
  onToggleDoors,
  trunkOpen,
  onToggleTrunk,
  showBodyPanels,
  onToggleBodyPanels,
  hiddenComponentIds,
  onResetScene,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  const [webglError, setWebglError] = useState<string | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<{
    name: string;
    category: string;
    x: number;
    y: number;
  } | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Latest props & callbacks in refs so WebGLRenderer mounts once and never resets on HUD state changes
  const propsRef = useRef({
    vehicle,
    components,
    selectedComponentId,
    onSelectComponent,
    viewMode,
    explodeAmount,
    hoodOpen,
    doorsOpen,
    trunkOpen,
    showBodyPanels,
    hiddenComponentIds,
  });
  propsRef.current = {
    vehicle,
    components,
    selectedComponentId,
    onSelectComponent,
    viewMode,
    explodeAmount,
    hoodOpen,
    doorsOpen,
    trunkOpen,
    showBodyPanels,
    hiddenComponentIds,
  };

  // Bridge imperative camera/scene triggers into the mounted WebGL controller
  const engineBridgeRef = useRef<{
    requestRender: () => void;
    setCameraGoal: (pos: [number, number, number], target: [number, number, number]) => void;
    rebuildVehicle: (v: VehicleConfig, comps: ComponentNode[]) => void;
    updateHighlightsAndVisibility: () => void;
  } | null>(null);

  // Mount WebGL scene once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : 'WebGL initialization unavailable in this browser.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(mountEl.clientWidth || 960, mountEl.clientHeight || 600);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0d11);
    scene.fog = new THREE.FogExp2(0x0b0d11, 0.042);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const initW = mountEl.clientWidth || 960;
    const initH = mountEl.clientHeight || 600;
    const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.1, 80);
    const initialPreset = getViewModePreset(propsRef.current.viewMode);
    const computeFramedPos = (pos: [number, number, number], target: [number, number, number]): [number, number, number] => {
      const aspect = (mountEl.clientWidth || 960) / Math.max(1, mountEl.clientHeight || 600);
      const scale = aspect < 0.72 ? 1.72 : aspect < 0.95 ? 1.45 : aspect < 1.15 ? 1.2 : 1.0;
      return [
        target[0] + (pos[0] - target[0]) * scale,
        target[1] + (pos[1] - target[1]) * scale,
        target[2] + (pos[2] - target[2]) * scale,
      ];
    };
    const initFramed = computeFramedPos(initialPreset.cameraPos, initialPreset.cameraTarget);
    camera.position.set(...initFramed);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.cameraTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.autoRotate = false;
    controls.minDistance = 0.85;
    controls.maxDistance = 14.0;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.update();

    // 3-point balanced automotive workshop lighting
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x161922, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.2);
    keyLight.position.set(4.5, 6.8, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -3.4;
    keyLight.shadow.camera.right = 3.4;
    keyLight.shadow.camera.top = 3.4;
    keyLight.shadow.camera.bottom = -3.4;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.15);
    rimLight.position.set(-4.5, 3.6, -4.5);
    scene.add(rimLight);

    // Garage floor & soft radial contact shadow
    const floorTex = createGarageFloorTexture(maxAnisotropy);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: floorTex,
      roughness: 0.78,
      metalness: 0.14,
    });
    const floorGeo = new THREE.PlaneGeometry(36, 36);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const shadowTex = createRadialShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const shadowGeo = new THREE.PlaneGeometry(2.6, 5.1);
    shadowGeo.rotateX(-Math.PI / 2);
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.position.y = 0.015;
    scene.add(contactShadow);

    // 3D Connection lines between selected part and its connectedTo components
    const connectionLineGeo = new THREE.BufferGeometry();
    const connectionLineMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.88,
      depthTest: false,
    });
    const connectionLines = new THREE.LineSegments(connectionLineGeo, connectionLineMat);
    connectionLines.renderOrder = 10;
    connectionLines.visible = false;
    scene.add(connectionLines);

    let activeVehicle: BuiltVehicleScene | null = null;
    let hoveredMeshId: string | null = null;

    // Animation targets
    const camPosGoal = new THREE.Vector3(...initialPreset.cameraPos);
    const camTargetGoal = new THREE.Vector3(...initialPreset.cameraTarget);
    let camTransitionActive = false;

    let currentExplode = propsRef.current.explodeAmount;
    let currentHoodAngle = propsRef.current.hoodOpen ? 0.84 : 0;
    let currentDoorAngle = propsRef.current.doorsOpen ? 1.05 : 0;
    let currentTrunkAngle = propsRef.current.trunkOpen ? 0.92 : 0;

    // On-demand render scheduler with software-WebGL fence pacing
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTickTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 75);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 75);
      }
    }

    const updateConnectionLines = () => {
      if (!activeVehicle) {
        connectionLines.visible = false;
        return;
      }
      const { selectedComponentId: selId, components: allComps } = propsRef.current;
      const selComp = allComps.find((c) => c.id === selId);
      if (!selComp) {
        connectionLines.visible = false;
        return;
      }
      const srcHandle = activeVehicle.parts.get(selComp.meshId);
      if (!srcHandle || !srcHandle.group.visible) {
        connectionLines.visible = false;
        return;
      }
      const connected = resolveConnectedComponents(selComp, allComps);
      const positions: number[] = [];
      srcHandle.group.getWorldPosition(_vec3A);

      for (const targetComp of connected) {
        const dstHandle = activeVehicle.parts.get(targetComp.meshId);
        if (!dstHandle || !dstHandle.group.visible) continue;
        dstHandle.group.getWorldPosition(_vec3B);
        positions.push(_vec3A.x, _vec3A.y, _vec3A.z, _vec3B.x, _vec3B.y, _vec3B.z);
      }

      if (positions.length === 0) {
        connectionLines.visible = false;
        return;
      }
      connectionLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      connectionLineGeo.computeBoundingSphere();
      connectionLines.visible = true;
    };

    const updateHighlightsAndVisibility = () => {
      if (!activeVehicle) return;
      const {
        components: comps,
        selectedComponentId: selId,
        viewMode: mode,
        showBodyPanels: panelsOn,
        hiddenComponentIds: hiddenIds,
      } = propsRef.current;

      const preset = getViewModePreset(mode);
      const selectedMeshId = comps.find((c) => c.id === selId)?.meshId ?? null;
      const hiddenSet = new Set(hiddenIds);

      // Exterior body visibility & cutaway logic
      activeVehicle.shell.bodyPanelsGroup.visible = panelsOn && !preset.cutawayBody;
      activeVehicle.shell.underFloorGroup.visible = panelsOn && !preset.cutawayFloor;
      activeVehicle.shell.wheelsGroup.visible = !preset.fadeWheels;

      for (const comp of comps) {
        const handle = activeVehicle.parts.get(comp.meshId);
        if (!handle) continue;

        const isHiddenByUser = hiddenSet.has(comp.id);
        handle.group.visible = !isHiddenByUser;

        const isSelected = comp.meshId === selectedMeshId;
        const isHovered = comp.meshId === hoveredMeshId;

        for (const mat of handle.ownedMaterials) {
          const base = handle.baseEmissive.get(mat);
          if (isSelected) {
            mat.emissive.setHex(0x2f80ed);
            mat.emissiveIntensity = 0.72;
          } else if (isHovered) {
            mat.emissive.setHex(0x38bdf8);
            mat.emissiveIntensity = 0.42;
          } else if (base) {
            mat.emissive.setHex(base.hex);
            mat.emissiveIntensity = base.intensity;
          }
        }
      }
      updateConnectionLines();
    };

    const rebuildVehicle = (v: VehicleConfig, comps: ComponentNode[]) => {
      if (activeVehicle) {
        scene.remove(activeVehicle.root);
        activeVehicle.dispose();
        activeVehicle = null;
      }
      const vehicleComps = comps.filter((c) => c.vehicleId === v.id);
      activeVehicle =
        v.bodyStyle === 'hatchback'
          ? buildGti3D(vehicleComps, isSoftwareGl, maxAnisotropy)
          : buildMonteCarlo3D(vehicleComps, isSoftwareGl, maxAnisotropy);
      scene.add(activeVehicle.root);

      // Apply current hinge/explode state immediately on vehicle swap
      currentExplode = propsRef.current.explodeAmount;
      currentHoodAngle = propsRef.current.hoodOpen ? 0.84 : 0;
      currentDoorAngle = propsRef.current.doorsOpen ? 1.05 : 0;
      currentTrunkAngle = propsRef.current.trunkOpen ? 0.92 : 0;

      activeVehicle.shell.hoodPivot.rotation.x = -currentHoodAngle;
      activeVehicle.shell.leftDoorPivot.rotation.y = currentDoorAngle;
      activeVehicle.shell.rightDoorPivot.rotation.y = -currentDoorAngle;
      activeVehicle.shell.trunkPivot.rotation.x = currentTrunkAngle;

      activeVehicle.parts.forEach((h) => {
        h.group.position.copy(h.basePosition).addScaledVector(h.explodedOffset, currentExplode);
      });

      updateHighlightsAndVisibility();

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      requestRender();
    };

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const dt = Math.min(0.1, Math.max(0.001, (now - lastTickTime) / 1000));
        lastTickTime = now;

        let needsMoreFrames = false;

        // 1. Exponential damping for scripted camera preset / part focus
        if (camTransitionActive) {
          const factor = 1 - Math.exp(-8 * dt);
          camera.position.lerp(camPosGoal, factor);
          controls.target.lerp(camTargetGoal, factor);
          if (
            camera.position.distanceTo(camPosGoal) < 0.015 &&
            controls.target.distanceTo(camTargetGoal) < 0.015
          ) {
            camera.position.copy(camPosGoal);
            controls.target.copy(camTargetGoal);
            camTransitionActive = false;
          } else {
            needsMoreFrames = true;
          }
        }

        // 2. Smooth exploded-view & hinge articulation damping
        if (activeVehicle) {
          const targetExplode = propsRef.current.explodeAmount;
          const targetHood = propsRef.current.hoodOpen ? 0.84 : 0;
          const targetDoors = propsRef.current.doorsOpen ? 1.05 : 0;
          const targetTrunk = propsRef.current.trunkOpen ? 0.92 : 0;

          if (Math.abs(currentExplode - targetExplode) > 0.003) {
            currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 9, dt);
            needsMoreFrames = true;
          } else {
            currentExplode = targetExplode;
          }

          if (Math.abs(currentHoodAngle - targetHood) > 0.003) {
            currentHoodAngle = THREE.MathUtils.damp(currentHoodAngle, targetHood, 8, dt);
            needsMoreFrames = true;
          } else {
            currentHoodAngle = targetHood;
          }

          if (Math.abs(currentDoorAngle - targetDoors) > 0.003) {
            currentDoorAngle = THREE.MathUtils.damp(currentDoorAngle, targetDoors, 8, dt);
            needsMoreFrames = true;
          } else {
            currentDoorAngle = targetDoors;
          }

          if (Math.abs(currentTrunkAngle - targetTrunk) > 0.003) {
            currentTrunkAngle = THREE.MathUtils.damp(currentTrunkAngle, targetTrunk, 8, dt);
            needsMoreFrames = true;
          } else {
            currentTrunkAngle = targetTrunk;
          }

          activeVehicle.shell.hoodPivot.rotation.x = -currentHoodAngle;
          activeVehicle.shell.leftDoorPivot.rotation.y = currentDoorAngle;
          activeVehicle.shell.rightDoorPivot.rotation.y = -currentDoorAngle;
          activeVehicle.shell.trunkPivot.rotation.x = currentTrunkAngle;

          activeVehicle.parts.forEach((h) => {
            h.group.position.copy(h.basePosition).addScaledVector(h.explodedOffset, currentExplode);
          });
          updateConnectionLines();
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (needsMoreFrames || renderDirty) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    // OrbitControls events
    const onControlsStart = () => {
      camTransitionActive = false;
    };
    const onControlsChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('change', onControlsChange);

    // Raycasting for component click & throttled hover tooltip
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverTime = 0;

    const findHitComponent = (clientX: number, clientY: number): ComponentNode | null => {
      if (!activeVehicle) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(activeVehicle.selectableMeshes, false);
      for (const hit of hits) {
        if (!hit.object.visible) continue;
        let obj: THREE.Object3D | null = hit.object;
        let visibleAllUp = true;
        while (obj) {
          if (!obj.visible) {
            visibleAllUp = false;
            break;
          }
          obj = obj.parent;
        }
        if (!visibleAllUp) continue;
        const meshId = hit.object.userData.meshId as string | undefined;
        if (meshId) {
          const match = propsRef.current.components.find(
            (c) => c.vehicleId === propsRef.current.vehicle.id && c.meshId === meshId,
          );
          if (match) return match;
        }
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist >= 6) return;
      const match = findHitComponent(e.clientX, e.clientY);
      if (match) {
        propsRef.current.onSelectComponent(match.id);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 65) return;
      lastHoverTime = now;
      const match = findHitComponent(e.clientX, e.clientY);
      const nextMeshId = match ? match.meshId : null;
      if (nextMeshId !== hoveredMeshId) {
        hoveredMeshId = nextMeshId;
        updateHighlightsAndVisibility();
        requestRender();
      }
      if (match && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        renderer.domElement.style.cursor = 'pointer';
        setHoveredInfo({
          name: match.name,
          category: match.partCategory,
          x: Math.min(rect.width - 220, Math.max(16, e.clientX - rect.left + 14)),
          y: Math.min(rect.height - 70, Math.max(16, e.clientY - rect.top - 18)),
        });
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredInfo(null);
      }
    };

    const onPointerLeave = () => {
      if (hoveredMeshId) {
        hoveredMeshId = null;
        updateHighlightsAndVisibility();
        requestRender();
      }
      setHoveredInfo(null);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D graphics context paused. Restoring view...');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let lastAspectBucket = (initW / Math.max(1, initH)) < 0.95 ? 'portrait' : 'landscape';
    const resizeObserver = new ResizeObserver(() => {
      if (!mountEl) return;
      const w = mountEl.clientWidth;
      const h = mountEl.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      const bucket = w / h < 0.95 ? 'portrait' : 'landscape';
      if (bucket !== lastAspectBucket) {
        lastAspectBucket = bucket;
        const preset = getViewModePreset(propsRef.current.viewMode);
        const framed = computeFramedPos(preset.cameraPos, preset.cameraTarget);
        camera.position.set(...framed);
        controls.target.set(...preset.cameraTarget);
        camPosGoal.set(...framed);
        camTargetGoal.set(...preset.cameraTarget);
        camTransitionActive = false;
        controls.update();
      }
      requestRender();
    });
    resizeObserver.observe(mountEl);

    engineBridgeRef.current = {
      requestRender,
      setCameraGoal: (pos, target) => {
        const framed = computeFramedPos(pos, target);
        camPosGoal.set(...framed);
        camTargetGoal.set(...target);
        camTransitionActive = true;
        requestRender();
      },
      rebuildVehicle,
      updateHighlightsAndVisibility,
    };

    rebuildVehicle(propsRef.current.vehicle, propsRef.current.components);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      if (activeVehicle) activeVehicle.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      floorTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      connectionLineGeo.dispose();
      connectionLineMat.dispose();
      envTex.dispose();
      renderer.dispose();
      engineBridgeRef.current = null;
    };
  }, []);

  // Rebuild 3D vehicle only when active vehicle changes
  useEffect(() => {
    engineBridgeRef.current?.rebuildVehicle(vehicle, components);
    const preset = getViewModePreset(viewMode);
    engineBridgeRef.current?.setCameraGoal(preset.cameraPos, preset.cameraTarget);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicle.id]);

  // Smooth camera transition when switching view mode
  useEffect(() => {
    const preset = getViewModePreset(viewMode);
    engineBridgeRef.current?.setCameraGoal(preset.cameraPos, preset.cameraTarget);
    engineBridgeRef.current?.updateHighlightsAndVisibility();
    engineBridgeRef.current?.requestRender();
  }, [viewMode]);

  // Smooth camera focus + highlight when selecting a component
  useEffect(() => {
    engineBridgeRef.current?.updateHighlightsAndVisibility();
    if (selectedComponentId) {
      const comp = components.find((c) => c.id === selectedComponentId && c.vehicleId === vehicle.id);
      if (comp) {
        const cx = comp.cameraTarget[0] + comp.cameraOffset[0] + comp.explodedOffset[0] * explodeAmount;
        const cy = comp.cameraTarget[1] + comp.cameraOffset[1] + comp.explodedOffset[1] * explodeAmount;
        const cz = comp.cameraTarget[2] + comp.cameraOffset[2] + comp.explodedOffset[2] * explodeAmount;
        const tx = comp.cameraTarget[0] + comp.explodedOffset[0] * explodeAmount;
        const ty = comp.cameraTarget[1] + comp.explodedOffset[1] * explodeAmount;
        const tz = comp.cameraTarget[2] + comp.explodedOffset[2] * explodeAmount;
        engineBridgeRef.current?.setCameraGoal([cx, cy, cz], [tx, ty, tz]);
      }
    }
    engineBridgeRef.current?.requestRender();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedComponentId]);

  // Update visual visibility & animations on toggles
  useEffect(() => {
    engineBridgeRef.current?.updateHighlightsAndVisibility();
    engineBridgeRef.current?.requestRender();
  }, [explodeAmount, hoodOpen, doorsOpen, trunkOpen, showBodyPanels, hiddenComponentIds]);

  const handleToggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  const selectedComp = components.find((c) => c.id === selectedComponentId && c.vehicleId === vehicle.id);

  return (
    <div
      ref={containerRef}
      data-testid="vehicle-canvas-wrap"
      data-vehicle-id={vehicle.id}
      data-view-mode={viewMode}
      data-selected-component={selectedComp?.id ?? ''}
      data-explode={explodeAmount.toFixed(2)}
      className="relative w-full h-full min-h-[460px] bg-[#0b0d11] overflow-hidden select-none"
    >
      {/* Dedicated isolated WebGL canvas mount node */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* WebGL Error / Fallback Overlay */}
      {webglError && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0b0d11] p-6 text-center">
          <p className="font-display text-lg font-semibold text-[#eef1f6] mb-2">
            3D Viewport Unavailable
          </p>
          <p className="text-sm text-[#a4acb9] max-w-md">{webglError}</p>
        </div>
      )}

      {/* Minimal Top-Left Vehicle Context Label (Zero clutter, zero backdrop-filter) */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-col gap-0.5 rounded-lg bg-[#12151ce8] border border-white/10 px-3 py-2">
        <div className="text-xs font-medium text-[#38bdf8]">
          {getViewModePreset(viewMode).label}
        </div>
        <div className="text-xs text-[#eef1f6] font-medium">
          {vehicle.year} {vehicle.make} {vehicle.model} · {vehicle.engineCode}
        </div>
        {selectedComp && (
          <div className="text-[11px] text-[#d4d8e0]">
            Selected: {selectedComp.name}
          </div>
        )}
      </div>

      {/* Hover Tooltip Projected Above Cursor */}
      {hoveredInfo && (
        <div
          className="pointer-events-none absolute z-20 rounded-md bg-[#12151cf5] border border-[#38bdf8]/40 px-2.5 py-1.5 shadow-lg max-w-[240px]"
          style={{ left: hoveredInfo.x, top: hoveredInfo.y }}
        >
          <div className="text-xs font-semibold text-[#eef1f6] truncate">{hoveredInfo.name}</div>
          <div className="text-[11px] text-[#38bdf8]">{hoveredInfo.category}</div>
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock (Zero Viewport Occlusion) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex flex-col items-center px-3">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          aria-expanded={!dockCollapsed}
          aria-label={dockCollapsed ? 'Show 3D Controls' : 'Hide 3D Controls'}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-md bg-[#12151cf0] border border-white/15 px-3 py-1.5 text-xs font-medium text-[#d4d8e0] hover:text-white hover:border-[#38bdf8]/50 transition-colors min-h-[32px]"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto w-full max-w-[920px] rounded-xl bg-[#12151cf2] border border-white/12 px-3 py-2.5 shadow-2xl flex flex-col gap-2">
            {/* Row 1: 10 Viewing Modes horizontal scroll strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {VIEW_MODE_PRESETS.map((preset) => {
                const active = preset.id === viewMode;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChangeViewMode(preset.id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 min-h-[36px] transition-colors ${
                      active
                        ? 'bg-[#2f80ed] text-white'
                        : 'bg-[#181c25] text-[#a4acb9] hover:text-[#eef1f6] hover:bg-[#1f2532]'
                    }`}
                  >
                    {preset.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Row 2: Articulation toggles + Exploded View slider + Reset / Fullscreen */}
            <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/10 overflow-x-auto">
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onToggleHood}
                  aria-pressed={hoodOpen}
                  className={`px-2 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 min-h-[36px] border transition-colors ${
                    hoodOpen
                      ? 'bg-[#2f80ed]/20 border-[#38bdf8]/60 text-[#eef1f6]'
                      : 'bg-[#181c25] border-white/10 text-[#a4acb9] hover:text-white'
                  }`}
                >
                  {hoodOpen ? 'Close Hood' : 'Open Hood'}
                </button>
                <button
                  type="button"
                  onClick={onToggleDoors}
                  aria-pressed={doorsOpen}
                  className={`px-2 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 min-h-[36px] border transition-colors ${
                    doorsOpen
                      ? 'bg-[#2f80ed]/20 border-[#38bdf8]/60 text-[#eef1f6]'
                      : 'bg-[#181c25] border-white/10 text-[#a4acb9] hover:text-white'
                  }`}
                >
                  {doorsOpen ? 'Close Doors' : 'Open Doors'}
                </button>
                <button
                  type="button"
                  onClick={onToggleTrunk}
                  aria-pressed={trunkOpen}
                  className={`px-2 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 min-h-[36px] border transition-colors ${
                    trunkOpen
                      ? 'bg-[#2f80ed]/20 border-[#38bdf8]/60 text-[#eef1f6]'
                      : 'bg-[#181c25] border-white/10 text-[#a4acb9] hover:text-white'
                  }`}
                >
                  {trunkOpen
                    ? vehicle.bodyStyle === 'hatchback'
                      ? 'Close Hatch'
                      : 'Close Trunk'
                    : vehicle.bodyStyle === 'hatchback'
                      ? 'Open Hatch'
                      : 'Open Trunk'}
                </button>
                <button
                  type="button"
                  onClick={onToggleBodyPanels}
                  aria-pressed={!showBodyPanels}
                  className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 min-h-[36px] border transition-colors ${
                    !showBodyPanels
                      ? 'bg-[#2f80ed]/20 border-[#38bdf8]/60 text-[#eef1f6]'
                      : 'bg-[#181c25] border-white/10 text-[#a4acb9] hover:text-white'
                  }`}
                >
                  {showBodyPanels ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showBodyPanels ? 'Hide Panels' : 'Show Panels'}</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <label className="flex items-center gap-1.5 text-xs text-[#d4d8e0]">
                  <Layers className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span className="whitespace-nowrap">Explode</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={explodeAmount}
                    onChange={(e) => onChangeExplodeAmount(Number(e.target.value))}
                    aria-label="Exploded View Separation"
                    className="w-16 xl:w-24 accent-[#2f80ed] cursor-pointer"
                  />
                  <span className="font-mono-tabular text-[11px] text-[#a4acb9] w-8 text-right">
                    {Math.round(explodeAmount * 100)}%
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    onResetScene();
                    const preset = getViewModePreset('exterior');
                    engineBridgeRef.current?.setCameraGoal(preset.cameraPos, preset.cameraTarget);
                  }}
                  aria-label="Reset 3D Camera and View"
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium bg-[#181c25] border border-white/10 text-[#d4d8e0] hover:text-white min-h-[36px] whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                  className="inline-flex items-center justify-center p-2 rounded-md bg-[#181c25] border border-white/10 text-[#d4d8e0] hover:text-white min-h-[36px] min-w-[36px]"
                >
                  {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
