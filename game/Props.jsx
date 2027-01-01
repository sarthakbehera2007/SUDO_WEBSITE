import React, { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { cameraPlacements, cctvDesk, figures, hotspots, mapPosition, racks, workstation } from './propLayout.js';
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
  const body = useRef(null);
  useFrame(({ clock }) => {
    if (!reducedMotion) body.current.rotation.y = Math.sin(clock.elapsedTime * 0.55 + index * 1.7) * 0.08;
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
        <mesh position={[side * 0.235, 1.015, 0]} rotation-z={side * 0.13} castShadow>
          <capsuleGeometry args={[0.055, 0.31, 6, 11]} /><meshStandardMaterial color={color} />
        </mesh>
        <mesh position={[side * 0.268, 0.805, 0.015]}>{softSkin}<sphereGeometry args={[0.052, 12, 9]} /></mesh>
        <mesh position={[side * 0.096, 0.458, 0]} castShadow>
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

function Servers() {
  return racks.map(([x, z], index) => <group key={x + '/' + z} position={[x, 3.6, z]} rotation-y={Math.PI / 2}>
    <Block pos={[0, 1.14, 0]} size={[0.92, 2.28, 1.03]} color="#28343e" metalness={0.48} />
    <Block pos={[0, 1.18, 0.53]} size={[0.82, 2.07, 0.045]} color="#111b23" metalness={0.25} />
    {Array.from({ length: 10 }, (_, row) => <group key={row} position={[0, 0.29 + row * 0.178, 0.573]}>
      <Block pos={[0, 0, 0]} size={[0.73, 0.131, 0.04]} color={row % 2 ? '#414e56' : '#31414b'} metalness={0.53} />
      <Block pos={[-0.17, 0.008, 0.027]} size={[0.23, 0.025, 0.02]} color="#212e31" />
      <Block pos={[0.25, 0.01, 0.03]} size={[0.043, 0.018, 0.024]} color={row % 3 ? '#83dca1' : '#dcad6a'} emission />
    </group>)}
    <Screen pos={[0, 2.21, 0.58]} size={[0.59, 0.125]} text={'RACK 0' + (index + 1)} />
  </group>);
}

export const Props = memo(function Props({ computerOn, mapTaken, cinematic, reducedMotion }) {
  const note = hotspots.find(point => point.id === 'note').at;
  const board = hotspots.find(point => point.id === 'noticeboard').at;
  return <>
    <CampusGround />
    <LobbyFloor position={[-0.5, 0.02, 12.6]} size={[17, 8.2]} color="#b0ac97" />
    <LobbyFloor position={[workstation.x, 0.013, 2]} size={[8.7, 7.8]} color="#a8a18a" />
    <Desk pos={[workstation.x, 0, workstation.z]} width={3.4} depth={0.94} />
    <Monitor pos={[workstation.x - 0.5, 1.13, workstation.z + 0.10]} on={computerOn}
      text={'YOUR ACCOUNT:\n0'} color="#f3a08e" />
    <Block pos={[workstation.x - 1.27, 0.99, workstation.z]} size={[0.24, 0.35, 0.41]} color="#29343d" metalness={0.48} />
    <Block pos={[note[0], 0.833, note[2] - 0.09]} size={[0.32, 0.015, 0.22]} color="#e5c77c" />
    <Screen text={'SUDO OPEN HOUSE\nCANCELLED'} pos={[board[0], board[1], board[2]]} size={[2.2, 0.95]} angle={Math.PI}
      color="#ff947a" background="#30212a" />
    {!mapTaken && <Block pos={[mapPosition[0], 1.06, mapPosition[1] - 0.31]} size={[0.42, 0.017, 0.3]} color="#eee2ae" />}
    <Screen text={'SECURITY DESK\nVisitor maps'} pos={[mapPosition[0] - 0.82, 1.26, mapPosition[1] - 0.39]} size={[0.54, 0.29]} />
    {figures.map((person, i) => <Human key={i} {...person} index={i} reducedMotion={reducedMotion} />)}
    <pointLight position={[workstation.x, 2.8, 0.5]} color="#ffca8e" intensity={23} distance={10} decay={2} />
    <pointLight position={[-7.5, 2.7, 12.6]} color="#ffdb9b" intensity={14} distance={9} decay={2} />
    <pointLight position={[racks[0][0] + 1.25, 6.05, racks[0][1]]} color="#83bfdd" intensity={16} distance={7} decay={2} />
    <CCTVFixtures />
    <Servers />
    <Desk pos={[cctvDesk.x, cctvDesk.y, cctvDesk.z]} width={3.9} depth={0.85} />
    {[-1.2, 0, 1.2].map((x, i) => <Monitor key={x} pos={[cctvDesk.x + x, cctvDesk.y + 1.13, cctvDesk.z + 0.12]} on
      text={['CAM 01\nENTRY', 'CAM 02\nCORRIDOR', 'CAM 03\nCOURTYARD'][i]} />)}
    {cinematic && <>
      <RoomDust />
      <LightShaft position={[workstation.x, 1.66, 0.3]} />
      <ReflectionPatch />
      <CameraFinish reducedMotion={reducedMotion} />
    </>}
  </>;
});
