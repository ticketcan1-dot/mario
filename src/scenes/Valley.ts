import Phaser from 'phaser'
import { art } from '../ui/art'
import { levels } from '../levels'
import {
  emotes,
  colors,
  gap,
  lampRange,
  liftY,
  pans,
  exitX,
  floor,
  gate,
  pairs,
  type State,
  type Step,
} from './physics'

// Couleurs communes aux mécanismes, indépendantes du décor du monde.
const ink = '#302449',
  rose = '#ff7299',
  mint = '#63fede',
  gold = '#ffdd53'
const themes = ['#83da52', '#69ebee', '#f1b6ff', '#f4bd65']
const image = (src: string) => {
  const a = new Image()
  a.src = src
  return a
}
const sprites = art.map(image),
  heart = image('/coeur.svg')
type C = CanvasRenderingContext2D
function box(c: C, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), w, h)
}
function label(
  c: C,
  text: string,
  x: number,
  y: number,
  size = 18,
  color = 'white',
) {
  c.textAlign = 'center'
  c.font = '900 ' + size + 'px Nunito, sans-serif'
  c.lineJoin = 'round'
  c.lineWidth = 5
  c.strokeStyle = ink
  c.strokeText(text, x, y)
  c.fillStyle = color
  c.fillText(text, x, y)
}
function ground(
  c: C,
  from: number,
  to: number,
  y: number,
  world: number,
  h = 175,
) {
  box(c, from, y, to - from, h, ink)
  const left = -c.getTransform().e
  const first = Math.max(0, Math.floor((left - from) / 22) - 1)
  for (
    let x = from + 3 + 22 * first;
    x < Math.min(left + 1120, to - 19);
    x += 22
  ) {
    for (let j = 0; j < h - 22; j += 19) {
      const f = Math.sin(4.61 * x + j * 1.52)
      box(c, x, y + 18 + j, 22, 19, f > 0 ? '#513272' : '#452962')
      if (f > 0.2) box(c, x + 3, y + 22 + j, 15, 12, '#603b82')
      if (f < -0.45) box(c, x + 9, y + 29 + j, 11, 6, ink)
      if (f > 0.1)
        box(c, x + 3, y + 18 + j, 12, 4, f > 0.6 ? '#885388' : '#674180')
    }
    const l = 8 + Math.round(Math.abs(Math.cos(x * 1.76)) * 18)
    box(c, x, y + 6, 21, l, '#347675')
    box(c, x, y + 4, 20, l * 0.6, themes[world])
    if (l < 11) {
      for (let j = 0; j < 4; j++) {
        box(c, x + 3, y + 9 + j * 9, 4, 10, '#286466')
        box(c, x + (j % 2 ? 0 : 6), y + 9 + j * 9, 6, 5, '#4ba961')
      }
    }
    if (l > 23) {
      box(c, x + 3, y - 9, 4, 10, '#33a26c')
      box(c, x, y - 13, 10, 7, l % 2 ? rose : gold)
    }
  }
  box(c, from + 2, y + 2, to - from - 4, 9, themes[world])
  box(c, from + 2, y + 2, to - from - 4, 3, '#fff9b3')
}
function mechanism(c: C, m: Step, t: number, s: State, avatar: number) {
  const x = m.x,
    g = gate(m)
  if (m.kind === 'plate') {
    box(c, x + 262, 440, 90, 10, ink)
    box(
      c,
      x + 267,
      m.active || m.done ? 440 : 434,
      80,
      10,
      m.active || m.done ? mint : rose,
    )
    label(c, m.done ? '✓' : '▼', x + 307, 415 + 4 * Math.sin(t))
  }
  if (m.done) return
  function bar(x: number, y: number, width: number, color: string) {
    box(c, x - width / 2, y, width, 15, ink)
    box(c, x - width / 2 + 4, y + 2, width - 8, 8, color)
    box(c, x - width / 2 + 5, y + 2, width - 10, 3, '#fff9ed')
  }
  switch (m.kind) {
    case 'lever':
      for (const [u, time] of [
        [190, m.a],
        [490, m.b],
      ]) {
        const active = s.time - time < 1
        bar(x + u, 434, 62, active ? mint : gold)
        box(c, x + u - 5, 396, 10, 40, ink)
        box(c, x + u - 14, 382, 28, 28, ink)
        box(c, x + u - 10, 386, 20, 20, active ? mint : rose)
        label(c, active ? '✓' : 'F', x + u, 369)
      }
      break
    case 'boost':
      label(c, '↑', x + 347, 345, 40)
      bar(x + 347, 256, 80, mint)
      label(c, '◆', x + 347, 243 + 4 * Math.sin(t * 3), 38, mint)
      break
    case 'color':
      for (let i = 0; i < 2; i++)
        for (const [u, v] of colors(m, i))
          bar(u, v, 124, i ? '#b194ff' : '#ff964a')
      label(c, '◆', x + 492, 428, 23, '#ff9348')
      label(c, '◆', x + 522, 428, 23, '#b899ff')
      break
    case 'light': {
      const light = s.players[avatar]
      const lx = light.x + 20,
        ly = light.y - 34
      for (let u = x + 185; u < x + 465; u += 28)
        if (Math.abs(u + 14 - light.x) <= lampRange) bar(u + 14, 450, 28, gold)
      const halo = c.createRadialGradient(lx, ly, 10, lx, ly, lampRange)
      halo.addColorStop(0, '#ffef8199')
      halo.addColorStop(1, '#ffef8100')
      c.fillStyle = halo
      c.fillRect(lx - lampRange, ly - lampRange, lampRange * 2, lampRange * 2)
      box(c, lx - 8, ly - 9, 19, 25, ink)
      box(c, lx - 5, ly - 5, 13, 16, gold)
      break
    }
    case 'carry': {
      const center = x + 261 + m.value,
        y = m.active ? 386 : 400
      bar(x + 461, 439, 90, mint)
      for (const [d, held] of [
        [-49, m.a],
        [49, m.b],
      ])
        label(
          c,
          held > 0 ? '✓' : 'F',
          center + d,
          371,
          22,
          held > 0 ? mint : gold,
        )
      box(c, center - 37, y, 74, 50, ink)
      box(c, center - 32, y + 4, 64, 41, '#cd6847')
      box(c, center - 32, y + 16, 64, 7, gold)
      box(c, center - 7, y + 14, 14, 17, ink)
      break
    }
    case 'scale': {
      const a = pans(m)
      for (const [u, v] of a) {
        box(c, u - 4, 164, 8, v - 164, ink)
        bar(u, v, 110, gold)
      }
      bar(x + 326, 155, 228, '#c7adeb')
      label(c, '◆', x + 435, 190, 25, mint)
      break
    }
    case 'lift':
      for (const u of [253, 407]) box(c, x + u, 226, 5, 224, '#56387f')
      bar(x + 330, liftY(m), 170, mint)
      label(c, '↑ ↑', x + 330, 220, 32)
      break
    case 'bond': {
      const [a, b] = s.players
      if (s.steps.find((o) => !o.done) === m) {
        c.lineWidth = 5
        c.strokeStyle = rose
        c.beginPath()
        c.moveTo(a.x, a.y - 18)
        c.lineTo(b.x, b.y - 18)
        c.stroke()
      }
      for (const u of [190, 470]) {
        bar(x + u, 438, 87, rose)
        label(c, '▼', x + u, 392, 20, mint)
      }
      break
    }
  }
  box(c, g - 17, 140, 34, 310, '#37265570')
  for (const y of [142, 420]) {
    box(c, g - 26, y, 52, 30, ink)
    box(c, g - 21, y + 5, 42, 19, '#9581dc')
    box(c, g - 16, y + 7, 32, 5, '#c1cfff')
  }
  if (!m.active) {
    box(c, g - 7, 172, 14, 248, '#9b2864')
    box(c, g - 4, 172, 8, 248, rose)
    label(c, '×', g, 314, 34)
  } else label(c, '✓', g, 310, 30, mint)
}
export class Valley extends Phaser.Scene {
  constructor(
    private read: () => {
      s: State
      names: string[]
      avatar: number
      me: number
    },
    private simulate: (delta: number) => void,
  ) {
    super('valley')
  }
  private surface!: Phaser.Textures.CanvasTexture
  private view!: Phaser.GameObjects.Image
  private pos = [0, 0, 0, 0]
  private last = -1
  preload() {
    this.load.image('worlds', '/mondes.png')
    this.load.image('sky', '/vallee.png')
  }
  create() {
    this.surface = this.textures.createCanvas('view', 1100, 600)!
    this.view = this.add.image(0, 0, 'view').setOrigin(0)
  }
  update(ms: number, delta: number) {
    this.simulate(delta)
    const { s, names, avatar, me } = this.read(),
      def = levels[s.level],
      t = ms * 0.001
    const c = this.surface.context
    const w = innerWidth < innerHeight ? 660 : 1100
    if (this.scale.width !== w) {
      this.scale.resize(w, 600)
      this.view.setCrop(0, 0, w, 600)
    }
    const end = s.level ? exitX(s) : 990
    const ease = 1 - Math.exp(-delta / 45)
    const ps = s.players.map((p, i) => {
      const [x, y] = [p.x, p.y].map((v, j) => {
        const k = i * 2 + j
        return (this.pos[k] =
          this.last !== s.level || Math.abs(this.pos[k] - v) > 140
            ? v
            : Phaser.Math.Linear(this.pos[k], v, ease))
      })
      return { ...p, x, y }
    })
    this.last = s.level
    const cam = Math.round(
      Phaser.Math.Clamp(ps[me].x - w * 0.41, 0, end + 110 - w),
    )
    const world = def.world
    c.imageSmoothingEnabled = false
    c.save()
    if (world)
      c.drawImage(
        this.textures.get('worlds').getSourceImage() as HTMLImageElement,
        cam * 0.012,
        [0, 0, 510, 1024][world],
        940,
        505,
        0,
        0,
        1100,
        600,
      )
    else
      c.drawImage(
        this.textures.get('sky').getSourceImage() as HTMLImageElement,
        310 + cam * 0.015,
        0,
        1260,
        610,
        0,
        0,
        1100,
        600,
      )
    c.restore()
    box(
      c,
      0,
      0,
      w,
      600,
      ['#f5f6ff33', '#27206932', '#ffd0df22', '#24134315'][world],
    )
    c.save()
    c.translate(-cam, 0)
    let from = 0
    for (const m of s.steps)
      if (!m.done && gap(m)) {
        ground(c, from, m.x + 185, floor, world)
        from = m.x + 465
      }
    ground(c, from, end + 110, floor, world)
    for (const m of s.steps)
      if (m.x < cam + w && m.x + 620 > cam) mechanism(c, m, t, s, avatar)
    // Quelques lucioles flottent entre le décor et les personnages.
    for (let i = 0; i < 24; i++) {
      c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 1.7 + i)
      box(
        c,
        cam + ((i * 137 + Math.sin(i + t * 0.48) * 28 + w) % w),
        160 + ((i * 71) % 280) + Math.cos(i + t) * 10,
        4,
        4,
        '#fff5b3',
      )
    }
    c.globalAlpha = 1
    if (s.level && cam + w > def.star - 80) {
      c.save()
      c.translate(end, 450)
      for (let r = 64; r >= 48; r -= 8) {
        c.fillStyle = r === 64 ? ink : r === 56 ? '#ffcd70' : '#7652bf'
        c.beginPath()
        c.arc(0, -75, r, Math.PI, 0)
        c.lineTo(r, 0)
        c.lineTo(-r, 0)
        c.fill()
      }
      for (let i = 0; i < 14; i++)
        box(
          c,
          Math.sin(i * 12) * 40,
          -((t * 42 + i * 19) % 105),
          4,
          4,
          '#fffaac',
        )
      label(c, 'Sortie', 0, -155, 21)
      c.restore()
      if (!s.star) {
        label(c, '★', def.star, 298 + 6 * Math.cos(3 * t), 50, gold)
        label(c, 'Saut à deux', def.star, 230, 16)
      }
    } else if (!s.level) {
      ground(c, 250, 450, 358, world, 36)
      ground(c, 535, 710, 277, world, 36)
      ground(c, 790, 950, 370, world, 36)
      label(c, 'Le refuge', 550, 150, 46)
      label(c, 'F • Carte des mondes', 550, 193, 21)
    }
    ps.forEach((p, i) => {
      if (p.x < cam + 16 || p.x > cam + w - 16) {
        const left = p.x < cam + 16
        label(
          c,
          (left ? '◀ ' : '') + names[i] + (left ? '' : ' ▶'),
          left ? cam + 95 : cam + w - 95,
          346,
          15,
          mint,
        )
        return
      }
      const pair = pairs.includes(p.emote),
        phase = 1 - (p.until - s.time) / 1.5
      let x = p.x,
        y = p.y
      if (pair) {
        const side = i ? 1 : -1
        x +=
          ((ps[0].x + ps[1].x) / 2 + side * (p.emote === 0 ? 13 : 21) - x) *
          Math.sin(phase * Math.PI)
        y -= p.emote === 5 ? Math.sin(phase * Math.PI) * 32 : 0
      }
      const bob = p.ground
        ? Math.abs(Math.sin(t * (p.vx ? 13 : 2))) * (p.vx ? 7 : 2)
        : 0
      y -= bob
      if (p.emote === 4 || p.emote === 6) y -= Math.abs(Math.sin(t * 12)) * 12
      c.save()
      c.translate(Math.round(x), Math.round(y))
      c.scale(pair ? (i ? -1 : 1) : p.face, 1)
      if (p.emote === 4) c.rotate(0.24 * Math.sin(t * 11))
      if (p.emote === 2) c.rotate(0.1 * Math.sin(t * 12))
      c.drawImage(sprites[i ^ avatar], -22, -50, 44, 50)
      c.restore()
      const overlap =
        Math.abs(ps[0].x - ps[1].x) < 82 && Math.abs(ps[0].y - ps[1].y) < 65
      const direction = i ? 1 : -1
      const tagX = Phaser.Math.Clamp(
        x + (overlap ? direction * 28 : 0),
        cam + 55,
        cam + w - 55,
      )
      label(
        c,
        names[i] || '…',
        tagX,
        y - 58 - (overlap ? i * 18 : 0),
        16,
        i === me ? '#ffee96' : 'white',
      )
      if (p.emote >= 0) {
        c.fillStyle = '#fff9ed'
        c.beginPath()
        c.arc(tagX, y - 116, 24, 0, Math.PI * 2)
        c.fill()
        c.font = '27px sans-serif'
        c.fillStyle = ink
        c.fillText(emotes[p.emote], tagX, y - 107)
        if (pair || p.emote === 3)
          for (let j = 0; j < 4; j++)
            c.drawImage(
              heart,
              x + Math.sin(j * 40 + t * 4) * 37 - 8,
              y - 45 - ((phase * 135 + j * 39) % 145),
              17,
              15,
            )
      }
    })
    c.restore()
    this.surface.refresh()
  }
}
