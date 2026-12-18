import type { Kind, Level } from '../levels'
export const floor = 450,
  span = 740,
  dt = 1 / 60
export const emotes = ['🫂', '😘', '👋', '💗', '💃', '🙌', '😂']
export const pairs = [0, 1, 5]
export function input() {
  return { move: 0, jump: false, use: false, emote: -1 }
}
export type Input = ReturnType<typeof input>
function player(x: number) {
  return {
    x,
    y: floor,
    vx: 0,
    vy: 0,
    ground: true,
    face: 1,
    emote: -1,
    until: 0,
    lastJump: -10,
    coyote: 0,
  }
}
export type Player = ReturnType<typeof player>
export function start(level: number, def: Level) {
  return {
    level,
    players: [player(80), player(155)],
    time: 0,
    win: false,
    star: false,
    steps: def.route.map((kind, i) => ({
      kind,
      x: i * span,
      done: false,
      left: -1,
      right: -1,
      a: -10,
      b: -10,
      value: 0,
      active: false,
    })),
    falls: 0,
  }
}
export type State = ReturnType<typeof start>
export type Step = State['steps'][number]
export const exitX = (s: State) => s.steps.length * span + 250
export const close = (a: Player, b: Player) =>
  Math.hypot(a.x - b.x, a.y - b.y) < 88
export const gate = (m: Step) => m.x + 555
export const on = (p: Player, x: number, r = 38, y = floor) =>
  Math.abs(p.x - x) <= r && Math.abs(p.y - y) < 3 && p.ground
export const hints: Record<Kind, string> = {
  plate: 'Reste sur la plaque rose pendant que ton duo franchit la porte.',
  boost: 'Saute près de ton duo pour atteindre le bouton en hauteur.',
  lever: 'Chacun à un levier, appuyez sur F à moins d’une seconde d’écart.',
  color: 'Suivez chacun vos plateformes et rejoignez les deux cristaux.',
  light: 'Dakiii éclaire le pont de Stella. Traversez côte à côte.',
  carry:
    'Placez-vous de part et d’autre du coffre, puis F à deux pour le porter.',
  scale: 'Montez à deux sur les plateaux, celui de droite en premier.',
  lift: 'Montez à deux sur la nacelle jusqu’au sommet.',
  bond: 'Gardez le lien tendu entre les deux repères.',
}
export function action(s: State, i: number, n: number) {
  if (!emotes[n]) return
  const p = s.players[i],
    q = s.players[1 - i]
  if (pairs.includes(n) && !close(p, q)) return
  for (const a of pairs.includes(n) ? [p, q] : [p]) {
    a.emote = n
    a.until = s.time + 1.5
  }
}
// Les collisions se calculent à pas fixe, uniquement sur l’appareil hôte.
export const gap = (m: Step) => m.kind === 'color' || m.kind === 'light'
export const colors = (m: Step, i: number) =>
  i === 0
    ? [
        [m.x + 265, 385],
        [m.x + 395, 320],
      ]
    : [
        [m.x + 265, 407],
        [m.x + 395, 384],
      ]
export const lampRange = 168
export const liftY = (m: Step) => floor - m.value * 202
export const pans = (m: Step) => [
  [m.x + 218, 362 + m.value * 82],
  [m.x + 435, 362 - m.value * 141],
]
const between = (a: number, b: number, r: number) => Math.abs(a - b) < r

// Les mécanismes lisent les deux entrées du même pas. Les surfaces mobiles
// déplacent leurs passagers avant que la gravité ne soit appliquée.
function operate(m: Step, ps: Player[], keys: Input[], t: number) {
  const x = m.x
  switch (m.kind) {
    case 'plate':
      m.active = ps.some((p) => on(p, x + 307))
      m.done = m.active && ps.some((p) => p.x > gate(m) + 24)
      break
    case 'lever':
      ps.forEach((p, i) => {
        if (keys[i].use && on(p, x + 190, 48)) {
          m.a = t
          m.left = i
        }
        if (keys[i].use && on(p, x + 490, 48)) {
          m.b = t
          m.right = i
        }
      })
      m.done =
        m.left !== m.right && Math.abs(m.a - m.b) <= 1 && Math.min(m.a, m.b) > 0
      break
    case 'boost':
      m.done = ps.some((p) => between(p.x, x + 347, 46) && p.y < 275)
      break
    case 'color':
    case 'light':
      m.done = ps.every((p) => on(p, x + 506, 32))
      break
    case 'carry': {
      const center = x + 261 + m.value
      const left = ps[0].x < ps[1].x ? 0 : 1,
        right = 1 - left
      if (!m.active) {
        if (!on(ps[left], center - 49, 32)) m.a = -10
        else if (keys[left].use) m.a = t
        if (!on(ps[right], center + 49, 32)) m.b = -10
        else if (keys[right].use) m.b = t
        m.active = m.a > 0 && m.b > 0
      }
      if (m.active) {
        // Le coffre ne bouge que si le duo marche dans le même sens.
        if (keys[0].move === keys[1].move)
          m.value = Math.max(0, m.value + keys[0].move * dt * 135)
        for (const i of [0, 1]) {
          ps[i].x = x + 261 + m.value + (i === left ? -49 : 49)
          keys[i] = { ...keys[i], move: 0, jump: false }
        }
        if (m.value >= 200) {
          m.done = true
          m.active = false
        }
      }
      break
    }
    case 'lift': {
      const prev = liftY(m)
      const aboard = ps.filter((p) => on(p, x + 330, 84, prev))
      m.value = clamp01(m.value + (aboard.length === 2 ? dt * 0.58 : -dt * 0.7))
      for (const p of aboard) p.y = liftY(m)
      m.done = m.value === 1
      break
    }
    case 'scale': {
      const before = pans(m)
      const riders = before.map(([u, v]) => ps.find((p) => on(p, u, 55, v)))
      m.value = clamp01(m.value + (riders[0] ? dt * 0.58 : -dt * 0.45))
      riders.forEach((p, i) => {
        if (p) p.y = pans(m)[i][1]
      })
      m.done = m.value === 1 && !!riders[0] && !!riders[1]
      break
    }
    case 'bond': {
      const length = Math.abs(ps[1].x - ps[0].x)
      if (ps.every((p) => p.x > x + 55) && length > 215) {
        const pull =
          Math.min(2.2, (length - 215) * 0.017) * Math.sign(ps[1].x - ps[0].x)
        ps[0].x += pull
        ps[1].x -= pull
      }
      const taut =
        ps.some((p) => on(p, x + 190, 44)) && ps.some((p) => on(p, x + 470, 44))
      m.value = taut ? m.value + dt : 0
      m.done = m.value > 0.36
      break
    }
  }
}
const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

export function tick(s: State, def: Level, buttons: Input[], avatar = 0) {
  if (s.win) return
  s.time += dt
  const ps = s.players,
    keys = buttons.slice()
  const next = s.steps.find((m) => !m.done)
  if (next) operate(next, ps, keys, s.time)
  ps.forEach((p, i) => {
    const k = keys[i],
      q = ps[1 - i]
    action(s, i, k.emote)
    if (p.until < s.time) p.emote = -1
    p.vx = Math.max(-1, Math.min(1, k.move)) * 246
    if (p.vx) p.face = Math.sign(p.vx)
    if (p.ground) p.coyote = s.time + 0.09
    if (k.jump && s.time <= p.coyote) {
      p.vy =
        close(p, q) && (q.ground || s.time - q.lastJump < 0.32) ? -790 : -550
      p.ground = false
      p.coyote = -1
      p.lastJump = s.time
    }
    p.x = Math.max(
      24,
      Math.min(s.level ? exitX(s) + 40 : 1070, p.x + p.vx * dt),
    )
    const old = p.y
    p.vy += 1500 * dt
    p.y += p.vy * dt
    p.ground = false
    function land(y: number) {
      if (old <= y + 0.01 && p.y >= y && p.vy >= 0) {
        p.y = y
        p.vy = 0
        p.ground = true
      }
    }
    if (!s.level) {
      for (const [x, y, w] of [
        [250, 358, 200],
        [535, 277, 175],
        [790, 370, 160],
      ])
        if (p.x >= x && p.x <= x + w) land(y)
    }
    let voidBelow = false
    for (const m of s.steps) {
      if (m.done) continue
      if (m.kind !== 'plate' || !m.active) p.x = Math.min(p.x, gate(m) - 22)
      const u = p.x - m.x
      if (gap(m) && u > 185 && u < 465) {
        voidBelow = true
        if (m.kind === 'color') {
          for (const [x, y] of colors(m, i ^ avatar))
            if (between(p.x, x, 64)) land(y)
        } else if (i === avatar || Math.abs(q.x - p.x) <= lampRange) land(floor)
      }
      if (m.kind === 'scale')
        for (const [x, y] of pans(m)) if (between(p.x, x, 56)) land(y)
      if (m.kind === 'lift' && between(u, 330, 85)) land(liftY(m))
    }
    if (!voidBelow) land(floor)
    if (p.y > 604) {
      Object.assign(p, player((next?.x ?? 0) + 100 + 40 * i))
      s.falls++
    }
  })
  if (!s.level) return
  if (
    ps.every(
      (p) =>
        Math.abs(p.x - def.star) < 70 &&
        p.y < floor - 92 &&
        s.time - p.lastJump < 0.64,
    ) &&
    Math.abs(ps[0].lastJump - ps[1].lastJump) < 0.32
  )
    s.star = true
  s.win = s.steps.every((m) => m.done) && ps.every((p) => on(p, exitX(s), 74))
}
