import { inviteLink } from './duo'
import { art } from './ui/art'
import './ui/style.css'
import { home, el, toast, modal, dialog, btn, icon, icons } from './ui/home'
import { controls } from './ui/input'
import { enter, randomCode, online, type Packet } from './network/room'
import { levels, worlds } from './levels'
import {
  input,
  start,
  dt,
  tick,
  hints,
  close,
  type State,
} from './scenes/physics'
import { note } from './ui/sound'
const fmt = (n: number) =>
  Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0')
home(async (code, skin) => {
  const pin = code || randomCode()
  let peer = '',
    remote = input(),
    lastInput = 0,
    dirty = false
  let s: State = start(1, levels[1])
  let ready = false
  function receive(msg: Packet) {
    if (!ready) return
    if (host) {
      if (msg.input) {
        const k = msg.input
        remote = {
          move: Math.sign(Number(k.move) || 0),
          jump: !!k.jump || remote.jump,
          use: !!k.use || remote.use,
          emote: k.emote >= 0 ? k.emote : remote.emote,
        }
        lastInput = Date.now()
      }
      if (msg.choose !== undefined && peer) choose(msg.choose)
    } else if (msg.state && levels[msg.state.level]) {
      s = msg.state
      if (msg.scores) room.scores = msg.scores
      if (msg.unlocked) room.unlocked = msg.unlocked
    }
  }
  const { room, name, partner, send, save } = await enter(
    pin,
    !code,
    skin,
    receive,
    (n) => {
      peer = n
      remote = input()
    },
  )
  const { host, avatar } = room,
    me = host ? 0 : 1
  const storage = online ? localStorage : sessionStorage
  storage.setItem('lastSalon', pin)
  const portable = location.protocol === 'file:'
  const link = inviteLink(
    portable ? 'https://lumiduo.vercel.app/' : location.href,
    pin,
  )
  if (!portable) history.replaceState({}, '', link)
  const [{ default: Phaser }, { Valley }] = await Promise.all([
    import('phaser'),
    import('./scenes/Valley'),
  ])
  s = start(room.level, levels[room.level])
  const cacheKey = 'checkpoint:' + pin
  if (host) {
    const cached = JSON.parse(localStorage.getItem(cacheKey) ?? 'null')
    if (cached && cached.level === s.level && !cached.win) s = cached
  }
  el('home').hidden = true
  el('play').hidden = false
  el('hud').innerHTML =
    `<div class="chip" id="clock"></div><div class="chip" id="partner"></div><button class="chip" id="invite" title="Copier le lien" aria-label="Copier le lien">${icon('copy')}<span>Copier le lien</span></button>
 ${btn('map', 'Carte des mondes', 'map') + btn('restart', 'Recommencer', 'rotate-ccw') + btn('emote', 'Émotes (E)', 'smile') + btn('leave', 'Quitter le salon', 'log-out')}
 <div id="hint"></div><div id="wait">
 <div class="waiting-pair"><img src="${art[avatar ^ me]}" alt="${name}"><img src="/coeur.svg" alt=""><img src="${art[1 - (avatar ^ me)]}" alt="${partner}"></div>
 <h2>En attente de ${partner}…</h2>
 <p>${online ? 'Envoie ce lien à ' + partner + ' pour jouer ensemble.' : 'Ouvre le lien dans un deuxième onglet de ce navigateur.'}</p>
 <button class="primary" id="copy">${icon('copy')}Copier le lien</button>
 <small>Code du salon <strong>${pin}</strong></small>
 </div><div id="result" hidden></div>`
  el('invite').onclick = el('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(link)
      toast('Lien copié !')
    } catch {
      prompt('Lien à partager', link)
    }
  }
  el('leave').onclick = () => {
    location.replace(location.href.split('?')[0])
  }
  const read = controls(() => close(s.players[0], s.players[1]))
  function map() {
    modal(
      `<div id="levels"><h2>Carte des mondes</h2>${worlds
        .map(
          (title, i) =>
            `<h3>${i + 1} · ${title}</h3><div class="grid">${levels
              .slice(1 + i * 5, 6 + i * 5)
              .map((level, j) => {
                const n = 1 + i * 5 + j,
                  score = room.scores[n]
                return `<button data-stage="${n}" class="${s.level === n ? 'current' : ''}" title="${level.title}" ${n > room.unlocked ? 'disabled' : ''}>${n > room.unlocked ? icon('lock') : n}${score ? '<small>' + (score.star ? '★ ' : '✓ ') + fmt(score.seconds) + '</small>' : ''}</button>`
              })
              .join('')}</div>`,
        )
        .join(
          '',
        )}<button id="hub" data-stage="0">${icon('house')}Le refuge</button></div>`,
    )
    dialog
      .querySelectorAll<HTMLButtonElement>('[data-stage]')
      .forEach((b) => (b.onclick = () => choose(Number(b.dataset.stage))))
  }
  el('map').onclick = map
  el('restart').onclick = () => choose(s.level)
  let saves = Promise.resolve()
  function persist() {
    if (!host || !s.level) return
    const copy = structuredClone(s)
    saves = saves.then(async () => {
      for (let i = 0; i < 3; i++)
        try {
          await save(copy)
          return
        } catch {
          await new Promise((r) => setTimeout(r, 1500))
        }
      toast('Sauvegarde distante indisponible.')
    })
  }
  function choose(n: number) {
    if (!Number.isInteger(n) || n < 0 || !levels[n] || n > room.unlocked) return
    dialog.close()
    if (!peer) return toast('Attends ton duo.')
    if (!host) {
      send({ choose: n })
      return
    }
    s = start(n, levels[n])
    remote = input()
    dirty = true
    if (n) {
      room.level = n
      persist()
    }
  }
  window.addEventListener('pagehide', () => {
    if (host && !s.win) localStorage.setItem(cacheKey, JSON.stringify(s))
  })
  let lastDisplay = '',
    lastHint = '',
    lastClock = '',
    lastPeer = '-',
    previous = s
  function render() {
    const display = s.level + '-' + s.win + '-' + s.star
    if (display !== lastDisplay) {
      const result = el('result')
      result.hidden = !s.win
      if (s.win) {
        if (dialog.open) dialog.close()
        note(784, 0.5)
        const final = s.level === levels.length - 1,
          hub = s.level % 5 === 0
        result.innerHTML = `<h2>${final ? 'Aventure terminée !' : 'Bien joué, duo !'}</h2><p>${s.star ? '★ Étoile gagnée' : '☆ Étoile à retrouver'} · ${fmt(s.time)}</p><button class="primary" id="next">${hub ? 'Retour au refuge' : 'Niveau suivant'}</button><button id="again">Rejouer</button>`
        el('next').onclick = () => choose(hub ? 0 : s.level + 1)
        el('again').onclick = () => choose(s.level)
      }
      lastDisplay = display
    }
    if (peer !== lastPeer) {
      el('play').classList.toggle('waiting', !peer)
      if (!peer && host && !s.win)
        localStorage.setItem(cacheKey, JSON.stringify(s))
      el('partner').textContent = peer || 'En attente'
      el('partner').classList.toggle('live', !!peer)
      el('wait').hidden = !!peer
      lastPeer = peer
    }
    const clock = s.level
      ? `${s.level} · ${levels[s.level].title}  ${s.star ? '★' : '☆'}  ${fmt(s.time)}`
      : 'Le refuge'
    if (clock !== lastClock) {
      el('clock').textContent = clock
      lastClock = clock
    }
    const current = s.steps.find((m) => !m.done)
    const hint =
      current?.kind === 'carry' && current.active
        ? 'Marchez ensemble vers la droite.'
        : !s.level
          ? 'F · Carte des mondes'
          : current
            ? hints[current.kind]
            : s.star
              ? 'Rejoignez le portail à deux.'
              : 'Sautez ensemble sous l’étoile, puis rejoignez le portail.'
    if (hint !== lastHint) {
      el('hint').innerHTML =
        hint +
        '<small>← → ou Q D · Marcher 　 Espace · Sauter 　 F · Interagir 　 E · Émotes</small>'
      lastHint = hint
    }
    if (
      previous.level === s.level &&
      previous.players[me].lastJump !== s.players[me].lastJump
    )
      note(495)
    if (!previous.star && s.star) note(980, 0.42)
    previous = structuredClone(s)
  }
  // L’hôte diffuse des instantanés. Les impulsions partent immédiatement.
  let acc = 0,
    since = 0,
    lastMove = 0,
    checkpoint = 0
  function frame(delta: number) {
    acc += Math.min(0.1, delta / 1000)
    since += delta
    checkpoint += delta
    if (!peer) {
      read()
      acc = 0
      render()
      return
    }
    if (!host) {
      const k = read()
      if (!s.level && k.use) map()
      if (
        k.move !== lastMove ||
        k.jump ||
        k.use ||
        k.emote >= 0 ||
        since > 210
      ) {
        send({ input: k })
        since = 0
        lastMove = k.move
      }
      acc = 0
    } else {
      while (acc >= dt && !s.win) {
        const k = read()
        if (!s.level && k.use) map()
        if (Date.now() - lastInput > 500) remote.move = 0
        tick(s, levels[s.level], [k, remote], avatar)
        remote = { ...input(), move: remote.move }
        acc -= dt
        if (s.win) {
          const prev = room.scores[s.level]
          room.scores[s.level] = {
            seconds: Math.min(prev?.seconds ?? Infinity, s.time),
            star: s.star || !!prev?.star,
          }
          room.level = Math.min(levels.length - 1, s.level + 1)
          room.unlocked = Math.max(room.unlocked, room.level)
          dirty = true
          persist()
        }
      }
      if (s.win) acc = 0
      if (since > (s.win ? 600 : 66) || dirty) {
        send({ state: s, unlocked: room.unlocked, scores: room.scores })
        since = 0
        dirty = false
      }
      if (checkpoint > 800) {
        localStorage.setItem(cacheKey, JSON.stringify(s))
        checkpoint = 0
      }
    }
    render()
  }
  ready = true
  icons()
  render()
  new Phaser.Game({
    type: Phaser.CANVAS,
    width: 1100,
    height: 600,
    parent: 'game',
    pixelArt: true,
    banner: false,
    audio: { noAudio: true },
    scene: new Valley(
      () => ({ s, me, avatar, names: host ? [name, peer] : [peer, name] }),
      frame,
    ),
  })
})
