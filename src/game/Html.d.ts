import type { ReactNode } from 'react'

export declare const Html: (props: {
  children?: ReactNode
  center?: boolean
  position?: [number, number, number] | number[]
  zIndexRange?: [number, number]
  style?: Record<string, unknown>
  className?: string
  transform?: boolean
  distanceFactor?: number
  prepend?: boolean
  pointerEvents?: 'auto' | 'none'
  [key: string]: unknown
}) => ReactNode
