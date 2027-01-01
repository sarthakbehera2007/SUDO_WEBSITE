import React, { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { cameraPlacements, cctvDesk, figures, hotspots, kioskPosition, lampPosition, mapPosition, portableItems, racks, workstation } from './propLayout.js';
import { AdminStations, Chair, DeskPerson } from './AdminStations.jsx';
import { encodedNote } from './chapter1.js';
import { layout } from './navigation.js';
import { CameraFinish, LightShaft, LobbyFloor, ReflectionPatch, RoomDust, randomSource } from './Materials.jsx';

export function Block({ pos, size, color, metalness = 0, roughness = 0.74, emission = false }) {
  return <mesh position={pos} castShadow receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={roughness} metalness={metalness}
      emissive={emission ? color : '#000000'} emissiveIntensity={emission ? 0.75 : 0} />
  </mesh>;
}

function Screen({ text, color = '#8ce2bd', pos, size = [0.72, 0.43], on = true, angle = 0, background = '#102027' }) {
  const image = useMemo(() => {
    const surface = document.createElement('canvas');
    surface.width = 512; surface.height = 256;
    const ctx = surface.getContext('2d');
    ctx.fillStyle = background; ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.strokeRect(13, 13, 486, 230);
    ctx.fillStyle = color;
    ctx.font = 'bold 38px monospace';
    ctx.textBaseline = 'middle';
    const lines = text.split('\n');
    lines.forEach((line, index) => ctx.fillText(line, 34, 128 + (index - (lines.length - 1) / 2) * 50, 444));
    for (let y = 4; y < 256; y += 5) { ctx.fillStyle = '#00000012'; ctx.fillRect(0, y, 512, 1); }
    const texture = new THREE.CanvasTexture(surface);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, [text, background, color]);
  useEffect(() => () => image.dispose(), [image]);
  return <group position={pos} rotation-y={angle}>
    <Block pos={[0, 0, -0.03]} size={[size[0] + 0.055, size[1] + 0.055, 0.075]} color="#20292d" metalness={0.32} />
    <mesh position={[0, 0, 0.011]}>
      <planeGeometry args={size} />
      <meshBasicMaterial color={on ? '#ffffff' : '#151c21'} map={on ? image : null} toneMapped={false} />
    </mesh>
  </group>;
}

function Desk({ width, depth, pos }) {
  return <group position={pos}>
    <Block size={[width, 0.12, depth]} pos={[0, 0.76, 0]} color="#91684a" />
    {[-1, 1].flatMap(s => [-1, 1].map(t => <Block key={s + '/' + t} size={[0.105, 0.7, 0.11]}
      pos={[s * (width / 2 - 0.13), 0.35, t * (depth / 2 - 0.12)]} color="#29363c" metalness={0.4} />))}
  </group>;
}

function Monitor({ pos, on, text, color }) {
  return <group position={pos}>
    <Block pos={[0, -0.19, -0.017]} size={[0.11, 0.24, 0.09]} color="#252b2e" metalness={0.4} />
    <Block pos={[0, -0.313, 0]} size={[0.34, 0.038, 0.28]} color="#252b2e" />
    <Block pos={[0, -0.307, 0.34]} size={[0.52, 0.04, 0.17]} color="#2b3034" />
    <Screen text={text} color={color} on={on} pos={[0, 0.04, 0]} />
    <Block pos={[0.29, -0.2, 0.02]} size={[0.026, 0.019, 0.012]} color={on ? '#69bca3' : '#a14637'} emission />
  </group>;
}

function Human({ position, color, skin, yaw, reducedMotion, index }) {
  const body = useRef(null), limbs = useRef([]);
  useFrame(({ clock }) => {
    if (reducedMotion || !body.current) return;
    const time = clock.elapsedTime + index * 1.7;
    body.current.position.x = Math.sin(time * 0.43) * 1.2;
    body.current.rotation.y = Math.cos(time * 0.43) > 0 ? 1.57 : -1.57;
    limbs.current.forEach((limb, i) => {
      if (limb) limb.rotation.x = Math.sin(time * 5.5) * (i % 2 ? -0.45 : 0.45);
    });
  });
  const softSkin = <meshPhysicalMaterial color={skin} roughness={0.83} sheen={0.26} sheenColor="#ffc2a1" />;
  return <group position={position} rotation-y={yaw}>
    <group ref={body}>
      <mesh position={[0, 1.14, 0]} scale={[0.245, 0.32, 0.147]} castShadow>
        <sphereGeometry args={[1, 24, 16]} /><meshStandardMaterial color={color} roughness={0.92} />
      </mesh>
      <mesh position={[0, 1.61, 0.013]} scale={[0.121, 0.162, 0.13]} castShadow>
        <sphereGeometry args={[1, 28, 20]} />{softSkin}
      </mesh>
      <mesh position={[0, 1.678, -0.027]} scale={[0.129, 0.112, 0.128]}>
        <sphereGeometry args={[1, 22, 12]} /><meshStandardMaterial color="#302724" roughness={1} />
      </mesh>
      {[-1, 1].map(side => <React.Fragment key={side}>
        <mesh position={[side * 0.235, 1.015, 0]} rotation-z={side * 0.13} ref={node => { limbs.current[side === 1 ? 0 : 1] = node; }} castShadow>
          <capsuleGeometry args={[0.055, 0.31, 6, 11]} /><meshStandardMaterial color={color} />
        </mesh>
        <mesh position={[side * 0.268, 0.805, 0.015]}>{softSkin}<sphereGeometry args={[0.052, 12, 9]} /></mesh>
        <mesh position={[side * 0.096, 0.458, 0]} ref={node => { limbs.current[side === 1 ? 3 : 2] = node; }} castShadow>
          <capsuleGeometry args={[0.08, 0.63, 5, 11]} /><meshStandardMaterial color="#333c41" />
        </mesh>
        <Block pos={[side * 0.096, 0.055, 0.056]} size={[0.16, 0.11, 0.28]} color="#21262b" />
        <Block pos={[side * 0.043, 1.622, 0.129]} size={[0.023, 0.014, 0.01]} color="#2a2624" />
      </React.Fragment>)}
      <Block pos={[0.077, 1.213, 0.157]} size={[0.075, 0.089, 0.018]} color="#d6dfd0" />
    </group>
  </group>;
}

const Foliage = memo(function Foliage() {
  const crowns = useRef(null), trunks = useRef(null);
  const { stems, leaves } = useMemo(() => {
    const r = randomSource(72);
    const stems = [
      ...Array.from({ length: 10 }, (_, i) => [-44 - (i % 2) * 3, -28 + i * 7.4]),
      ...Array.from({ length: 10 }, (_, i) => [44 + (i % 2) * 3, -28 + i * 7.4]),
      ...Array.from({ length: 8 }, (_, i) => [-39 + i * 11.2, -27]),
      ...[-31, -24, -16, 16, 24, 31].map(x => [x, 34]),
    ].map(([x, z]) => ({ x, z, height: 3.4 + r() * 2.2 }));
    const leaves = stems.flatMap(({ x, z, height }) => Array.from({ length: 5 }, (_, i) => ({
      x: x + Math.cos(i * 1.258) * (0.8 + r()), y: height + r() * 1.25,
      z: z + Math.sin(i * 1.258) * (0.8 + r()), r: 1.03 + r() * 0.93,
      color: ['#677c4d', '#516944', '#687c54', '#80915c'][Math.floor(r() * 4)]
    })));
    return { stems, leaves };
  }, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), tint = new THREE.Color();
    stems.forEach((t, i) => {
      o.position.set(t.x, t.height / 2, t.z); o.scale.set(1, t.height, 1); o.updateMatrix();
      trunks.current.setMatrixAt(i, o.matrix);
    });
    leaves.forEach((t, i) => {
      o.position.set(t.x, t.y, t.z); o.scale.set(t.r, t.r * 1.15, t.r); o.updateMatrix();
      crowns.current.setMatrixAt(i, o.matrix);
      crowns.current.setColorAt(i, tint.set(t.color));
    });
  }, [stems, leaves]);
  return <>
    <instancedMesh ref={trunks} args={[null, null, stems.length]} castShadow receiveShadow>
      <cylinderGeometry args={[0.115, 0.21, 1, 10]} /><meshStandardMaterial color="#65503d" roughness={1} />
    </instancedMesh>
    <instancedMesh ref={crowns} args={[null, null, leaves.length]} castShadow receiveShadow>
      <icosahedronGeometry args={[1, 2]} /><meshStandardMaterial roughness={0.96} />
    </instancedMesh>
  </>;
});

function CampusGround() {
  return <>
    <Foliage />
    <LobbyFloor position={[0, 0.018, 22]} size={[37, 9.6]} variant="paving" color="#ad846e" />
    <LobbyFloor position={[0, 0.016, 35.4]} size={[101, 15]} variant="paving" color="#565d60" />
    <LobbyFloor position={[43, 0.017, 6]} size={[5, 44]} variant="paving" color="#b19b84" />
    {[-38, 38].map(x => <React.Fragment key={x}>
      <Block pos={[x, 0.14, 25.8]} size={[10, 0.28, 2]} color="#7c795d" />
      <Block pos={[x, 0.23, 25.8]} size={[9.65, 0.15, 1.66]} color="#667748" />
    </React.Fragment>)}
    {[-29, -19, 19, 29].map(x => <group key={x} position={[x, 0, 22.4]}>
      <Block pos={[0, 2.05, 0]} size={[0.13, 4.1, 0.13]} color="#394744" metalness={0.46} />
      <Block pos={[0, 4.05, 0.18]} size={[0.24, 0.11, 0.45]} color="#ddd4a6" emission />
    </group>)}
    {[-24, 24].map(x => <group key={x} position={[x, 0, 24.5]}>
      <Block pos={[0, 0.46, 0]} size={[2.88, 0.13, 0.54]} color="#91684c" />
      <Block pos={[0, 0.82, -0.28]} size={[2.88, 0.47, 0.11]} color="#997152" />
      <Block pos={[-1.13, 0.21, 0]} size={[0.13, 0.42, 0.46]} color="#243433" metalness={0.42} />
      <Block pos={[1.13, 0.21, 0]} size={[0.13, 0.42, 0.46]} color="#243433" metalness={0.42} />
    </group>)}
    {Array.from({ length: 15 }, (_, i) => <Block key={i} pos={[-44 + i * 6.2, 0.026, 35.5]} size={[2.8, 0.015, 0.13]} color="#dfd6bb" />)}
  </>;
}

function CCTVFixtures() {
  return cameraPlacements.map(camera => <group key={camera.name} position={camera.position} rotation-y={camera.yaw}>
    <Block pos={[0, 0.1, -0.14]} size={[0.1, 0.17, 0.39]} color="#777c79" metalness={0.52} />
    <group rotation-x={0.31}>
      <Block pos={[0, 0, 0]} size={[0.23, 0.19, 0.37]} color="#cbc9bd" metalness={0.25} />
      <mesh position={[0, 0, 0.2]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.072, 0.079, 0.053, 24]} /><meshStandardMaterial color="#1c2a32" metalness={0.72} roughness={0.21} />
      </mesh>
      <Block pos={[0.078, 0.065, 0.199]} size={[0.018, 0.018, 0.016]} color="#dd6f4e" emission />
    </group>
  </group>);
}

function Servers({ selected }) {
  return racks.map(([x, z], index) => <group key={x + '/' + z} position={[x, 3.6, z]} rotation-y={Math.PI / 2}>
    <Block pos={[0, 1.14, 0]} size={[0.92, 2.28, 1.03]} color="#28343e" metalness={0.48} />
    <Block pos={[0, 1.18, 0.53]} size={[0.82, 2.07, 0.045]} color="#111b23" metalness={0.25} />
    {Array.from({ length: 10 }, (_, row) => <group key={row} position={[0, 0.29 + row * 0.178, 0.573]}>
      <Block pos={[0, 0, 0]} size={[0.73, 0.131, 0.04]} color={row % 2 ? '#414e56' : '#31414b'} metalness={0.53} />
      <Block pos={[-0.17, 0.008, 0.027]} size={[0.23, 0.025, 0.02]} color="#212e31" />
      <Block pos={[0.25, 0.01, 0.03]} size={[0.043, 0.018, 0.024]} color={row % 3 ? '#83dca1' : '#dcad6a'} emission />
    </group>)}
    <Screen pos={[0, 2.21, 0.58]} size={[0.59, 0.125]} text={'RACK 0' + (index + 1) + (index === selected ? ' / ACTIVE' : '')} />
  </group>);
}

function Paper({ item }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 768; canvas.height = 420;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = item === 'note' ? '#eee0a9' : '#e1dfce';
    ctx.fillRect(0, 0, 768, 420);
    ctx.fillStyle = '#31445b';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(item === 'note' ? 'Mira’s note' : 'SUIIT / Visitor map', 42, 67);
    if (item === 'note') {
      ctx.font = '36px monospace';
      ctx.fillText(encodedNote, 42, 210);
    } else {
      ctx.strokeStyle = '#747f7b';
      ctx.lineWidth = 7;
      ctx.strokeRect(55, 107, 639, 245);
      ctx.strokeRect(155, 150, 170, 128);
      ctx.strokeRect(421, 146, 142, 124);
      ctx.font = '28px sans-serif';
      ctx.fillText('Entry', 104, 325);
      ctx.fillText('Lab 02', 449, 217);
      ctx.strokeStyle = '#2760ad';
      ctx.beginPath(); ctx.ellipse(493, 211, 72, 37, -0.18, 0, Math.PI * 2); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [item]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <mesh rotation-x={-Math.PI / 2}>
    <planeGeometry args={item === 'note' ? [0.32, 0.175] : [0.41, 0.225]} />
    <meshStandardMaterial map={texture} roughness={0.9} side={THREE.DoubleSide} />
  </mesh>;
}

function Item({ item }) {
  if (item === 'desk-mug') return <group>
    <mesh castShadow><cylinderGeometry args={[0.044, 0.037, 0.094, 20, 1, true]} /><meshStandardMaterial color="#8a473d" side={THREE.DoubleSide} roughness={0.36} /></mesh>
    <mesh position={[0, -0.024, 0]}><cylinderGeometry args={[0.038, 0.037, 0.01, 20]} /><meshStandardMaterial color="#633d2e" /></mesh>
    <mesh position={[0.043, 0.001, 0]}><torusGeometry args={[0.026, 0.006, 7, 16]} /><meshStandardMaterial color="#8a473d" /></mesh>
  </group>;
  if (item === 'desk-folder') return <group>
    <Block pos={[0, -0.01, 0]} size={[0.235, 0.025, 0.31]} color="#797756" />
    <Block pos={[0, 0.01, 0.014]} size={[0.211, 0.012, 0.279]} color="#dedbc7" />
    <Block pos={[-0.082, 0.018, -0.09]} size={[0.07, 0.008, 0.047]} color="#bca06a" />
  </group>;
  return <Paper item={item} />;
}

export function HeldItem({ item }) {
  const hand = useRef(null);
  const offset = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, clock }) => {
    if (!hand.current) return;
    offset.set(0.135, -0.205 + Math.sin(clock.elapsedTime * 1.8) * 0.003, -0.5).applyQuaternion(camera.quaternion);
    hand.current.position.copy(camera.position).add(offset);
    hand.current.quaternion.copy(camera.quaternion);
  });
  if (!item) return null;
  return <group ref={hand} renderOrder={8}><group rotation-x={item === 'desk-mug' ? 0 : 0.8}><Item item={item} /></group></group>;
}

export function InteractionMarker({ target }) {
  if (!target) return null;
  return <mesh position={[target.at[0], target.at[1] + target.floor * layout.storey, target.at[2]]} raycast={() => {}}>
    <sphereGeometry args={[0.042, 10, 8]} />
    <meshBasicMaterial color="#ebe3b7" transparent opacity={0.72} depthWrite={false} />
  </mesh>;
}

function WorkingStudents({ floor, reducedMotion }) {
  const rooms = layout.floors[floor].rooms;
  const people = [
    { room: rooms.find(room => room.name === ['Lab 01', 'Lab 03', 'Upper Computer Lab'][floor]), color: '#55647e', skin: '#ac7354', action: 'type' },
    { room: rooms.find(room => room.kind === 'library'), color: '#826346', skin: '#bd8867', action: 'write' },
    { room: rooms.find(room => room.name.startsWith('Classroom')), color: '#516858', skin: '#93694f', action: 'write' }
  ];
  return <group position-y={floor * layout.storey}>
    {people.map(({ room, ...person }) => {
      const [left, north, right, south] = room.rect;
      const width = right - left;
      const library = room.kind === 'library';
      const count = (width - 0.95) / (room.kind === 'lab' ? 1.46 : 1.64);
      const x = library ? (left + right) / 2 + 0.51 : left + 0.47 + (width - 0.94) * 0.5 / Math.floor(count);
      const z = library ? north + (south - north) * 0.63 : north + 1.74;
      return <group key={room.name} position={[x, 0, z - 0.2]}>
        <DeskPerson info={{ ...person, x: 0, z: 0 }} reducedMotion={reducedMotion} />
      </group>;
    })}
  </group>;
}

function CameraArchive({ channel, reducedMotion }) {
  const surface = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 640; canvas.height = 360;
    return canvas;
  }, []);
  const texture = useMemo(() => {
    const image = new THREE.CanvasTexture(surface);
    image.colorSpace = THREE.SRGBColorSpace;
    return image;
  }, [surface]);
  useEffect(() => () => texture.dispose(), [texture]);
  const last = useRef(-1);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (t - last.current < 0.12) return;
    last.current = t;
    const ctx = surface.getContext('2d');
    ctx.fillStyle = '#172c30'; ctx.fillRect(0, 0, 640, 360);
    ctx.fillStyle = channel === 2 ? '#4b685f' : '#486263';
    ctx.beginPath();
    ctx.moveTo(0, 360); ctx.lineTo(132, 106); ctx.lineTo(482, 106); ctx.lineTo(640, 360); ctx.fill();
    ctx.strokeStyle = '#739087'; ctx.lineWidth = 4;
    for (let line = 0; line < 6; line++) {
      ctx.beginPath(); ctx.moveTo(0, 271 - line * 31); ctx.lineTo(640, 271 - line * 31); ctx.stroke();
    }
    for (const x of [96, 214, 436, 557]) {
      ctx.fillStyle = '#233d40'; ctx.fillRect(x, 99, 18, 143);
    }
    const visitor = reducedMotion ? 310 : 146 + ((t * 36) % 340);
    ctx.fillStyle = '#203538'; ctx.fillRect(visitor - 8, 203, 16, 43);
    ctx.beginPath(); ctx.arc(visitor, 195, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0b181a55';
    for (let y = 0; y < 360; y += 5) ctx.fillRect(0, y, 640, 1);
    ctx.fillStyle = '#d5efcd'; ctx.font = '23px monospace';
    ctx.fillText(['CAM 01 / ENTRY', 'CAM 02 / CORRIDOR', 'CAM 03 / COURTYARD'][channel], 17, 33);
    ctx.fillText('CAMPUS TRAINING FEED', 17, 335);
    texture.needsUpdate = true;
  });
  return <mesh position={[0, 1.17, 0.144]}>
    <planeGeometry args={[0.72, 0.43]} /><meshBasicMaterial map={texture} toneMapped={false} />
  </mesh>;
}

function Kiosk({ awake, completed }) {
  const [x, z] = kioskPosition;
  return <group position={[x, 0, z - 0.39]}>
    <Block pos={[0, 0.059, 0]} size={[0.59, 0.118, 0.46]} color="#3e5359" metalness={0.5} />
    <Block pos={[0, 0.70, 0]} size={[0.26, 1.32, 0.24]} color="#617779" metalness={0.3} />
    <Screen pos={[0, 1.42, 0.085]} size={[0.54, 0.32]} text={awake ?
      (completed ? 'LOCATION CONFIRMED\nKIOSK ONLINE' : 'VISITOR CHECK-IN\nOpen House helpdesk') : 'ATTENDANCE KIOSK\nTouch to wake'} />
    <Block pos={[0, 1.16, 0.18]} size={[0.14, 0.077, 0.10]} color="#263e40" />
  </group>;
}

export const Props = memo(function Props({ computerOn, laptopOn, seat, input, progress, carried, deskLamp, kioskAwake, rack, channel, floor, cinematic, reducedMotion }) {
  const note = hotspots.find(point => point.id === 'note').at;
  const board = hotspots.find(point => point.id === 'noticeboard').at;
  const mira = hotspots.find(point => point.id === 'mira').at;
  const staff = { color: '#30485b', skin: '#bb896b', action: 'write' };
  const volunteer = { x: mira[0], z: mira[2] - 0.72, color: '#8d594b', skin: '#ab775a', action: 'write' };
  const [lampX, , lampZ] = lampPosition;
  const [mapX, mapZ] = mapPosition;
  return <>
    <CampusGround />
    <WorkingStudents key={floor} floor={floor} reducedMotion={reducedMotion} />
    {floor === 0 && <>
      <LobbyFloor position={[-0.5, 0.02, 12.6]} size={[17, 8.2]} color="#b0ac97" />
      <LobbyFloor position={[workstation.x, 0.013, 2]} size={[8.7, 7.8]} color="#a8a18a" />
      <Desk pos={[workstation.x, 0, workstation.z]} width={3.4} depth={0.94} />
      <AdminStations computerOn={computerOn} laptopOn={laptopOn} seat={seat} input={input} reducedMotion={reducedMotion} />
      <Desk pos={[volunteer.x, 0, volunteer.z]} width={1.28} depth={0.7} />
      <Block pos={[volunteer.x, 0.83, volunteer.z + 0.15]} size={[0.31, 0.02, 0.19]} color="#dad7bb" />
      <DeskPerson info={volunteer} reducedMotion={reducedMotion} />
      <Chair x={volunteer.x} z={volunteer.z + 0.77} />
      <Block pos={[workstation.x - 3.75, 1.04, workstation.z - 0.33]} size={[0.6, 2.09, 1.37]} color="#7e907e" metalness={0.25} />
      <Block pos={[workstation.x - 3.436, 1.07, workstation.z - 0.05]} size={[0.034, 0.13, 0.065]} color="#343f40" metalness={0.57} />
      <Block pos={[workstation.x - 1.30, 0.881, workstation.z - 0.30]} size={[0.42, 0.12, 0.24]} color="#353f44" />
      <Block pos={[workstation.x - 1.30, 0.903, workstation.z - 0.175]} size={[0.21, 0.022, 0.012]} color="#141d20" />
      <Block pos={[lampX, 0.83, lampZ]} size={[0.20, 0.036, 0.18]} color="#39423a" />
      <Block pos={[lampX, 0.99, lampZ]} size={[0.035, 0.34, 0.034]} color="#39423a" />
      <Block pos={[lampX, 1.15, lampZ + 0.08]} size={[0.235, 0.075, 0.167]} color={deskLamp ? '#e6d4a6' : '#4f5b4c'} emission={deskLamp} />
      {deskLamp && <pointLight position={[lampX, 1.09, lampZ + 0.09]} color="#ffe1a7" intensity={1.5} distance={2.4} decay={2} />}
      {!progress.found.includes('note') && <group position={[note[0], 0.827, note[2] - 0.09]}><Item item="note" /></group>}
      {Object.entries(portableItems).filter(([id]) => carried !== id).map(([id, item]) =>
        <group key={id} position={item.at}><Item item={id} /></group>)}
      <Screen text={'SUDO OPEN HOUSE\nCANCELLED'} pos={board} size={[2.2, 0.95]} angle={Math.PI}
        color="#ff947a" background="#30212a" />
      <Desk pos={[mapX, 0, mapZ - 0.77]} width={2.7} depth={1.14} />
      <Block pos={[mapX, 0.414, mapZ - 0.30]} size={[2.55, 0.79, 0.12]} color="#74604a" />
      {!progress.mapTaken && <group position={[mapX, 0.826, mapZ - 0.33]}><Item item="reception" /></group>}
      <Screen text={'SECURITY DESK\nVisitor maps'} pos={[mapX - 0.82, 1.05, mapZ - 0.48]} size={[0.54, 0.29]} />
      <group position={[mapX + 0.52, 0, mapZ - 0.95]} rotation-y={Math.PI}>
        <Chair x={0} z={0.77} />
        <DeskPerson info={{ ...staff, x: 0, z: 0 }} reducedMotion={reducedMotion} />
        <Block pos={[0, 0.826, 0.16]} size={[0.30, 0.02, 0.20]} color="#ded9b0" />
      </group>
      <Kiosk awake={kioskAwake} completed={progress.completed} />
      {figures.map((person, i) => <Human key={i} {...person} index={i} reducedMotion={reducedMotion} />)}
      <pointLight position={[workstation.x, 2.8, 0.5]} color="#ffca8e" intensity={23} distance={10} decay={2} />
      <pointLight position={[-7.5, 2.7, 12.6]} color="#ffdb9b" intensity={14} distance={9} decay={2} />
    </>}
    <CCTVFixtures />
    {floor === 1 && <>
      <Servers selected={rack} />
      <pointLight position={[racks[0][0] + 1.25, 6.05, racks[0][1]]} color="#83bfdd" intensity={16} distance={7} decay={2} />
      <Desk pos={[cctvDesk.x, cctvDesk.y, cctvDesk.z]} width={3.9} depth={0.85} />
      {[-1.2, 0, 1.2].map((x, i) => <Monitor key={x} pos={[cctvDesk.x + x, cctvDesk.y + 1.13, cctvDesk.z + 0.12]} on
        text={['ARCHIVE\nSTANDBY', 'CAMPUS\nCAMERAS', 'OPERATIONS\nLOCAL'][i]} />)}
      <group position={[cctvDesk.x, cctvDesk.y, cctvDesk.z]}><CameraArchive channel={channel} reducedMotion={reducedMotion} /></group>
    </>}
    {cinematic && <>
      <RoomDust />
      <LightShaft position={[workstation.x, 1.66, 0.3]} />
      <ReflectionPatch />
      <CameraFinish reducedMotion={reducedMotion} />
    </>}
  </>;
});
