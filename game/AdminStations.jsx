import React, { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { adminDesk, laptopStation, mainStation, staffStations } from './adminData.js';

function Shape({ p, s, color, metalness = 0, emissive = false }) {
  return <mesh position={p} castShadow receiveShadow>
    <boxGeometry args={s} /><meshStandardMaterial color={color} metalness={metalness} roughness={0.69}
      emissive={emissive ? color : '#000000'} emissiveIntensity={0.68} />
  </mesh>;
}

export function Chair({ x, z }) {
  return <group position={[x, 0, z]}>
    <Shape p={[0, 0.471, 0]} s={[0.47, 0.08, 0.45]} color="#425760" />
    <Shape p={[0, 0.735, 0.201]} s={[0.445, 0.405, 0.065]} color="#415862" />
    <Shape p={[0, 0.223, 0]} s={[0.077, 0.41, 0.078]} color="#293236" metalness={0.56} />
    {Array.from({ length: 5 }, (_, i) => <group key={i} rotation-y={i * Math.PI * 2 / 5}>
      <Shape p={[0, 0.066, 0.146]} s={[0.045, 0.033, 0.293]} color="#2c383a" />
      <mesh position={[0, 0.04, 0.28]} rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.041, 0.041, 0.029, 12]} /><meshStandardMaterial color="#28323a" />
      </mesh>
    </group>)}
  </group>;
}

function HeadlineScreen({ position, size, display, on }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 720; canvas.height = 428;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#142730'; ctx.fillRect(0, 0, 720, 428);
    ctx.fillStyle = '#32494d'; ctx.fillRect(0, 0, 720, 65);
    ctx.fillStyle = '#c5efc6'; ctx.font = 'bold 29px monospace'; ctx.fillText('SUIIT / ' + display, 28, 41, 646);
    ctx.fillStyle = '#172d36'; ctx.fillRect(24, 94, 225, 304);
    ctx.fillStyle = '#394f52'; ctx.fillRect(265, 94, 430, 304);
    ctx.font = '19px monospace';
    ['Inbox', 'Files', 'Browser'].forEach((line, i) => {
      ctx.fillStyle = '#9cc8b6'; ctx.fillText(line, 47, 139 + i * 47);
    });
    ctx.fillStyle = '#e1f0de'; ctx.font = 'bold 25px monospace'; ctx.fillText('Guest workspace', 290, 145);
    ctx.fillStyle = '#aac5b6'; ctx.font = '18px monospace'; ctx.fillText('Saved campus records', 290, 189);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [display]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <group position={position}>
    <Shape p={[0, 0, -0.03]} s={[size[0] + 0.045, size[1] + 0.049, 0.07]} color="#28363e" metalness={0.31} />
    <mesh position={[0, 0, 0.008]}>
      <planeGeometry args={size} /><meshBasicMaterial map={on ? texture : null} color={on ? '#ffffff' : '#121b20'} toneMapped={false} />
    </mesh>
    <Shape p={[size[0] * 0.42, -size[1] * 0.5 - 0.015, 0.008]} s={[0.013, 0.012, 0.014]}
      color={on ? '#aae7a1' : '#d16e58'} emissive />
  </group>;
}

function Keycaps({ width }) {
  const mesh = useRef(null);
  useLayoutEffect(() => {
    const transform = new THREE.Object3D(), tint = new THREE.Color();
    let index = 0;
    for (let row = 0; row < 4; row++) for (let column = 0; column < 12; column++) {
      if (row === 1 && column === 5) continue;
      transform.position.set((column - 5.5) * width, 0.026, 0.094 + row * 0.032);
      transform.scale.set(width * 0.8, 0.016, 0.024);
      transform.updateMatrix();
      mesh.current.setMatrixAt(index, transform.matrix);
      mesh.current.setColorAt(index++, tint.set(row % 2 ? '#647474' : '#778986'));
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [width]);
  return <instancedMesh ref={mesh} args={[null, null, 47]}>
    <boxGeometry /><meshStandardMaterial roughness={0.77} />
  </instancedMesh>;
}

function Peripherals({ x, z, height, input, active, laptop = false }) {
  const refs = useRef({ mouse: null, key: null });
  useFrame(() => {
    if (!active || !input) {
      refs.current.mouse.position.set(0, 0, 0);
      refs.current.key.position.y = 0;
      return;
    }
    const event = input.current;
    const fresh = performance.now() - event.at < 240;
    refs.current.mouse.position.set(fresh && event.kind === 'mouse' ? (event.x ?? 0) * 0.08 : 0, 0,
      fresh && event.kind === 'mouse' ? (event.y ?? 0) * 0.1 : 0);
    refs.current.key.position.y = fresh && event.kind === 'key' ? -0.008 : 0;
  });
  return <group position={[x, height, z]}>
    <Shape p={[0, 0.012, 0.15]} s={[laptop ? 0.33 : 0.46, 0.023, 0.152]} color="#2d3d43" />
    <Keycaps width={laptop ? 0.025 : 0.035} />
    <group ref={node => { refs.current.key = node; }}>
      <Shape p={[-(laptop ? 0.0125 : 0.0175), 0.026, 0.126]} s={[laptop ? 0.020 : 0.028, 0.016, 0.024]} color="#647474" />
    </group>
    <Shape p={[0.333, 0.008, 0.16]} s={[0.18, 0.012, 0.23]} color="#485d61" />
    <group position={[0.333, 0.027, 0.16]}><group ref={node => { refs.current.mouse = node; }}>
      <mesh scale={[0.038, 0.025, 0.065]}><sphereGeometry args={[1, 18, 12]} /><meshStandardMaterial color="#35454b" /></mesh>
      <Shape p={[0, 0.024, -0.018]} s={[0.008, 0.013, 0.018]} color="#9ba79f" />
    </group></group>
  </group>;
}

export function DeskPerson({ info, reducedMotion }) {
  const arms = useRef([]), hands = useRef([]);
  const shoulders = useMemo(() => [new THREE.Vector3(-0.17, 1.02, 0.72), new THREE.Vector3(0.17, 1.02, 0.72)], []);
  const hand = useMemo(() => [new THREE.Vector3(), new THREE.Vector3()], []);
  const axis = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => {
    const t = reducedMotion ? 0 : clock.elapsedTime + (info.action === 'type' ? 0.7 : 2.45);
    const working = 0.45 + 0.55 * Math.pow(Math.sin(t * 0.52), 2);
    hand[0].set(-0.113 + Math.sin(t * 4.2) * 0.025 * working, 0.862 + Math.cos(t * 4) * 0.011, 0.153 + Math.sin(t * 6) * 0.031);
    hand[1].set(info.action === 'mouse' ? 0.333 : 0.12 + Math.sin(t * 3.2) * 0.03 * working, 0.87, 0.158 + Math.sin(t * 5) * 0.036);
    if (info.action === 'write') {
      hand[0].set(-0.10, 0.849, 0.19);
      hand[1].set(0.09 + Math.sin(t * 4) * 0.055, 0.862, 0.15 + Math.sin(t * 0.92) * 0.063);
    }
    for (const i of [0, 1]) {
      const arm = arms.current[i], fingers = hands.current[i];
      if (!arm || !fingers) continue;
      fingers.position.copy(hand[i]);
      axis.subVectors(hand[i], shoulders[i]);
      arm.position.copy(shoulders[i]).addScaledVector(axis, 0.5);
      arm.scale.y = axis.length();
      arm.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, axis.normalize());
    }
  });
  return <group position={[info.x, 0, info.z]}>
    <mesh position={[0, 1.01, 0.783]} scale={[0.202, 0.265, 0.137]}>
      <sphereGeometry args={[1, 20, 14]} /><meshStandardMaterial color={info.color} />
    </mesh>
    <mesh position={[0, 1.38, 0.735]} scale={[0.11, 0.149, 0.109]}>
      <sphereGeometry args={[1, 20, 16]} /><meshStandardMaterial color={info.skin} roughness={0.82} />
    </mesh>
    <mesh position={[0, 1.438, 0.776]} scale={[0.111, 0.104, 0.111]}>
      <sphereGeometry args={[1, 18, 12]} /><meshStandardMaterial color="#332927" />
    </mesh>
    {[-1, 1].map((side, i) => <React.Fragment key={side}>
      <mesh ref={node => { arms.current[i] = node; }}><cylinderGeometry args={[0.041, 0.061, 1, 12]} /><meshStandardMaterial color={info.color} /></mesh>
      <mesh ref={node => { hands.current[i] = node; }} scale={[0.049, 0.032, 0.069]}>
        <sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color={info.skin} />
        {info.action === 'write' && i === 1 &&
          <Shape p={[0.22, 0.105, -0.8]} s={[0.14, 0.18, 1.55]} color="#40556a" />}
      </mesh>
      <Shape p={[side * 0.103, 0.488, 0.509]} s={[0.137, 0.13, 0.49]} color="#36454c" />
      <Shape p={[side * 0.103, 0.235, 0.31]} s={[0.12, 0.452, 0.127]} color="#36454c" />
      <Shape p={[side * 0.099, 0.057, 0.249]} s={[0.124, 0.105, 0.226]} color="#242d2e" />
    </React.Fragment>)}
  </group>;
}

function DeskStation({ info, power = true, desk = false, active = false, input, reducedMotion }) {
  const laptop = info.id === laptopStation.id;
  const display = laptop ? 'LAPTOP' : (info.id ? 'ADMIN PC' : info.name.toUpperCase());
  const screen = info.screen ?? [info.x, 1.21, info.z - 0.14];
  return <>
    <Chair x={info.x} z={info.seatZ ?? info.z + 0.77} />
    {desk && <>
      <Shape p={[info.x, 0.776, info.z]} s={[1.28, 0.09, 0.70]} color="#997253" />
      {[-1, 1].map(side => <Shape key={side} p={[info.x + side * 0.57, 0.363, info.z]} s={[0.067, 0.727, 0.54]} color="#324141" metalness={0.31} />)}
      <DeskPerson info={info} reducedMotion={reducedMotion} />
    </>}
    <HeadlineScreen position={screen} size={laptop ? [0.346, 0.198] : [0.57, 0.331]} display={display} on={power} />
    {laptop ? <Shape p={[info.x, adminDesk.top + 0.012, info.z + 0.09]} s={[0.377, 0.027, 0.299]} color="#46545a" metalness={0.3} /> : <>
      <Shape p={[info.x, 0.976, info.z - 0.151]} s={[0.081, 0.295, 0.075]} color="#344147" metalness={0.36} />
      <Shape p={[info.x, 0.843, info.z - 0.151]} s={[0.288, 0.028, 0.16]} color="#344247" />
      <Shape p={[info.x - 0.37, 0.376, info.z - 0.09]} s={[0.20, 0.47, 0.386]} color="#29383e" />
      <Shape p={[info.x - 0.375, 0.49, info.z + 0.108]} s={[0.119, 0.025, 0.014]} color="#92a7a5" />
      <Shape p={[info.x - 0.33, 0.424, info.z + 0.108]} s={[0.016, 0.015, 0.015]} color={power ? '#9ed98c' : '#dc705e'} emissive />
      <Shape p={[info.x - 0.19, 0.523, info.z - 0.261]} s={[0.013, 0.572, 0.016]} color="#263537" />
    </>}
    <Peripherals x={info.x} z={info.z} height={adminDesk.top} input={input} active={active} laptop={laptop} />
  </>;
}

export const AdminStations = memo(function AdminStations({ computerOn, laptopOn, seat, input, reducedMotion }) {
  return <>
    <DeskStation info={mainStation} power={computerOn} active={seat?.id === mainStation.id} input={input} />
    <DeskStation info={laptopStation} power={laptopOn} active={seat?.id === laptopStation.id} input={input} />
    {staffStations.map(info => <DeskStation key={info.name} info={info} desk reducedMotion={reducedMotion} />)}
  </>;
});
