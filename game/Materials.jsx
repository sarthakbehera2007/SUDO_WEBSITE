import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { AfterimagePass } from 'three/addons/postprocessing/AfterimagePass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { workstation } from './propLayout.js';

export function randomSource(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function materialMaps(kind) {
  const size = 128;
  const color = new Uint8Array(size * size * 4);
  const normal = color.slice(), occlusion = color.slice(), roughness = color.slice();
  const rand = randomSource(74);
  const grain = Float32Array.from({ length: size * size }, () => rand());
  const tiled = kind === 'paving' || kind === 'tile';
  const sample = (x, y) => {
    const gx = (x + size) % size, gy = (y + size) % size;
    const joint = tiled && (gx % 32 <= 1 || gy % 32 <= 1);
    const coarse = Math.sin(gx * Math.PI / 32) * Math.cos(gy * Math.PI / 16);
    return joint ? -0.45 : coarse * 0.12 + grain[gy * size + gx] * 0.19;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    const height = sample(x, y);
    const value = Math.round(233 + height * 52);
    const shade = Math.round(246 + Math.min(0, height) * 105);
    const rough = Math.round((kind === 'tile' ? 122 : 219) + height * 20);
    color.set([value, value, value, 255], i);
    occlusion.set([shade, shade, shade, 255], i);
    normal.set([128 + (sample(x - 1, y) - sample(x + 1, y)) * 70, 128 + (sample(x, y + 1) - sample(x, y - 1)) * 70, 247, 255], i);
    roughness.set([rough, rough, rough, 255], i);
  }
  return Object.fromEntries(Object.entries({ map: color, normalMap: normal, aoMap: occlusion, roughnessMap: roughness }).map(([key, data]) => {
    const texture = new THREE.DataTexture(data, size, size);
    texture.colorSpace = key === 'map' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return [key, texture];
  }));
}

export function useSurfaceMaps(kind, repeatX = 1, repeatY = 1) {
  const maps = useMemo(() => {
    const generated = materialMaps(kind);
    for (const map of Object.values(generated)) map.repeat.set(repeatX, repeatY);
    return generated;
  }, [kind, repeatX, repeatY]);
  useEffect(() => () => Object.values(maps).forEach(texture => texture.dispose()), [maps]);
  return maps;
}

export function Atmosphere() {
  const scene = useThree(state => state.scene);
  useEffect(() => {
    const w = 128, h = 64;
    const data = new Float32Array(w * h * 4);
    const sun = new THREE.Vector3(-0.38, 0.57, 0.72).normalize();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const theta = (x + 0.5) / w * Math.PI * 2;
      const vertical = Math.cos((y + 0.5) / h * Math.PI);
      const horizontal = Math.sqrt(1 - vertical * vertical);
      const align = Math.max(0, horizontal * (Math.cos(theta) * sun.x + Math.sin(theta) * sun.z) + vertical * sun.y);
      const glare = 10 * align ** 540 + 0.45 * align ** 18;
      const t = Math.max(0, vertical);
      const horizon = Math.exp(-8 * Math.abs(vertical));
      const land = vertical < -0.08 ? 0.24 : 0;
      data.set([0.43 - t * 0.28 + glare + horizon * 0.26 - land,
        0.56 - t * 0.23 + glare * 0.79 + horizon * 0.22 - land,
        0.65 - t * 0.09 + glare * 0.56 + horizon * 0.12 - land, 1], 4 * (x + y * w));
    }
    const sky = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
    sky.mapping = THREE.EquirectangularReflectionMapping;
    sky.minFilter = sky.magFilter = THREE.LinearFilter;
    sky.needsUpdate = true;
    scene.environment = sky;
    scene.background = sky;
    scene.environmentIntensity = 0.42;
    return () => {
      scene.background = null;
      scene.environment = null;
      sky.dispose();
    };
  }, [scene]);
  return null;
}

export function LobbyFloor({ position, size, variant = 'tile', color }) {
  const maps = useSurfaceMaps(variant, Math.max(1, size[0] / 3), Math.max(1, size[1] / 3));
  return <mesh position={position} rotation-x={-Math.PI / 2} receiveShadow>
    <planeGeometry args={size} />
    <meshStandardMaterial {...maps} color={color} roughness={0.83} normalScale={[0.33, 0.33]} />
  </mesh>;
}

export function ReflectionPatch() {
  return <mesh position={[workstation.x, 0.03, 1.9]} rotation-x={-Math.PI / 2} receiveShadow>
    <planeGeometry args={[4.8, 3.6]} />
    <MeshReflectorMaterial resolution={256} mirror={0} roughness={0.7} color="#8d9387"
      mixStrength={0.32} blur={[90, 32]} mixBlur={1} reflectorOffset={0.018} />
  </mesh>;
}

export function RoomDust() {
  const ref = useRef(null);
  const points = useMemo(() => {
    const rand = randomSource(53);
    return Float32Array.from({ length: 96 * 3 }, (_, i) => {
      if (i % 3 === 0) return workstation.x - 4 + rand() * 8;
      if (i % 3 === 1) return 0.5 + rand() * 2.25;
      return -1 + rand() * 5.5;
    });
  }, []);
  useFrame(({ clock }) => { ref.current.position.y = Math.sin(clock.elapsedTime * 0.46) * 0.1; });
  return <points ref={ref}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[points, 3]} /></bufferGeometry>
    <pointsMaterial color="#ffe0aa" size={0.022} transparent opacity={0.54} depthWrite={false} />
  </points>;
}

// A translucent taper gives the indoor spotlight a visible volume in Cinematic mode.
export function LightShaft({ position }) {
  const shader = useMemo(() => ({
    vertexShader: `varying vec3 point;
      void main() {
        point = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `varying vec3 point;
      void main() {
        float band = smoothstep(-1.2, 1.15, point.y);
        gl_FragColor = vec4(.99,.76,.47,band * .038);
      }`,
  }), []);
  return <mesh position={position}>
    <coneGeometry args={[1.02, 2.42, 32]} />
    <shaderMaterial {...shader} transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
  </mesh>;
}

// Temporal blending is deliberately mild and runs only during camera motion.
export function CameraFinish({ reducedMotion }) {
  const { gl, scene, camera, size } = useThree();
  const last = useRef({ pos: new THREE.Vector3(), view: new THREE.Quaternion(), ready: false });
  const effects = useMemo(() => {
    const composer = new EffectComposer(gl);
    const motion = new AfterimagePass(0);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(motion);
    composer.addPass(new OutputPass());
    return { composer, motion };
  }, [gl, scene, camera]);
  useEffect(() => {
    effects.composer.setSize(size.width, size.height);
    last.current.ready = false;
  }, [effects, size.width, size.height]);
  useEffect(() => () => {
    effects.composer.passes.forEach(pass => pass.dispose());
    effects.composer.dispose();
  }, [effects]);
  useFrame(() => {
    const prev = last.current;
    const distance = prev.pos.distanceTo(camera.position), angle = prev.view.angleTo(camera.quaternion);
    effects.motion.uniforms.damp.value = !reducedMotion && prev.ready && distance < 0.8 && angle < 0.7 && (angle > 0.025 || distance > 0.06) ? 0.17 : 0;
    prev.ready = true;
    prev.pos.copy(camera.position);
    prev.view.copy(camera.quaternion);
    effects.composer.render();
  }, 1);
  return null;
}
