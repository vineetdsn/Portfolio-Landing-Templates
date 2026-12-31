'use client'
import React, { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  ContactShadows,
  Environment,
  Float,
  Lightformer,
  OrbitControls,
  RoundedBox,
  Sparkles,
} from '@react-three/drei'
import * as THREE from 'three'

const palette: Record<string, string> = {
  workspace: '#a78bfa',
  hardware: '#fb923c',
  development: '#38bdf8',
  creative: '#f472b6',
  experiments: '#a3e635',
}

type ViewMode = 'studio' | 'orbit' | 'macro'
type Props = {
  selected: string
  view: ViewMode
}

const DESK_TOP_Y = -0.96
const MAT_HEIGHT = 0.016
const MAT_TOP_Y = DESK_TOP_Y + MAT_HEIGHT

// =========================================================================
// PROCEDURAL PBR TEXTURE GENERATORS (Memoized + Disposed Cleanly)
// =========================================================================

function createSeededRandom(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function useWalnutWoodTextures() {
  const bundle = useMemo(() => {
    if (typeof document === 'undefined') return null
    const w = 1024
    const h = 512
    const rnd = createSeededRandom(42)

    const colorCanvas = document.createElement('canvas')
    colorCanvas.width = w
    colorCanvas.height = h
    const c = colorCanvas.getContext('2d')!

    const bumpCanvas = document.createElement('canvas')
    bumpCanvas.width = w
    bumpCanvas.height = h
    const b = bumpCanvas.getContext('2d')!

    // Rich dark walnut base
    const baseGrad = c.createLinearGradient(0, 0, 0, h)
    baseGrad.addColorStop(0, '#30221a')
    baseGrad.addColorStop(0.5, '#3b2920')
    baseGrad.addColorStop(1, '#2a1d16')
    c.fillStyle = baseGrad
    c.fillRect(0, 0, w, h)

    b.fillStyle = '#808080'
    b.fillRect(0, 0, w, h)

    // Subtle plank tonal variation
    for (let p = 0; p < 5; p++) {
      const py = (p / 5) * h
      const ph = h / 5
      c.fillStyle = p % 2 === 0 ? 'rgba(20,12,8,0.16)' : 'rgba(110,74,50,0.08)'
      c.fillRect(0, py, w, ph)
      c.fillStyle = 'rgba(12,8,5,0.45)'
      c.fillRect(0, py, w, 1.5)
      b.fillStyle = '#383838'
      b.fillRect(0, py, w, 1.5)
    }

    // Fine wood grain fibers
    for (let i = 0; i < 420; i++) {
      const y = rnd() * h
      const alpha = 0.05 + rnd() * 0.14
      const warm = rnd() > 0.45
      c.strokeStyle = warm ? `rgba(118, 79, 52, ${alpha})` : `rgba(22, 14, 10, ${alpha})`
      c.lineWidth = 0.6 + rnd() * 1.8
      c.beginPath()
      c.moveTo(0, y)
      const amp = 2 + rnd() * 6
      const freq = 0.004 + rnd() * 0.01
      const phase = rnd() * Math.PI * 2
      for (let x = 0; x <= w; x += 24) {
        c.lineTo(x, y + Math.sin(x * freq + phase) * amp)
      }
      c.stroke()

      const gv = warm ? 155 : 95
      b.strokeStyle = `rgba(${gv},${gv},${gv},${alpha * 1.4})`
      b.lineWidth = c.lineWidth * 0.8
      b.stroke()
    }

    const map = new THREE.CanvasTexture(colorCanvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.anisotropy = 4

    const bumpMap = new THREE.CanvasTexture(bumpCanvas)
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping

    return { map, bumpMap }
  }, [])

  useEffect(() => {
    return () => {
      bundle?.map.dispose()
      bundle?.bumpMap.dispose()
    }
  }, [bundle])

  return bundle
}

function useFeltMatTextures() {
  const bundle = useMemo(() => {
    if (typeof document === 'undefined') return null
    const size = 512
    const rnd = createSeededRandom(101)

    const colorCanvas = document.createElement('canvas')
    colorCanvas.width = size
    colorCanvas.height = size
    const c = colorCanvas.getContext('2d')!

    const bumpCanvas = document.createElement('canvas')
    bumpCanvas.width = size
    bumpCanvas.height = size
    const b = bumpCanvas.getContext('2d')!

    c.fillStyle = '#1b1f29'
    c.fillRect(0, 0, size, size)
    b.fillStyle = '#808080'
    b.fillRect(0, 0, size, size)

    // Fine merino felt flecks
    for (let i = 0; i < 6500; i++) {
      const x = rnd() * size
      const y = rnd() * size
      const len = 1 + rnd() * 2.6
      const bright = rnd() > 0.5
      c.strokeStyle = bright ? 'rgba(92,102,126,0.14)' : 'rgba(8,10,14,0.2)'
      c.lineWidth = 0.8
      c.beginPath()
      c.moveTo(x, y)
      const ang = rnd() * Math.PI
      c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len)
      c.stroke()

      const bv = bright ? 165 : 92
      b.strokeStyle = `rgba(${bv},${bv},${bv},0.35)`
      b.stroke()
    }

    const map = new THREE.CanvasTexture(colorCanvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.repeat.set(3, 1.5)

    const bumpMap = new THREE.CanvasTexture(bumpCanvas)
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping
    bumpMap.repeat.set(3, 1.5)

    return { map, bumpMap }
  }, [])

  useEffect(() => {
    return () => {
      bundle?.map.dispose()
      bundle?.bumpMap.dispose()
    }
  }, [bundle])

  return bundle
}

function useBrushedMetalTexture() {
  const tex = useMemo(() => {
    if (typeof document === 'undefined') return null
    const size = 256
    const rnd = createSeededRandom(7)
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#909090'
    ctx.fillRect(0, 0, size, size)
    for (let y = 0; y < size; y++) {
      const shade = 115 + Math.floor(rnd() * 52)
      ctx.fillStyle = `rgba(${shade},${shade},${shade},0.42)`
      ctx.fillRect(0, y, size, 1)
    }
    const t = new THREE.CanvasTexture(canvas)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
  }, [])

  useEffect(() => {
    return () => {
      tex?.dispose()
    }
  }, [tex])

  return tex
}

function useCodeTexture() {
  const tex = useMemo(() => {
    if (typeof document === 'undefined') return null
    const w = 1536
    const h = 960
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!

    // Editor background
    const bg = ctx.createLinearGradient(0, 0, w, h)
    bg.addColorStop(0, '#0d121b')
    bg.addColorStop(1, '#090d14')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)

    // Subtle ambient top tint
    const glow = ctx.createRadialGradient(w * 0.65, h * 0.15, 20, w * 0.65, h * 0.15, 560)
    glow.addColorStop(0, 'rgba(139, 92, 246, 0.13)')
    glow.addColorStop(1, 'rgba(139, 92, 246, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, w, h)

    // Activity Bar & Sidebar
    ctx.fillStyle = '#0b1018'
    ctx.fillRect(0, 64, 290, h - 104)
    ctx.fillStyle = '#1b2434'
    ctx.fillRect(290, 64, 2, h - 104)

    // Titlebar
    ctx.fillStyle = '#121824'
    ctx.fillRect(0, 0, w, 64)
    ctx.fillStyle = '#1f293b'
    ctx.fillRect(0, 62, w, 2)

    // Traffic lights
    ;['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => {
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.arc(34 + i * 28, 32, 8.5, 0, Math.PI * 2)
      ctx.fill()
    })

    // Tabs
    ctx.fillStyle = '#1c2435'
    ctx.beginPath()
    ctx.roundRect(140, 12, 260, 44, [10, 10, 0, 0])
    ctx.fill()
    ctx.fillStyle = '#a78bfa'
    ctx.fillRect(140, 12, 260, 3)

    ctx.font = '600 20px "DM Mono", monospace'
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('StudioEngine.tsx', 170, 40)
    ctx.fillStyle = '#64748b'
    ctx.fillText('shaders.glsl', 435, 40)
    ctx.fillText('lighting.ts', 625, 40)

    // Sidebar Explorer Tree
    ctx.font = '600 15px "DM Mono", monospace'
    ctx.fillStyle = '#64748b'
    ctx.fillText('EXPLORER · BLUE-HOUR', 28, 108)
    const tree = [
      { name: '▾ components', col: '#94a3b8', indent: 0 },
      { name: '  StudioEngine.tsx', col: '#f1f5f9', indent: 1, active: true },
      { name: '  EnvironmentRig.tsx', col: '#94a3b8', indent: 1 },
      { name: '  DeskSurface.tsx', col: '#94a3b8', indent: 1 },
      { name: '  shaders.glsl', col: '#c084fc', indent: 1 },
      { name: '▸ textures', col: '#94a3b8', indent: 0 },
      { name: '▸ hooks', col: '#94a3b8', indent: 0 },
      { name: '  package.json', col: '#fbbf24', indent: 0 },
    ]
    ctx.font = '18px "DM Mono", monospace'
    tree.forEach((item, idx) => {
      const ty = 152 + idx * 42
      if (item.active) {
        ctx.fillStyle = 'rgba(139, 92, 246, 0.16)'
        ctx.fillRect(10, ty - 26, 270, 36)
        ctx.fillStyle = '#a78bfa'
        ctx.fillRect(10, ty - 26, 3, 36)
      }
      ctx.fillStyle = item.col
      ctx.fillText(item.name, 26 + item.indent * 10, ty)
    })

    // Highlighted active code line
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)'
    ctx.fillRect(292, 466, w - 292, 48)

    // Code Lines
    ctx.font = '23px "DM Mono", monospace'
    const lines: Array<{ num: string; parts: Array<[string, string]> }> = [
      { num: '01', parts: [['// Physically-Based Spatial Showroom Pipeline', '#64748b']] },
      { num: '02', parts: [['import', '#c084fc'], [' { Environment, Lightformer } ', '#e2e8f0'], ['from', '#c084fc'], [' "@react-three/drei"', '#86efac']] },
      { num: '03', parts: [['import', '#c084fc'], [' { ACESFilmicToneMapping } ', '#e2e8f0'], ['from', '#c084fc'], [' "three"', '#86efac']] },
      { num: '04', parts: [] },
      { num: '05', parts: [['export const', '#38bdf8'], [' STUDIO_CONFIG = {', '#e2e8f0']] },
      { num: '06', parts: [['  toneMapping: ', '#e2e8f0'], ['ACESFilmicToneMapping', '#fbbf24'], [',', '#94a3b8']] },
      { num: '07', parts: [['  exposure: ', '#e2e8f0'], ['1.08', '#fb923c'], [',', '#94a3b8']] },
      { num: '08', parts: [['  iblResolution: ', '#e2e8f0'], ['256', '#fb923c'], [',', '#94a3b8']] },
      { num: '09', parts: [['  shadows: ', '#e2e8f0'], ['"percentage-soft"', '#86efac'], [',', '#94a3b8']] },
      { num: '10', parts: [['  surface: ', '#e2e8f0'], ['"walnut-and-merino-felt"', '#86efac'], [',', '#94a3b8']] },
      { num: '11', parts: [['  targetFPS: ', '#e2e8f0'], ['60', '#38bdf8']] },
      { num: '12', parts: [['} ', '#e2e8f0'], ['as const', '#c084fc']] },
      { num: '13', parts: [] },
      { num: '14', parts: [['// Status: ● PBR Environment Active · Shadows Online', '#34d399']] },
    ]

    lines.forEach((line, i) => {
      const y = 148 + i * 51
      ctx.fillStyle = '#475569'
      ctx.fillText(line.num, 326, y)
      let x = 386
      for (const [text, col] of line.parts) {
        ctx.fillStyle = col
        ctx.fillText(text, x, y)
        x += ctx.measureText(text).width
      }
    })

    // Subtle minimap on the right
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 5 === 0 ? 'rgba(167,139,250,0.45)' : i % 3 === 0 ? 'rgba(56,189,248,0.35)' : 'rgba(148,163,184,0.22)'
      const barW = 28 + ((i * 37) % 68)
      ctx.fillRect(w - 118, 108 + i * 18, barW, 6)
    }

    // Status bar
    ctx.fillStyle = '#151c2c'
    ctx.fillRect(0, h - 42, w, 42)
    ctx.fillStyle = '#a78bfa'
    ctx.fillRect(0, h - 42, 160, 42)
    ctx.font = '600 16px "DM Mono", monospace'
    ctx.fillStyle = '#0b1018'
    ctx.fillText('⎇ main*', 28, h - 15)
    ctx.fillStyle = '#94a3b8'
    ctx.fillText('UTF-8   TypeScript React   Ln 8, Col 22   ● PBR Ready', 190, h - 15)

    const t = new THREE.CanvasTexture(canvas)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }, [])

  useEffect(() => {
    return () => {
      tex?.dispose()
    }
  }, [tex])

  return tex
}

function useMacBookTexture() {
  const tex = useMemo(() => {
    if (typeof document === 'undefined') return null
    const w = 1024
    const h = 660
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!

    const bg = ctx.createLinearGradient(0, 0, w, h)
    bg.addColorStop(0, '#0f1628')
    bg.addColorStop(1, '#111827')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)

    // macOS top bar
    ctx.fillStyle = 'rgba(255,255,255,0.06)'
    ctx.fillRect(0, 0, w, 34)
    ctx.fillStyle = '#cbd5e1'
    ctx.font = '600 16px "DM Sans", sans-serif'
    ctx.fillText('Render Profiler', 24, 23)
    ctx.fillText('Blue Hour · Scene 01', w - 190, 23)

    // Soft wave shader preview card
    ctx.fillStyle = '#171f36'
    ctx.beginPath()
    ctx.roundRect(36, 70, 560, 320, 18)
    ctx.fill()
    const grad = ctx.createLinearGradient(36, 70, 596, 390)
    grad.addColorStop(0, 'rgba(139,92,246,0.55)')
    grad.addColorStop(0.5, 'rgba(56,189,248,0.4)')
    grad.addColorStop(1, 'rgba(244,114,182,0.35)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.roundRect(54, 88, 524, 200, 14)
    ctx.fill()

    // Sine graph overlay
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3.5
    ctx.beginPath()
    for (let x = 0; x <= 524; x += 6) {
      const y = 188 + Math.sin(x * 0.032) * 38 + Math.cos(x * 0.015) * 18
      if (x === 0) ctx.moveTo(54 + x, y)
      else ctx.lineTo(54 + x, y)
    }
    ctx.stroke()
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '600 22px "DM Mono", monospace'
    ctx.fillText('GPU Frame Time: 1.8 ms', 56, 336)
    ctx.fillStyle = '#34d399'
    ctx.font = '500 18px "DM Mono", monospace'
    ctx.fillText('● ACESFilmic · IBL Active', 56, 366)

    // Telemetry bars card
    ctx.fillStyle = '#171f36'
    ctx.beginPath()
    ctx.roundRect(628, 70, 360, 320, 18)
    ctx.fill()
    ctx.fillStyle = '#94a3b8'
    ctx.font = '600 16px "DM Mono", monospace'
    ctx.fillText('SHADER PASSES', 656, 114)
    const bars = [
      { label: 'IBL Specular', pct: 0.88, col: '#a78bfa' },
      { label: 'PCF Shadows', pct: 0.64, col: '#38bdf8' },
      { label: 'Transmission', pct: 0.72, col: '#f472b6' },
      { label: 'Draw Calls', pct: 0.42, col: '#34d399' },
    ]
    bars.forEach((b, i) => {
      const y = 158 + i * 56
      ctx.fillStyle = '#e2e8f0'
      ctx.font = '500 16px "DM Mono", monospace'
      ctx.fillText(b.label, 656, y)
      ctx.fillStyle = '#0f172a'
      ctx.beginPath()
      ctx.roundRect(656, y + 10, 300, 12, 6)
      ctx.fill()
      ctx.fillStyle = b.col
      ctx.beginPath()
      ctx.roundRect(656, y + 10, 300 * b.pct, 12, 6)
      ctx.fill()
    })

    // Terminal strip
    ctx.fillStyle = '#0a0f1c'
    ctx.beginPath()
    ctx.roundRect(36, 422, 952, 196, 18)
    ctx.fill()
    ctx.font = '20px "DM Mono", monospace'
    ctx.fillStyle = '#34d399'
    ctx.fillText('$ pnpm build && verify --scene=workspace', 64, 474)
    ctx.fillStyle = '#94a3b8'
    ctx.fillText('✓ Compiled studio environment (256px Lightformers)', 64, 518)
    ctx.fillText('✓ Grounded props aligned to DESK_TOP_Y = -0.96', 64, 556)
    ctx.fillStyle = '#a78bfa'
    ctx.fillText('✓ Ready in 210ms · 0 warnings', 64, 594)

    const t = new THREE.CanvasTexture(canvas)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
  }, [])

  useEffect(() => {
    return () => {
      tex?.dispose()
    }
  }, [tex])

  return tex
}

function usePcbTexture() {
  const bundle = useMemo(() => {
    if (typeof document === 'undefined') return null
    const size = 512
    const rnd = createSeededRandom(313)

    const col = document.createElement('canvas')
    col.width = size
    col.height = size
    const c = col.getContext('2d')!

    const met = document.createElement('canvas')
    met.width = size
    met.height = size
    const m = met.getContext('2d')!

    c.fillStyle = '#0d1820'
    c.fillRect(0, 0, size, size)
    m.fillStyle = '#1f1f1f'
    m.fillRect(0, 0, size, size)

    // Copper traces radiating from center die
    c.strokeStyle = '#1f5c4e'
    m.strokeStyle = '#b0b0b0'
    for (let i = 0; i < 64; i++) {
      const ang = (i / 64) * Math.PI * 2
      const r1 = 92
      const r2 = 225
      c.lineWidth = i % 4 === 0 ? 3 : 1.5
      m.lineWidth = c.lineWidth
      c.beginPath()
      c.moveTo(256 + Math.cos(ang) * r1, 256 + Math.sin(ang) * r1)
      c.lineTo(256 + Math.cos(ang) * r2, 256 + Math.sin(ang) * r2)
      c.stroke()
      m.beginPath()
      m.moveTo(256 + Math.cos(ang) * r1, 256 + Math.sin(ang) * r1)
      m.lineTo(256 + Math.cos(ang) * r2, 256 + Math.sin(ang) * r2)
      m.stroke()
    }

    // Gold perimeter pads
    for (let i = 0; i < 20; i++) {
      const p = 24 + i * 24
      c.fillStyle = '#e5b84b'
      m.fillStyle = '#ffffff'
      c.fillRect(p, 12, 10, 14)
      c.fillRect(p, size - 26, 10, 14)
      c.fillRect(12, p, 14, 10)
      c.fillRect(size - 26, p, 14, 10)
      m.fillRect(p, 12, 10, 14)
      m.fillRect(p, size - 26, 10, 14)
      m.fillRect(12, p, 14, 10)
      m.fillRect(size - 26, p, 14, 10)
    }

    // Tiny SMD capacitors
    for (let i = 0; i < 56; i++) {
      const rx = 44 + rnd() * (size - 88)
      const ry = 44 + rnd() * (size - 88)
      if (Math.hypot(rx - 256, ry - 256) < 110) continue
      c.fillStyle = '#a17c56'
      c.fillRect(rx, ry, 8, 5)
      c.fillStyle = '#cbd5e1'
      c.fillRect(rx - 2, ry, 2.5, 5)
      c.fillRect(rx + 7.5, ry, 2.5, 5)
    }

    // Silkscreen label
    c.fillStyle = 'rgba(226,232,240,0.65)'
    c.font = '600 14px "DM Mono", monospace'
    c.fillText('V-CORE // 3NM ARCH', 174, 466)

    const map = new THREE.CanvasTexture(col)
    map.colorSpace = THREE.SRGBColorSpace
    const metalnessMap = new THREE.CanvasTexture(met)
    return { map, metalnessMap }
  }, [])

  useEffect(() => {
    return () => {
      bundle?.map.dispose()
      bundle?.metalnessMap.dispose()
    }
  }, [bundle])

  return bundle
}

function useDieEngravingTexture() {
  const tex = useMemo(() => {
    if (typeof document === 'undefined') return null
    const size = 512
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#cbd5e1'
    ctx.fillRect(0, 0, size, size)

    // Subtle circular brushed finish
    ctx.strokeStyle = 'rgba(15,23,42,0.08)'
    for (let r = 10; r < 340; r += 4) {
      ctx.beginPath()
      ctx.arc(256, 256, r, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Engraved bezel frame
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 4
    ctx.strokeRect(48, 48, size - 96, size - 96)

    // Crisp laser etching
    ctx.fillStyle = '#0f172a'
    ctx.textAlign = 'center'
    ctx.font = '700 44px "DM Sans", sans-serif'
    ctx.fillText('VINEET', 256, 224)
    ctx.fillStyle = '#ea580c'
    ctx.font = '600 22px "DM Mono", monospace'
    ctx.fillText('COMPUTE CORE · M4', 256, 268)
    ctx.fillStyle = '#475569'
    ctx.font = '500 18px "DM Mono", monospace'
    ctx.fillText('16-CORE · 40-GPU · 3NM', 256, 308)

    const t = new THREE.CanvasTexture(canvas)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])

  useEffect(() => {
    return () => {
      tex?.dispose()
    }
  }, [tex])

  return tex
}

function useEspressoTexture() {
  const tex = useMemo(() => {
    if (typeof document === 'undefined') return null
    const size = 256
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128)
    grad.addColorStop(0, '#5a3219')
    grad.addColorStop(0.65, '#3b1f10')
    grad.addColorStop(0.92, '#c88c4f')
    grad.addColorStop(1, '#8c5527')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    // Subtle latte art rosette swirl
    ctx.fillStyle = 'rgba(248, 232, 206, 0.78)'
    ctx.beginPath()
    ctx.ellipse(128, 118, 26, 18, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(128, 146, 16, 12, 0, 0, Math.PI * 2)
    ctx.fill()

    const t = new THREE.CanvasTexture(canvas)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])

  useEffect(() => {
    return () => {
      tex?.dispose()
    }
  }, [tex])

  return tex
}

function useBadgeTextures(items: Array<{ label: string; color: string; sub: string }>) {
  const textures = useMemo(() => {
    if (typeof document === 'undefined') return []
    return items.map(({ label, color, sub }) => {
      const w = 512
      const h = 192
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')!

      ctx.fillStyle = '#0c1220'
      ctx.beginPath()
      ctx.roundRect(0, 0, w, h, 26)
      ctx.fill()

      ctx.strokeStyle = color
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.roundRect(6, 6, w - 12, h - 12, 22)
      ctx.stroke()

      // Status dot
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(48, 96, 14, 0, Math.PI * 2)
      ctx.fill()

      // Label
      ctx.fillStyle = '#f8fafc'
      ctx.font = '700 44px "DM Sans", sans-serif'
      ctx.fillText(label, 84, 92)

      // Sublabel
      ctx.fillStyle = color
      ctx.font = '600 22px "DM Mono", monospace'
      ctx.fillText(sub, 84, 134)

      const t = new THREE.CanvasTexture(canvas)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 4
      return t
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    return () => {
      textures.forEach((t) => t.dispose())
    }
  }, [textures])

  return textures
}

// =========================================================================
// 1. WORKSPACE SCENE — GROUNDED, REALISTIC STUDIO DESK
// =========================================================================

function StudioDesk({
  wood,
  felt,
  metalBump,
}: {
  wood: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null
  felt: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null
  metalBump: THREE.CanvasTexture | null
}) {
  return (
    <group>
      {/* Walnut Slab Tabletop — top surface exactly at DESK_TOP_Y */}
      <RoundedBox
        args={[5.9, 0.14, 2.75]}
        radius={0.035}
        smoothness={4}
        position={[0, DESK_TOP_Y - 0.07, 0.18]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial
          map={wood?.map || undefined}
          bumpMap={wood?.bumpMap || undefined}
          bumpScale={0.008}
          color={wood ? '#d8c3b2' : '#3a2920'}
          roughness={0.56}
          metalness={0.05}
        />
      </RoundedBox>

      {/* Subtle Front Chamfered Dark Aluminum Desk Trim */}
      <mesh position={[0, DESK_TOP_Y - 0.135, 1.54]} receiveShadow>
        <boxGeometry args={[5.82, 0.025, 0.03]} />
        <meshStandardMaterial
          color="#1e2430"
          metalness={0.85}
          roughness={0.3}
          bumpMap={metalBump || undefined}
          bumpScale={0.002}
        />
      </mesh>

      {/* Tapered Steel Desk Legs */}
      {[-2.45, 2.45].map((x) => (
        <group key={x}>
          <mesh position={[x, DESK_TOP_Y - 0.56, -0.82]} castShadow>
            <cylinderGeometry args={[0.048, 0.036, 0.86, 20]} />
            <meshStandardMaterial color="#181c24" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[x, DESK_TOP_Y - 0.56, 1.12]} castShadow>
            <cylinderGeometry args={[0.048, 0.036, 0.86, 20]} />
            <meshStandardMaterial color="#181c24" metalness={0.8} roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* Merino Felt Desk Mat — bottom at DESK_TOP_Y, top at MAT_TOP_Y */}
      <RoundedBox
        args={[3.55, MAT_HEIGHT, 1.42]}
        radius={0.008}
        smoothness={3}
        position={[0.25, DESK_TOP_Y + MAT_HEIGHT / 2, 0.62]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial
          map={felt?.map || undefined}
          bumpMap={felt?.bumpMap || undefined}
          bumpScale={0.006}
          color="#1d222e"
          roughness={0.95}
          metalness={0.0}
        />
      </RoundedBox>
    </group>
  )
}

function StudioDisplay({
  texture,
  metalBump,
}: {
  texture: THREE.CanvasTexture | null
  metalBump: THREE.CanvasTexture | null
}) {
  const standBaseH = 0.028
  return (
    <group position={[0.05, DESK_TOP_Y, -0.45]}>
      {/* Base Foot resting flush on desk */}
      <RoundedBox
        args={[0.92, standBaseH, 0.62]}
        radius={0.012}
        smoothness={3}
        position={[0, standBaseH / 2, 0.05]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#94a3b8"
          metalness={0.9}
          roughness={0.28}
          bumpMap={metalBump || undefined}
          bumpScale={0.003}
        />
      </RoundedBox>

      {/* Tapered Articulated Neck */}
      <RoundedBox
        args={[0.3, 0.86, 0.05]}
        radius={0.014}
        smoothness={3}
        position={[0, 0.43, -0.09]}
        rotation={[0.14, 0, 0]}
        castShadow
      >
        <meshStandardMaterial
          color="#9aa7b8"
          metalness={0.9}
          roughness={0.24}
          bumpMap={metalBump || undefined}
          bumpScale={0.002}
        />
      </RoundedBox>

      {/* Machined Cylindrical Pivot Hinge */}
      <mesh position={[0, 0.94, -0.04]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.042, 0.042, 0.28, 24]} />
        <meshStandardMaterial color="#64748b" metalness={0.92} roughness={0.2} />
      </mesh>

      {/* Display Head */}
      <group position={[0, 1.32, 0.06]} rotation={[-0.03, 0, 0]}>
        {/* Anodized Aluminum Outer Chassis */}
        <RoundedBox args={[3.14, 1.92, 0.068]} radius={0.045} smoothness={4} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#aeb9c7"
            metalness={0.9}
            roughness={0.24}
            bumpMap={metalBump || undefined}
            bumpScale={0.002}
            clearcoat={0.2}
          />
        </RoundedBox>

        {/* Flush Black Glass Front Bezel */}
        <RoundedBox args={[3.07, 1.85, 0.02]} radius={0.032} smoothness={3} position={[0, 0, 0.028]}>
          <meshPhysicalMaterial
            color="#070a10"
            metalness={0.25}
            roughness={0.06}
            clearcoat={1.0}
            clearcoatRoughness={0.04}
          />
        </RoundedBox>

        {/* Crisp Luminous IDE Display */}
        <mesh position={[0, 0, 0.04]}>
          <planeGeometry args={[2.93, 1.71]} />
          {texture ? (
            <meshStandardMaterial
              map={texture}
              emissive="#ffffff"
              emissiveMap={texture}
              emissiveIntensity={0.62}
              roughness={0.14}
              metalness={0.08}
            />
          ) : (
            <meshBasicMaterial color="#0d121b" />
          )}
        </mesh>

        {/* Subtle Optical Screen Glass Layer (catches Lightformer reflections!) */}
        <mesh position={[0, 0, 0.042]}>
          <planeGeometry args={[2.93, 1.71]} />
          <meshPhysicalMaterial
            color="#000000"
            transparent
            opacity={0.08}
            roughness={0.04}
            metalness={0.1}
            clearcoat={1.0}
            clearcoatRoughness={0.03}
          />
        </mesh>

        {/* Webcam Dot */}
        <mesh position={[0, 0.89, 0.04]}>
          <circleGeometry args={[0.014, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.89, 0.041]}>
          <circleGeometry args={[0.006, 16]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>

        {/* Rear Bias Light Bar */}
        <mesh position={[0, 0, -0.045]}>
          <boxGeometry args={[2.2, 0.04, 0.02]} />
          <meshBasicMaterial color="#a78bfa" />
        </mesh>
        <pointLight position={[0, 0.1, -0.35]} intensity={6.5} color="#8b7cf6" distance={4.5} decay={2} />
      </group>
    </group>
  )
}

function MacBook({
  texture,
  metalBump,
}: {
  texture: THREE.CanvasTexture | null
  metalBump: THREE.CanvasTexture | null
}) {
  const baseH = 0.036
  return (
    <group position={[-1.78, DESK_TOP_Y, 0.66]} rotation={[0, 0.42, 0]} scale={0.86}>
      {/* Rubber Feet Clearance */}
      <RoundedBox
        args={[1.38, baseH, 0.94]}
        radius={0.016}
        smoothness={3}
        position={[0, baseH / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#4b5563"
          metalness={0.88}
          roughness={0.28}
          bumpMap={metalBump || undefined}
          bumpScale={0.002}
        />
      </RoundedBox>

      {/* Recessed Keyboard Well */}
      <RoundedBox args={[1.22, 0.008, 0.49]} radius={0.006} smoothness={2} position={[0, baseH + 0.001, -0.13]}>
        <meshStandardMaterial color="#0d111a" roughness={0.7} metalness={0.2} />
      </RoundedBox>

      {/* Low-profile scissor keycaps */}
      {Array.from({ length: 5 }, (_, r) =>
        Array.from({ length: 12 }, (_, c) => {
          const isSpace = r === 4 && c >= 3 && c <= 8
          if (isSpace && c !== 3) return null
          const keyW = isSpace ? 0.56 : 0.08
          const kx = isSpace ? -0.02 : -0.52 + c * 0.094
          return (
            <mesh key={`${r}-${c}`} position={[kx, baseH + 0.009, -0.3 + r * 0.085]}>
              <boxGeometry args={[keyW, 0.01, 0.068]} />
              <meshStandardMaterial color="#1f2533" roughness={0.45} metalness={0.15} />
            </mesh>
          )
        })
      )}

      {/* Force Touch Glass Trackpad */}
      <RoundedBox args={[0.48, 0.005, 0.29]} radius={0.008} smoothness={2} position={[0, baseH + 0.001, 0.25]}>
        <meshPhysicalMaterial color="#3c4657" metalness={0.6} roughness={0.18} clearcoat={0.5} />
      </RoundedBox>

      {/* Cylindrical Hinge Barrel */}
      <mesh position={[0, baseH + 0.005, -0.45]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.018, 0.018, 1.08, 18]} />
        <meshStandardMaterial color="#111622" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Hinged Lid */}
      <group position={[0, baseH, -0.46]} rotation={[-0.3, 0, 0]}>
        <RoundedBox args={[1.38, 0.9, 0.026]} radius={0.016} smoothness={3} position={[0, 0.45, 0]} castShadow>
          <meshStandardMaterial
            color="#4b5563"
            metalness={0.9}
            roughness={0.25}
            bumpMap={metalBump || undefined}
            bumpScale={0.002}
          />
        </RoundedBox>
        {/* Screen Bezel */}
        <RoundedBox args={[1.34, 0.86, 0.01]} radius={0.012} smoothness={2} position={[0, 0.45, 0.011]}>
          <meshPhysicalMaterial color="#06080d" roughness={0.08} metalness={0.2} clearcoat={1} />
        </RoundedBox>
        {/* Secondary Live Dashboard Screen */}
        <mesh position={[0, 0.45, 0.018]}>
          <planeGeometry args={[1.27, 0.79]} />
          {texture ? (
            <meshStandardMaterial
              map={texture}
              emissive="#ffffff"
              emissiveMap={texture}
              emissiveIntensity={0.58}
              roughness={0.15}
            />
          ) : (
            <meshBasicMaterial color="#0f1628" />
          )}
        </mesh>
        {/* Camera Notch */}
        <mesh position={[0, 0.825, 0.02]}>
          <boxGeometry args={[0.16, 0.036, 0.004]} />
          <meshBasicMaterial color="#05070b" />
        </mesh>
      </group>
    </group>
  )
}

function AudioMonitors() {
  return (
    <>
      {[-2.36, 2.36].map((x, idx) => (
        <group key={idx} position={[x, DESK_TOP_Y, -0.62]} rotation={[0, x > 0 ? -0.34 : 0.34, 0]}>
          {/* Acoustic Isolation Foam Pad */}
          <RoundedBox args={[0.7, 0.08, 0.68]} radius={0.012} smoothness={2} position={[0, 0.04, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#11131a" roughness={0.96} metalness={0} />
          </RoundedBox>

          {/* Speaker Enclosure */}
          <group position={[0, 0.64, 0]}>
            <RoundedBox args={[0.68, 1.14, 0.68]} radius={0.038} smoothness={4} castShadow receiveShadow>
              <meshStandardMaterial color="#181c26" roughness={0.58} metalness={0.18} />
            </RoundedBox>

            {/* Front Matte Baffle Trim */}
            <RoundedBox args={[0.6, 1.04, 0.02]} radius={0.024} smoothness={3} position={[0, 0, 0.335]}>
              <meshStandardMaterial color="#12151e" roughness={0.45} metalness={0.25} />
            </RoundedBox>

            {/* Bass Reflex Slot Port */}
            <RoundedBox args={[0.42, 0.055, 0.03]} radius={0.01} smoothness={2} position={[0, -0.42, 0.338]}>
              <meshStandardMaterial color="#06080c" roughness={0.9} metalness={0} />
            </RoundedBox>

            {/* Rubber Woofer Surround Ring */}
            <mesh position={[0, -0.1, 0.345]}>
              <torusGeometry args={[0.21, 0.022, 16, 40]} />
              <meshStandardMaterial color="#0c0f16" roughness={0.62} metalness={0.15} />
            </mesh>

            {/* Kevlar Bronze Woofer Cone */}
            <mesh position={[0, -0.1, 0.33]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.2, 0.068, 0.07, 36]} />
              <meshStandardMaterial color="#c97a2b" roughness={0.42} metalness={0.55} />
            </mesh>

            {/* Phase Plug Dust Cap */}
            <mesh position={[0, -0.1, 0.36]}>
              <sphereGeometry args={[0.066, 20, 20]} />
              <meshPhysicalMaterial color="#141820" roughness={0.22} metalness={0.6} clearcoat={0.5} />
            </mesh>

            {/* Tweeter Recessed Waveguide */}
            <mesh position={[0, 0.28, 0.344]}>
              <torusGeometry args={[0.105, 0.018, 14, 32]} />
              <meshStandardMaterial color="#252c3b" roughness={0.35} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0.28, 0.348]}>
              <sphereGeometry args={[0.072, 24, 24]} />
              <meshPhysicalMaterial color="#0d1119" roughness={0.2} metalness={0.5} clearcoat={0.6} />
            </mesh>

            {/* Tiny Power LED */}
            <mesh position={[0, 0.44, 0.348]}>
              <circleGeometry args={[0.01, 12]} />
              <meshBasicMaterial color="#a78bfa" />
            </mesh>
          </group>
        </group>
      ))}
    </>
  )
}

function MechanicalKeyboard({ metalBump }: { metalBump: THREE.CanvasTexture | null }) {
  // Build coiled USB aviator cable curve resting on desk mat
  const coiledCableGeo = useMemo(() => {
    const pts: THREE.Vector3[] = []
    // Straight lead from keyboard rear USB-C port
    pts.push(new THREE.Vector3(-0.35, 0.06, -0.34))
    pts.push(new THREE.Vector3(-0.35, 0.02, -0.45))
    // Tight helical coil section
    const coils = 16
    for (let i = 0; i <= coils * 8; i++) {
      const t = i / (coils * 8)
      const x = -0.35 + t * 0.72
      const ang = t * coils * Math.PI * 2
      const y = 0.026 + Math.sin(ang) * 0.018
      const z = -0.52 + Math.cos(ang) * 0.024
      pts.push(new THREE.Vector3(x, y, z))
    }
    // Tail going behind monitor
    pts.push(new THREE.Vector3(0.42, 0.018, -0.55))
    pts.push(new THREE.Vector3(0.44, 0.014, -0.92))
    const curve = new THREE.CatmullRomCurve3(pts)
    return new THREE.TubeGeometry(curve, 180, 0.0085, 8, false)
  }, [])

  useEffect(() => {
    return () => {
      coiledCableGeo.dispose()
    }
  }, [coiledCableGeo])

  // Realistic staggered 75% key rows (units in 1u = 0.13)
  const rows: Array<{ z: number; keys: Array<{ w: number; color?: string }> }> = [
    {
      z: -0.23,
      keys: [
        { w: 1, color: '#a78bfa' },
        { w: 1 }, { w: 1 }, { w: 1 }, { w: 1 },
        { w: 1 }, { w: 1 }, { w: 1 }, { w: 1 },
        { w: 1 }, { w: 1 }, { w: 1 },
      ],
    },
    {
      z: -0.115,
      keys: [
        { w: 1.4, color: '#334155' },
        { w: 1 }, { w: 1 }, { w: 1 }, { w: 1 },
        { w: 1 }, { w: 1 }, { w: 1 }, { w: 1 },
        { w: 1 }, { w: 1.6, color: '#334155' },
      ],
    },
    {
      z: 0,
      keys: [
        { w: 1.7, color: '#334155' },
        { w: 1 }, { w: 1 }, { w: 1 }, { w: 1 },
        { w: 1 }, { w: 1 }, { w: 1 }, { w: 1 },
        { w: 1 }, { w: 2.0, color: '#c084fc' },
      ],
    },
    {
      z: 0.115,
      keys: [
        { w: 2.0, color: '#334155' },
        { w: 1 }, { w: 1 }, { w: 1 }, { w: 1 },
        { w: 1 }, { w: 1 }, { w: 1 },
        { w: 1.5, color: '#334155' },
        { w: 1, color: '#6366f1' },
      ],
    },
    {
      z: 0.23,
      keys: [
        { w: 1.25, color: '#334155' },
        { w: 1.25, color: '#334155' },
        { w: 1.25, color: '#334155' },
        { w: 4.9, color: '#a78bfa' },
        { w: 1, color: '#6366f1' },
        { w: 1, color: '#6366f1' },
        { w: 1, color: '#6366f1' },
      ],
    },
  ]

  const unit = 0.132
  const gap = 0.014

  return (
    <group position={[0.02, MAT_TOP_Y, 0.72]}>
      {/* Coiled Aviator Cable */}
      <mesh geometry={coiledCableGeo} castShadow>
        <meshStandardMaterial color="#8b7cf6" roughness={0.65} metalness={0.1} />
      </mesh>
      {/* Brushed Steel Aviator Connector */}
      <mesh position={[0.37, 0.02, -0.525]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.016, 0.016, 0.12, 16]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.95} roughness={0.2} />
      </mesh>

      {/* Tilted CNC Keyboard Body */}
      <group position={[0, 0.068, 0]} rotation={[0.085, 0, 0]}>
        <RoundedBox args={[1.92, 0.095, 0.72]} radius={0.028} smoothness={3} castShadow receiveShadow>
          <meshStandardMaterial
            color="#202634"
            metalness={0.85}
            roughness={0.28}
            bumpMap={metalBump || undefined}
            bumpScale={0.002}
          />
        </RoundedBox>

        {/* Subtle Polycarbonate RGB Underglow */}
        <mesh position={[0, -0.044, 0]}>
          <boxGeometry args={[1.88, 0.018, 0.68]} />
          <meshBasicMaterial color="#a78bfa" transparent opacity={0.5} />
        </mesh>

        {/* Brass Accent Strip on Top-Right */}
        <mesh position={[0.78, 0.049, -0.24]}>
          <boxGeometry args={[0.24, 0.01, 0.1]} />
          <meshStandardMaterial color="#d4a03f" metalness={0.92} roughness={0.22} />
        </mesh>

        {/* Recessed Switch Plate */}
        <mesh position={[-0.08, 0.049, 0]}>
          <boxGeometry args={[1.66, 0.006, 0.62]} />
          <meshStandardMaterial color="#0e121a" roughness={0.8} metalness={0.1} />
        </mesh>

        {/* Staggered Sculpted PBT Keycaps */}
        {rows.map((row, rIdx) => {
          let cursorX = -0.885
          return row.keys.map((k, kIdx) => {
            const kw = k.w * unit - gap
            const cx = cursorX + (k.w * unit) / 2
            cursorX += k.w * unit
            return (
              <RoundedBox
                key={`${rIdx}-${kIdx}`}
                args={[kw, 0.048, 0.096]}
                radius={0.012}
                smoothness={2}
                position={[cx, 0.072, row.z]}
                castShadow
              >
                <meshStandardMaterial
                  color={k.color || '#2d3748'}
                  roughness={0.48}
                  metalness={0.12}
                />
              </RoundedBox>
            )
          })
        })}

        {/* Knurled Brass Rotary Knob */}
        <mesh position={[0.84, 0.076, -0.24]} castShadow>
          <cylinderGeometry args={[0.046, 0.048, 0.068, 28]} />
          <meshStandardMaterial color="#eab308" metalness={0.94} roughness={0.18} />
        </mesh>
      </group>
    </group>
  )
}

function WirelessMouse() {
  return (
    <group position={[1.38, MAT_TOP_Y, 0.78]} rotation={[0, -0.1, 0]}>
      {/* Smooth ergonomic body */}
      <mesh position={[0, 0.025, 0]} scale={[1, 0.42, 1.58]} castShadow receiveShadow>
        <sphereGeometry args={[0.17, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
        <meshPhysicalMaterial color="#1f2532" roughness={0.34} metalness={0.18} clearcoat={0.35} />
      </mesh>
      {/* Flat base plate */}
      <mesh position={[0, 0.008, 0]} scale={[1, 1, 1.55]}>
        <cylinderGeometry args={[0.16, 0.16, 0.016, 28]} />
        <meshStandardMaterial color="#0f1219" roughness={0.75} metalness={0.1} />
      </mesh>
      {/* Scroll Wheel */}
      <mesh position={[0, 0.088, -0.095]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.022, 0.022, 0.024, 18]} />
        <meshStandardMaterial color="#a78bfa" roughness={0.35} metalness={0.5} />
      </mesh>
    </group>
  )
}

function CoffeeMug({ espresso }: { espresso: THREE.CanvasTexture | null }) {
  // Hollow ceramic profile with rounded lip using LatheGeometry
  const mugGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.115, 0),
      new THREE.Vector2(0.128, 0.02),
      new THREE.Vector2(0.145, 0.28),
      new THREE.Vector2(0.136, 0.3),
      new THREE.Vector2(0.122, 0.295),
      new THREE.Vector2(0.112, 0.24),
      new THREE.Vector2(0.104, 0.04),
      new THREE.Vector2(0, 0.036),
    ]
    return new THREE.LatheGeometry(pts, 36)
  }, [])

  useEffect(() => {
    return () => {
      mugGeo.dispose()
    }
  }, [mugGeo])

  return (
    <group position={[1.95, DESK_TOP_Y, 0.56]}>
      {/* Cork Coaster */}
      <mesh position={[0, 0.012, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.024, 32]} />
        <meshStandardMaterial color="#6e4b30" roughness={0.94} metalness={0} />
      </mesh>

      {/* Ceramic Mug Body */}
      <mesh geometry={mugGeo} position={[0, 0.024, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#ebe7df"
          roughness={0.18}
          metalness={0.02}
          clearcoat={0.85}
          clearcoatRoughness={0.12}
        />
      </mesh>

      {/* Espresso Liquid Surface with Crema & Art */}
      <mesh position={[0, 0.275, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.12, 28]} />
        <meshPhysicalMaterial
          map={espresso || undefined}
          color="#ffffff"
          roughness={0.12}
          metalness={0.05}
          clearcoat={0.9}
        />
      </mesh>

      {/* Properly Oriented C-Handle */}
      <mesh position={[0.132, 0.168, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
        <torusGeometry args={[0.088, 0.02, 14, 28, Math.PI]} />
        <meshPhysicalMaterial color="#ebe7df" roughness={0.18} clearcoat={0.85} />
      </mesh>

      {/* Soft Rising Steam Wisps */}
      <Sparkles count={10} scale={[0.16, 0.42, 0.16]} position={[0, 0.52, 0]} size={1.8} speed={0.35} opacity={0.45} color="#f8fafc" />
    </group>
  )
}

function DeskLamp() {
  return (
    <group position={[-2.62, DESK_TOP_Y, 0.12]} rotation={[0, 0.45, 0]} scale={0.9}>
      {/* Weighted Base */}
      <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.22, 0.05, 28]} />
        <meshStandardMaterial color="#181c24" metalness={0.78} roughness={0.32} />
      </mesh>
      {/* Brass Stem */}
      <mesh position={[0, 0.58, 0]} rotation={[0, 0, -0.14]} castShadow>
        <cylinderGeometry args={[0.018, 0.022, 1.15, 16]} />
        <meshStandardMaterial color="#d4a03f" metalness={0.92} roughness={0.22} />
      </mesh>
      {/* Lamp Shade angled onto desk */}
      <group position={[0.16, 1.08, 0]} rotation={[0, 0, -0.62]}>
        <mesh castShadow>
          <coneGeometry args={[0.22, 0.28, 28, 1, true]} />
          <meshStandardMaterial color="#1d2330" metalness={0.7} roughness={0.32} side={THREE.DoubleSide} />
        </mesh>
        {/* Warm Emitter Disc */}
        <mesh position={[0, -0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.14, 24]} />
          <meshBasicMaterial color="#ffe4b5" />
        </mesh>
        <pointLight position={[0, -0.25, 0]} intensity={5.2} color="#ffd6a5" distance={4.8} decay={2} />
      </group>
    </group>
  )
}

function WorkspaceShowcase() {
  const wood = useWalnutWoodTextures()
  const felt = useFeltMatTextures()
  const metalBump = useBrushedMetalTexture()
  const ideTex = useCodeTexture()
  const macTex = useMacBookTexture()
  const espresso = useEspressoTexture()

  return (
    <group>
      <StudioDesk wood={wood} felt={felt} metalBump={metalBump} />
      <StudioDisplay texture={ideTex} metalBump={metalBump} />
      <MacBook texture={macTex} metalBump={metalBump} />
      <AudioMonitors />
      <MechanicalKeyboard metalBump={metalBump} />
      <WirelessMouse />
      <CoffeeMug espresso={espresso} />
      <DeskLamp />
    </group>
  )
}

// =========================================================================
// 2. HARDWARE SCENE: Detailed Exploded Silicon / Cooling Stack
// =========================================================================

function HardwareShowcase() {
  const fanGroup1 = useRef<THREE.Group>(null)
  const fanGroup2 = useRef<THREE.Group>(null)
  const pcb = usePcbTexture()
  const engraving = useDieEngravingTexture()

  // Bent copper heatpipe curves
  const pipeGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.98, -0.28, 0),
      new THREE.Vector3(-0.82, 0.0, 0),
      new THREE.Vector3(0.82, 0.0, 0),
      new THREE.Vector3(0.98, -0.28, 0),
    ])
    return new THREE.TubeGeometry(curve, 48, 0.036, 14, false)
  }, [])

  useEffect(() => {
    return () => {
      pipeGeo.dispose()
    }
  }, [pipeGeo])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (fanGroup1.current) fanGroup1.current.rotation.z = t * 5.2
    if (fanGroup2.current) fanGroup2.current.rotation.z = -t * 5.2
  })

  return (
    <group position={[0, 0.15, 0]}>
      {/* Central Detailed PCB + Engraved Heatspreader */}
      <Float speed={1.1} rotationIntensity={0.08} floatIntensity={0.14}>
        <group position={[0, 0.15, 0]}>
          {/* Multi-layer PCB Substrate */}
          <RoundedBox args={[1.95, 0.08, 1.95]} radius={0.04} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial
              map={pcb?.map || undefined}
              metalnessMap={pcb?.metalnessMap || undefined}
              metalness={0.75}
              roughness={0.34}
            />
          </RoundedBox>

          {/* Gold LGA Contact Underside */}
          <mesh position={[0, -0.052, 0]}>
            <boxGeometry args={[1.65, 0.018, 1.65]} />
            <meshStandardMaterial color="#e5b84b" metalness={0.96} roughness={0.16} />
          </mesh>

          {/* Engraved Brushed Heatspreader */}
          <RoundedBox args={[1.18, 0.11, 1.18]} radius={0.035} smoothness={3} position={[0, 0.085, 0]} castShadow>
            <meshPhysicalMaterial color="#cbd5e1" metalness={0.92} roughness={0.22} clearcoat={0.4} />
          </RoundedBox>
          <mesh position={[0, 0.142, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.06, 1.06]} />
            <meshStandardMaterial map={engraving || undefined} metalness={0.65} roughness={0.3} />
          </mesh>

          {/* Accent Amber Die Perimeter Glow */}
          <mesh position={[0, 0.048, 0]}>
            <boxGeometry args={[1.24, 0.02, 1.24]} />
            <meshBasicMaterial color="#fb923c" />
          </mesh>
        </group>
      </Float>

      {/* Exploded Finned Heatsink + Curved Copper Heatpipes */}
      <Float speed={1.3} rotationIntensity={0.1} floatIntensity={0.18}>
        <group position={[0, 1.12, 0.15]} rotation={[0.16, -0.14, 0.06]}>
          {Array.from({ length: 22 }, (_, i) => (
            <mesh key={i} position={[-0.84 + i * 0.08, 0, 0]} castShadow>
              <boxGeometry args={[0.02, 0.56, 1.28]} />
              <meshStandardMaterial color="#d2dbe6" metalness={0.95} roughness={0.16} />
            </mesh>
          ))}
          {[-0.36, 0, 0.36].map((z, idx) => (
            <mesh key={idx} geometry={pipeGeo} position={[0, 0.05, z]} castShadow>
              <meshStandardMaterial color="#c97236" metalness={0.95} roughness={0.18} />
            </mesh>
          ))}
        </group>
      </Float>

      {/* Dual Shrouded Turbine Cooling Fans */}
      <Float speed={1.2} rotationIntensity={0.05} floatIntensity={0.12}>
        <group position={[0, -0.78, 0.28]} rotation={[-0.14, 0.08, 0]}>
          <RoundedBox args={[2.86, 0.16, 1.42]} radius={0.05} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial color="#151923" metalness={0.82} roughness={0.32} />
          </RoundedBox>
          {[
            { x: -0.72, ref: fanGroup1, col: '#38bdf8' },
            { x: 0.72, ref: fanGroup2, col: '#fb923c' },
          ].map(({ x, ref, col }) => (
            <group key={x} position={[x, 0.09, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.56, 0.032, 16, 48]} />
                <meshBasicMaterial color={col} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.59, 0.035, 16, 48]} />
                <meshStandardMaterial color="#0b0e14" metalness={0.6} roughness={0.4} />
              </mesh>
              <group ref={ref}>
                {/* Hub cap */}
                <mesh>
                  <cylinderGeometry args={[0.14, 0.14, 0.06, 24]} />
                  <meshStandardMaterial color="#94a3b8" metalness={0.92} roughness={0.22} />
                </mesh>
                {Array.from({ length: 11 }, (_, i) => (
                  <mesh key={i} rotation={[0, (i * Math.PI * 2) / 11, 0.42]} position={[0, 0, 0]}>
                    <boxGeometry args={[0.98, 0.014, 0.095]} />
                    <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.28} />
                  </mesh>
                ))}
              </group>
            </group>
          ))}
        </group>
      </Float>

      {/* Beveled DDR5 RAM Modules */}
      {[-2.05, 2.05].map((x, idx) => (
        <Float key={x} speed={1.45 + idx * 0.25} floatIntensity={0.18}>
          <group position={[x, 0.24, -0.15]} rotation={[0.16, idx ? -0.26 : 0.26, idx ? 0.28 : -0.28]}>
            <RoundedBox args={[0.14, 1.56, 0.46]} radius={0.025} smoothness={3} castShadow>
              <meshStandardMaterial color="#1c2330" metalness={0.88} roughness={0.24} />
            </RoundedBox>
            {/* Gold Edge Fingers */}
            <mesh position={[0, -0.8, 0]}>
              <boxGeometry args={[0.04, 0.05, 0.42]} />
              <meshStandardMaterial color="#e5b84b" metalness={0.96} roughness={0.18} />
            </mesh>
            {/* RGB Diffuser Bar */}
            <RoundedBox args={[0.125, 0.075, 0.45]} radius={0.02} smoothness={2} position={[0, 0.8, 0]}>
              <meshBasicMaterial color={idx ? '#38bdf8' : '#fb923c'} />
            </RoundedBox>
          </group>
        </Float>
      ))}

      <Sparkles count={32} scale={[4.5, 3.4, 3]} size={2.2} speed={0.4} color="#fb923c" />
    </group>
  )
}

// =========================================================================
// 3. DEVELOPMENT SCENE: Refractive Core + CRISP LABELED Tech Badges
// =========================================================================

const TECH_BADGES = [
  { label: 'React 18', sub: 'UI ARCHITECTURE', color: '#38bdf8', pos: [1.85, 0.88, 0.1] as [number, number, number] },
  { label: 'TypeScript', sub: 'STRICT TYPED', color: '#60a5fa', pos: [-1.85, 0.78, 0.35] as [number, number, number] },
  { label: 'Next.js 14', sub: 'APP ROUTER', color: '#f1f5f9', pos: [1.65, -0.82, 0.45] as [number, number, number] },
  { label: 'Three.js', sub: 'WEBGL PBR', color: '#c084fc', pos: [-1.72, -0.78, -0.15] as [number, number, number] },
  { label: 'GLSL Shaders', sub: 'CUSTOM OPTICS', color: '#fbbf24', pos: [0, 1.56, -0.35] as [number, number, number] },
]

function DevelopmentShowcase() {
  const ring1 = useRef<THREE.Mesh>(null)
  const ring2 = useRef<THREE.Mesh>(null)
  const coreRef = useRef<THREE.Group>(null)
  const badgeTextures = useBadgeTextures(TECH_BADGES)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (ring1.current) {
      ring1.current.rotation.x = t * 0.38
      ring1.current.rotation.y = t * 0.25
    }
    if (ring2.current) {
      ring2.current.rotation.z = -t * 0.42
      ring2.current.rotation.x = Math.PI / 3 + Math.sin(t * 0.3) * 0.15
    }
    if (coreRef.current) {
      coreRef.current.rotation.y = t * 0.32
      coreRef.current.rotation.x = Math.sin(t * 0.4) * 0.12
    }
  })

  return (
    <group position={[0, 0.15, 0]}>
      <group ref={coreRef}>
        <Float speed={1.1} floatIntensity={0.18}>
          <RoundedBox args={[1.42, 1.42, 1.42]} radius={0.12} smoothness={5} castShadow>
            <meshPhysicalMaterial
              color="#7dd3fc"
              roughness={0.08}
              metalness={0.05}
              transmission={0.82}
              thickness={1.4}
              ior={1.45}
              clearcoat={1}
            />
          </RoundedBox>
          <mesh>
            <boxGeometry args={[1.05, 1.05, 1.05]} />
            <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.45} />
          </mesh>
          <mesh>
            <octahedronGeometry args={[0.46, 0]} />
            <meshStandardMaterial color="#e0f2fe" emissive="#0284c7" emissiveIntensity={1.6} metalness={0.8} roughness={0.1} />
          </mesh>
        </Float>
      </group>

      <mesh ref={ring1}>
        <torusGeometry args={[2.18, 0.028, 16, 100]} />
        <meshStandardMaterial color="#38bdf8" metalness={0.9} roughness={0.18} emissive="#0284c7" emissiveIntensity={0.65} />
      </mesh>
      <mesh ref={ring2} rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[2.56, 0.022, 16, 100]} />
        <meshStandardMaterial color="#818cf8" metalness={0.9} roughness={0.2} emissive="#4f46e5" emissiveIntensity={0.55} />
      </mesh>

      {TECH_BADGES.map((badge, idx) => (
        <Float key={badge.label} speed={1.35 + idx * 0.18} floatIntensity={0.18} rotationIntensity={0.1}>
          <group position={badge.pos}>
            <RoundedBox args={[1.22, 0.44, 0.075]} radius={0.05} smoothness={3} castShadow>
              <meshPhysicalMaterial color="#111827" metalness={0.85} roughness={0.22} clearcoat={0.7} />
            </RoundedBox>
            {badgeTextures[idx] && (
              <mesh position={[0, 0, 0.04]}>
                <planeGeometry args={[1.18, 0.41]} />
                <meshStandardMaterial
                  map={badgeTextures[idx]}
                  emissive="#ffffff"
                  emissiveMap={badgeTextures[idx]}
                  emissiveIntensity={0.48}
                  roughness={0.18}
                />
              </mesh>
            )}
          </group>
        </Float>
      ))}

      <Sparkles count={40} scale={[4.5, 3.8, 3.2]} size={2.2} speed={0.4} color="#38bdf8" />
    </group>
  )
}

// =========================================================================
// 4. CREATIVE SCENE: Optical Transmission Glass Sculpture
// =========================================================================

function CreativeShowcase() {
  const knotRef = useRef<THREE.Mesh>(null)
  const ringRef = useRef<THREE.Group>(null)

  useFrame(({ clock }, dt) => {
    if (knotRef.current) {
      knotRef.current.rotation.x = clock.elapsedTime * 0.28
      knotRef.current.rotation.y = clock.elapsedTime * 0.42
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += dt * 0.26
      ringRef.current.rotation.x += dt * 0.18
    }
  })

  return (
    <group position={[0, 0.15, 0]}>
      <Float speed={1.1} floatIntensity={0.22}>
        <mesh ref={knotRef} castShadow>
          <torusKnotGeometry args={[1.02, 0.27, 220, 36, 2, 5]} />
          <meshPhysicalMaterial
            color="#f9a8d4"
            roughness={0.05}
            metalness={0.1}
            transmission={0.86}
            thickness={1.5}
            ior={1.52}
            iridescence={0.85}
            iridescenceIOR={1.35}
            clearcoat={1.0}
            clearcoatRoughness={0.04}
          />
        </mesh>
      </Float>

      <group ref={ringRef}>
        <mesh>
          <torusGeometry args={[2.32, 0.02, 16, 120]} />
          <meshStandardMaterial color="#f5c451" metalness={0.96} roughness={0.14} />
        </mesh>
        <mesh position={[2.32, 0, 0]}>
          <sphereGeometry args={[0.075, 24, 24]} />
          <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={1.2} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.08, 0.016, 16, 120]} />
          <meshStandardMaterial color="#f472b6" metalness={0.9} roughness={0.18} />
        </mesh>
      </group>

      <Float speed={1.5} floatIntensity={0.25} rotationIntensity={0.35}>
        <mesh position={[-1.78, 1.05, 0.25]} castShadow>
          <icosahedronGeometry args={[0.36, 0]} />
          <meshPhysicalMaterial color="#f472b6" metalness={0.9} roughness={0.14} clearcoat={1} />
        </mesh>
      </Float>
      <Float speed={1.35} floatIntensity={0.22} rotationIntensity={0.3}>
        <mesh position={[1.82, -0.82, 0.25]} castShadow>
          <dodecahedronGeometry args={[0.4, 0]} />
          <meshPhysicalMaterial
            color="#c4b5fd"
            roughness={0.08}
            transmission={0.82}
            thickness={1.2}
            ior={1.48}
            iridescence={0.6}
          />
        </mesh>
      </Float>
      <Float speed={1.65} floatIntensity={0.3}>
        <mesh position={[1.55, 1.05, -0.35]} rotation={[0.4, 0.2, 0]}>
          <octahedronGeometry args={[0.3, 0]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.94} roughness={0.16} />
        </mesh>
      </Float>

      <Sparkles count={45} scale={[5, 4.2, 3.8]} size={2.2} speed={0.35} color="#f472b6" />
    </group>
  )
}

// =========================================================================
// 5. EXPERIMENTS SCENE: Custom GLSL Fresnel Singularity Core
// =========================================================================

const SINGULARITY_VERT = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`

const SINGULARITY_FRAG = `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(vNormal, viewDir), 0.0), 2.8);
    float n1 = noise(vLocalPos * 2.8 + vec3(uTime * 0.5, -uTime * 0.3, uTime * 0.2));
    float n2 = noise(vLocalPos * 5.6 - vec3(uTime * 0.3, uTime * 0.4, 0.0));
    float energy = smoothstep(0.42, 0.85, n1 * 0.65 + n2 * 0.35);

    vec3 coreCol = vec3(0.03, 0.05, 0.07);
    vec3 limeCol = vec3(0.64, 0.90, 0.21);
    vec3 cyanCol = vec3(0.22, 0.74, 0.97);

    vec3 col = mix(coreCol, mix(cyanCol, limeCol, energy), energy * 0.55 + fresnel * 1.15);
    gl_FragColor = vec4(col, 1.0);
  }
`

function ExperimentsShowcase() {
  const ring1 = useRef<THREE.Mesh>(null)
  const ring2 = useRef<THREE.Mesh>(null)
  const diskRef = useRef<THREE.Points>(null)

  const shaderMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: SINGULARITY_VERT,
      fragmentShader: SINGULARITY_FRAG,
      uniforms: { uTime: { value: 0 } },
    })
  }, [])

  const diskGeo = useMemo(() => {
    const count = 900
    const rnd = createSeededRandom(2026)
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const ang = rnd() * Math.PI * 2
      const r = 1.45 + Math.pow(rnd(), 0.7) * 1.65
      const y = (rnd() - 0.5) * 0.14
      positions[i * 3] = Math.cos(ang) * r
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = Math.sin(ang) * r
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return geo
  }, [])

  useEffect(() => {
    return () => {
      shaderMat.dispose()
      diskGeo.dispose()
    }
  }, [shaderMat, diskGeo])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    shaderMat.uniforms.uTime.value = t
    if (ring1.current) ring1.current.rotation.z = t * 0.72
    if (ring2.current) ring2.current.rotation.z = -t * 0.52
    if (diskRef.current) diskRef.current.rotation.y = t * 0.25
  })

  return (
    <group position={[0, 0.15, 0]}>
      {/* GLSL Animated Singularity Core */}
      <mesh material={shaderMat}>
        <sphereGeometry args={[0.92, 64, 64]} />
      </mesh>

      {/* Outer Optical Halo Ring */}
      <mesh ref={ring1} rotation={[1.18, 0.36, 0]}>
        <torusGeometry args={[1.86, 0.048, 20, 140]} />
        <meshStandardMaterial color="#a3e635" emissive="#65a30d" emissiveIntensity={1.2} metalness={0.85} roughness={0.14} />
      </mesh>
      <mesh ref={ring2} rotation={[-0.88, -0.28, 0]}>
        <torusGeometry args={[2.38, 0.025, 16, 140]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.9} metalness={0.9} roughness={0.16} />
      </mesh>

      {/* Swirling Accretion Particle Disk */}
      <points ref={diskRef} geometry={diskGeo} rotation={[0.35, 0, -0.18]}>
        <pointsMaterial color="#bef264" size={0.032} transparent opacity={0.85} sizeAttenuation />
      </points>

      {/* Floating Metallic / Emissive Shards */}
      {[-1.55, -0.82, 0.92, 1.65].map((x, i) => (
        <Float key={x} speed={1.15 + i * 0.25} floatIntensity={0.28} rotationIntensity={0.35}>
          <mesh position={[x, i % 2 === 0 ? 0.96 : -0.88, (i % 3 - 1) * 0.48]} rotation={[i, i * 0.5, 0]}>
            <octahedronGeometry args={[0.26 + (i % 2) * 0.06, 0]} />
            <meshPhysicalMaterial
              color={i % 2 === 0 ? '#a3e635' : '#22d3ee'}
              metalness={0.92}
              roughness={0.14}
              clearcoat={0.8}
              emissive={i % 2 === 0 ? '#4d7c0f' : '#0891b2'}
              emissiveIntensity={0.45}
            />
          </mesh>
        </Float>
      ))}
    </group>
  )
}

// =========================================================================
// SMOOTH CAMERA TRANSITION RIG (Reacts properly to view mode changes!)
// =========================================================================

function CameraRig({ view }: { view: ViewMode }) {
  const { camera } = useThree()
  const targetPos = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, dt) => {
    if (view === 'macro') {
      targetPos.set(0.45, 0.12, 4.1)
    } else if (view === 'orbit') {
      targetPos.set(1.25, 1.38, 6.75)
    } else {
      targetPos.set(0.1, 0.98, 6.65)
    }
    camera.position.lerp(targetPos, Math.min(1, dt * 3.2))
  })

  return null
}

// =========================================================================
// MASTER SCENE RIG
// =========================================================================

function SceneRig({ selected, view }: Props) {
  const rigRef = useRef<THREE.Group>(null)
  const { size } = useThree()

  const currentScene = ['workspace', 'hardware', 'development', 'creative', 'experiments'].includes(selected)
    ? selected
    : 'workspace'

  useFrame(({ pointer, clock }, dt) => {
    if (!rigRef.current) return
    if (view === 'orbit') {
      rigRef.current.rotation.y += dt * 0.22
      rigRef.current.rotation.x = THREE.MathUtils.damp(rigRef.current.rotation.x, 0.04, 3, dt)
    } else {
      const targetRotY = pointer.x * 0.16 + Math.sin(clock.elapsedTime * 0.25) * 0.02
      const targetRotX = -pointer.y * 0.08
      rigRef.current.rotation.y = THREE.MathUtils.damp(rigRef.current.rotation.y, targetRotY, 2.8, dt)
      rigRef.current.rotation.x = THREE.MathUtils.damp(rigRef.current.rotation.x, targetRotX, 2.8, dt)
    }
  })

  return (
    <group
      ref={rigRef}
      position={[0, currentScene === 'workspace' ? -0.34 : -0.1, 0]}
      scale={size.width < 500 ? 0.62 : size.width < 820 ? 0.78 : 0.9}
    >
      {currentScene === 'workspace' && <WorkspaceShowcase />}
      {currentScene === 'hardware' && <HardwareShowcase />}
      {currentScene === 'development' && <DevelopmentShowcase />}
      {currentScene === 'creative' && <CreativeShowcase />}
      {currentScene === 'experiments' && <ExperimentsShowcase />}

      <ContactShadows
        position={[0, currentScene === 'workspace' ? DESK_TOP_Y - 0.98 : -1.55, 0]}
        opacity={0.55}
        scale={10}
        blur={2.6}
        far={4.5}
        color="#02050d"
      />
    </group>
  )
}

export default function WorkstationScene({ selected, view }: Props) {
  return (
    <div className="workstation-3d-canvas" style={{ width: '100%', height: '100%' }}>
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ position: [0.1, 0.98, 6.65], fov: 38, near: 0.1, far: 40 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
        }}
      >
        {/* Studio Softbox IBL Environment — transforms aluminum, brass, & glass! */}
        <Environment resolution={256} frames={1}>
          {/* Main overhead softbox */}
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#f8fafc"
            scale={[10, 4, 1]}
            position={[0, 6, 2]}
            rotation={[Math.PI / 2.2, 0, 0]}
          />
          {/* Warm tungsten side bounce */}
          <Lightformer
            form="rect"
            intensity={2.0}
            color="#ffd9b3"
            scale={[4, 6, 1]}
            position={[-6, 2.5, 2]}
            rotation={[0, Math.PI / 2.2, 0]}
          />
          {/* Cool blue-hour accent rim strip */}
          <Lightformer
            form="rect"
            intensity={2.6}
            color={palette[selected] || '#a78bfa'}
            scale={[5, 3, 1]}
            position={[6, 3, -3]}
            rotation={[0, -Math.PI / 1.8, 0]}
          />
          {/* Crisp top edge hairline highlight */}
          <Lightformer
            form="ring"
            intensity={1.5}
            color="#c7d2fe"
            scale={4}
            position={[0, 3, -5]}
          />
          {/* Dark studio ground bounce */}
          <Lightformer
            form="rect"
            intensity={0.45}
            color="#1e293b"
            scale={[16, 16, 1]}
            position={[0, -5, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </Environment>

        {/* Three-Point Cinematic Studio Lighting */}
        <hemisphereLight color="#eef2ff" groundColor="#161b26" intensity={0.42} />
        <directionalLight
          position={[-4.5, 7.5, 5.5]}
          intensity={2.35}
          color="#fff7ed"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-4.8}
          shadow-camera-right={4.8}
          shadow-camera-top={4.2}
          shadow-camera-bottom={-3.5}
          shadow-bias={-0.0003}
          shadow-normalBias={0.025}
        />
        <directionalLight position={[5, 3.2, -3.5]} intensity={1.15} color="#93c5fd" />
        <pointLight
          position={[0.2, 2.6, 2.8]}
          intensity={10}
          color={palette[selected] || '#a78bfa'}
          distance={10}
          decay={2}
        />

        <CameraRig view={view} />

        <Suspense fallback={null}>
          <SceneRig selected={selected} view={view} />
        </Suspense>

        <OrbitControls
          enablePan={false}
          enableZoom={view === 'orbit'}
          enableDamping
          dampingFactor={0.07}
          minPolarAngle={Math.PI * 0.2}
          maxPolarAngle={Math.PI * 0.62}
          rotateSpeed={0.55}
        />
      </Canvas>
    </div>
  )
}
