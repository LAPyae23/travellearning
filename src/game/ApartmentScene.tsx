import { useRef } from 'react'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import type { Shift } from './shift'
import { FirstPerson } from './FirstPerson'

export const furniture = [
  ['Bed', -2.15, -1.85, 1.5, 2.2],
  ['Mirror', -2.84, 0.6, 0.12, 0.8],
  ['Clock', -1, -3.35, 0.6, 0.14],
  ['Fridge', 2.48, 2.5, 0.85, 0.85],
  ['Study Desk', 2, -2.84, 1.68, 0.8],
  ['TV', 2.6, -0.35, 0.6, 1.6],
  ['Front Door', 0, 3.4, 1, 0.12],
] as const
const wood = '#a36340',
  ivory = '#fff2d9',
  ink = '#23374a'
function box(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  lit = false,
) {
  return (
    <mesh position={[x, y, z]}>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial
        color={color}
        emissive={lit ? color : '#000'}
        emissiveIntensity={0.7}
      />
    </mesh>
  )
}
function Room({ marks }: { marks: string[] }) {
  return (
    <>
      {box(0, -0.06, 0, 6, 0.12, 7, '#daa66c')}
      {Array.from({ length: 13 }, (_, i) => (
        <group key={i}>
          {box(0, 0.002, i * 0.5 - 3, 6, 0.003, 0.008, wood)}
        </group>
      ))}
      {[-1, 1].map((i) => (
        <group key={i}>
          {box(i * 3.05, 1.5, 0, 0.1, 3, 7, ivory)}
          {box(0, 1.5, i * 3.55, 6, 3, 0.1, ivory)}
          {box(i * 2.98, 0.07, 0, 0.04, 0.14, 7, wood)}
        </group>
      ))}
      {box(0, 3, 0, 6, 0.1, 7, ivory)}
      {box(0.08, 0.01, -0.32, 2.35, 0.02, 2.9, '#528781')}
      {box(0.2, 1.68, -3.42, 1.45, 1.55, 0.08, wood)}
      {[-1, 1].map((i) => (
        <group key={i}>
          {box(0.2 + i * 0.34, 1.68, -3.36, 0.63, 1.41, 0.05, '#91bcca')}
        </group>
      ))}
      {box(2.58, 0.46, 1.35, 0.81, 0.92, 1.42, wood)}
      {box(2.58, 0.94, 1.35, 0.85, 0.07, 1.44, ivory)}
      {box(2.58, 0.98, 1.4, 0.55, 0.02, 0.63, ink)}
      {furniture.map(([name, x, z], i) => (
        <group
          key={name}
          position={[x, 0, z]}
          rotation-y={
            i === 1
              ? Math.PI / 2
              : i === 5
                ? -Math.PI / 2
                : i === 6
                  ? Math.PI
                  : 0
          }
        >
          {
            [
              <>
                {box(0, 0.2, 0, 1.5, 0.4, 2.2, wood)}
                {box(0, 0.48, 0, 1.48, 0.19, 2.18, ivory)}
                {box(0, 0.61, 0.33, 1.5, 0.14, 1.55, '#609a9c')}
                {box(0, 0.63, -0.76, 0.94, 0.16, 0.43, ivory)}
              </>,
              <>
                {box(0, 1.42, 0, 0.8, 1.51, 0.09, wood)}
                {box(0, 1.42, 0.05, 0.69, 1.4, 0.02, '#adc9da')}
              </>,
              <>
                <mesh position={[0, 1.86, 0]} rotation-x={Math.PI / 2}>
                  <cylinderGeometry args={[0.29, 0.29, 0.08, 32]} />
                  <meshStandardMaterial color={ivory} />
                </mesh>
                {box(0, 1.95, 0.05, 0.023, 0.2, 0.02, ink)}
                {box(0.07, 1.86, 0.05, 0.16, 0.025, 0.02, ink)}
              </>,
              <>
                {box(0, 0.87, 0, 0.85, 1.74, 0.85, '#c8d6d5')}
                {box(0, 1.17, 0, 0.86, 0.032, 0.86, ink)}
                {box(-0.34, 0.9, 0.45, 0.05, 0.39, 0.06, ink)}
              </>,
              <>
                {box(0, 0.77, 0, 1.68, 0.1, 0.8, wood)}
                {[-0.72, 0.72].map((j) => (
                  <group key={j}>
                    {box(j, 0.37, 0, 0.1, 0.74, 0.74, wood)}
                  </group>
                ))}
                {box(0, 0.86, 0.1, 0.57, 0.07, 0.4, ivory)}
                {box(0.56, 1, 0, 0.04, 0.43, 0.04, ink)}
                {box(0.56, 1.27, 0, 0.33, 0.23, 0.33, '#ffcd78', true)}
              </>,
              <>
                {box(0, 0.28, 0, 1.6, 0.56, 0.6, wood)}
                {box(0, 1.05, 0, 1.48, 0.92, 0.11, ink)}
                {box(0, 1.05, 0.06, 1.38, 0.82, 0.02, '#215387', true)}
                {box(-0.4, 1.3, 0.08, 0.4, 0.11, 0.01, '#ff6150', true)}
                {box(0, 0.77, 0.08, 1.26, 0.06, 0.01, ivory, true)}
              </>,
              <>
                {box(0, 1.13, 0, 1, 2.26, 0.12, wood)}
                {box(0.36, 1, 0.11, 0.12, 0.07, 0.12, ink)}
              </>,
            ][i]
          }
          {marks.includes(name) && (
            <mesh position={[0, 2.34, 0]}>
              <octahedronGeometry args={[0.115]} />
              <meshBasicMaterial color="#ffb000" />
            </mesh>
          )}
        </group>
      ))}
    </>
  )
}
function Street({ home }: { home: boolean }) {
  return (
    <>
      {box(0, -0.06, 0, 9, 0.12, 32, '#555b66')}
      {[-1, 1].map((i) => (
        <group key={i}>
          {box(i * 2.7, 0, 0, 0.95, 0.1, 31, '#b1b1af')}
          {box(i * 2, 0.01, 0, 0.06, 0.01, 30, ivory)}
          {Array.from({ length: 7 }, (_, j) => (
            <group key={j} position={[i * 4.6, 0, j * 4.3 - 13]}>
              {box(
                0,
                2,
                0,
                3,
                4 + (j % 3),
                4,
                ['#b87b58', '#889696', ivory][j % 3],
              )}
              {box(
                -i * 1.52,
                1.52,
                0,
                0.08,
                1.65,
                2.7,
                home ? '#ffb960' : ink,
                home,
              )}
              {box(-i * 1.6, 2.55, 0, 0.7, 0.18, 3.5, j % 2 ? '#ac3531' : ink)}
              {box(-i * 1.54, 3.4, 0, 0.08, 0.92, 2.3, ink)}
              {box(-i * 1.9, 1.75, 1.3, 0.12, 3.5, 0.12, ink)}
              {box(-i * 1.9, 3.48, 1.3, 0.38, 0.44, 0.38, '#ffcc85', true)}
            </group>
          ))}
        </group>
      ))}
      {[-1, 1].map((i) => (
        <group
          key={i}
          position={[0, 0, i * 14]}
          rotation-y={i === 1 ? Math.PI : 0}
        >
          {box(0, 1.65, -0.6, 7, 3.3, 1, i === 1 ? wood : ivory)}
          {box(0, 1.12, 0, 1.8, 2.24, 0.14, ink)}
          {box(0, 1.35, 0.08, 1.6, 1.55, 0.04, '#6897a4')}
          {box(0, 1.12, 0.12, 0.05, 2.24, 0.04, ivory)}
          {box(0, 2.78, 0, 7, 0.76, 0.3, i === 1 ? ink : '#008064')}
          {i === -1 && (
            <>
              {box(0, 2.34, 0, 7, 0.13, 0.3, '#ff762e')}
              {[-2, 2].map((x) => (
                <group key={x}>
                  {box(x, 1.2, 0, 1.8, 1.8, 0.1, '#ffdfa2', true)}
                </group>
              ))}
            </>
          )}
          <Html
            zIndexRange={[5, 0]}
            transform
            distanceFactor={4}
            position={[0, 2.78, 0.17]}
            style={{
              color: 'white',
              whiteSpace: 'nowrap',
              fontWeight: 900,
              pointerEvents: 'none',
            }}
          >
            {i === 1 ? '1K   /   203' : 'KOMOREBI   24'}
          </Html>
        </group>
      ))}
    </>
  )
}
const noop = () => {}
export function ApartmentScene({
  s,
  street,
  late,
  marks,
  paused,
  useProp,
  focus,
}: {
  s: Shift
  street: boolean
  late: boolean
  marks: string[]
  paused: boolean
  useProp: (name: string) => void
  focus: (name: string) => void
}) {
  const near = useRef('')
  useFrame(() => {
    const { x, z } = s.player
    let name = '',
      best = 1.95
    for (const [label, a, b] of street
      ? [[late ? 'Apartment' : 'Konbini', 0, late ? 14 : -14] as const]
      : furniture) {
      const distance = Math.hypot(x - a, z - b)
      if (distance < best) {
        name = label
        best = distance
      }
    }
    if (near.current !== name) {
      near.current = name
      focus(name)
    }
  })
  function blocked(x: number, z: number) {
    if (street) return Math.abs(x) > 2.23 || Math.abs(z) > 13.6
    return (
      Math.abs(x) > 2.78 ||
      Math.abs(z) > 3.22 ||
      (x > 1.94 && z > 0.38) ||
      furniture.some(
        ([, a, b, w, d]) =>
          Math.abs(x - a) < w / 2 + 0.19 && Math.abs(z - b) < d / 2 + 0.19,
      )
    )
  }
  return (
    <>
      <color attach="background" args={[late ? '#fe9969' : '#a4dafa']} />
      <hemisphereLight intensity={late ? 0.55 : 1.7} groundColor="#976445" />
      {street || !late ? (
        <directionalLight
          position={[4, late ? 2 : 8, 6]}
          color={late ? '#ff8840' : '#fff3dc'}
          intensity={late ? 3 : 2}
        />
      ) : (
        <pointLight
          position={[1.65, 1.94, -1.9]}
          color="#ffb35d"
          intensity={16}
        />
      )}
      {street ? <Street home={late} /> : <Room marks={marks} />}
      <FirstPerson
        s={s}
        walls={[]}
        setLocked={noop}
        route={{
          blocked,
          paused,
          z: street ? (late ? -12.9 : 12.9) : 1.6,
          yaw: street && late ? Math.PI : 0,
          interact: () => near.current && useProp(near.current),
        }}
      />
    </>
  )
}
