import {
  createIcons,
  Volume2,
  VolumeX,
  CircleHelp,
  UsersRound,
  UserRound,
  Plus,
  ArrowRight,
  Copy,
  Check,
  Map,
  Smile,
  RotateCcw,
  LogOut,
  Lock,
  Star,
  X,
  Gamepad2,
  ArrowBigUp,
  Hand,
  House,
} from 'lucide'
import { art } from './art'
import { online } from '../network/room'
import { muted, toggle, note, unlock } from './sound'
export const el = (id: string) => document.getElementById(id)!
export const icon = (name: string) => `<i data-lucide="${name}"></i>`
export function icons() {
  createIcons({
    icons: {
      Volume2,
      VolumeX,
      CircleHelp,
      UsersRound,
      UserRound,
      Plus,
      ArrowRight,
      Copy,
      Check,
      Map,
      Smile,
      RotateCcw,
      LogOut,
      Lock,
      Star,
      X,
      Gamepad2,
      ArrowBigUp,
      Hand,
      House,
    },
  })
}
export const btn = (id: string, title: string, img: string) =>
  `<button id="${id}" title="${title}" aria-label="${title}" class="square">${icon(img)}</button>`
let timeout = 0
export function toast(message: string) {
  const t = el('toast')
  t.textContent = message
  t.hidden = false
  clearTimeout(timeout)
  timeout = window.setTimeout(() => (t.hidden = true), 3200)
}
export const dialog = document.querySelector('dialog')!
export function modal(body: string) {
  dialog.innerHTML = btn('close', 'Fermer', 'x') + body
  el('close').onclick = () => dialog.close()
  icons()
  dialog.showModal()
}
export function home(
  go: (pin: string, name: string, skin: number) => Promise<void>,
) {
  let skin = 0
  const room =
    new URLSearchParams(location.search).get('salon')?.toUpperCase() ?? ''
  el('tools').innerHTML =
    btn('sound', 'Couper le son', muted ? 'volume-x' : 'volume-2') +
    btn('help', 'Comment jouer ?', 'circle-help')
  el('sound').onclick = () => {
    toggle()
    el('sound').innerHTML = icon(muted ? 'volume-x' : 'volume-2')
    el('sound').title = muted ? 'Activer le son' : 'Couper le son'
    el('sound').setAttribute('aria-label', el('sound').title)
    icons()
    note(550)
  }
  el('sound').title = muted ? 'Activer le son' : 'Couper le son'
  el('sound').setAttribute('aria-label', el('sound').title)
  el('help').onclick = () =>
    modal(
      `<h2>Comment jouer ?</h2><p>${online ? 'Crée une partie et partage le lien ou le code avec ton duo.' : 'Mode local sans Supabase. Ouvre le lien dans un deuxième onglet de ce navigateur.'} Chacun contrôle un personnage. Si vous choisissez le même, le second reçoit son compagnon.</p><p><b>← → ou Q D</b> · Se déplacer<br><b>Espace, ↑ ou Z</b> · Sauter<br><b>F</b> · Interagir &nbsp; <b>E</b> · Émotes</p><p>Sur mobile, utilise le joystick et les boutons. Saute près de ton duo pour prendre de la hauteur. Pour chaque étoile, sautez ensemble juste dessous à moins de 0,32 s d’écart. Rejoignez le portail à deux.</p><p>Reviens avec le même code dans le même navigateur pour reprendre la partie.</p>`,
    )
  el('home').innerHTML = `
 <div class="badge">${icon('users-round')}${online ? 'Coop en ligne' : 'Coop locale'}<span></span>2 joueurs</div>
 <div class="hero"><h1>Lumi<span>Duo</span></h1><div class="tag">Deux cœurs, une aventure</div></div>
 <div class="duo"><img src="${art[0]}" alt=""><img src="/coeur.svg" class="heart" alt=""><img src="${art[1]}" alt=""></div>
 <div class="petals">${Array.from({ length: 20 }, (_, i) => `<i style="left:${(i * 47) % 100}%;animation-delay:-${i * 1.77}s;animation-duration:${7 + (i % 6)}s"></i>`).join('')}</div>
 <form class="panel">
 <h2>${room ? 'Rejoins ton duo' : 'Jouer à deux'}</h2>
 <label for="pseudo">Ton pseudo</label><div class="field">${icon('user-round')}<input id="pseudo" maxlength="14" placeholder="Entre ton pseudo" autocomplete="nickname" required></div>
 <div class="label">Ton personnage</div>
 <div class="choices">${['Moka', 'Néa'].map((n, i) => `<button type="button" class="skin" aria-pressed="${!i}"><img src="${art[i]}" alt="">${n}<span>${icon('check')}</span></button>`).join('')}</div>
 <button class="primary" id="create">${icon('plus')}Créer une partie</button>
 <div class="or">ou</div>
 <div class="join"><input aria-label="Code du salon" placeholder="Code à 6 caractères" id="code" maxlength="6" autocomplete="off" spellcheck="false"><button id="join">Rejoindre ${icon('arrow-right')}</button></div>
 </form>`
  const pseudo = el('pseudo') as HTMLInputElement,
    code = el('code') as HTMLInputElement
  if (room) {
    el('create').hidden = true
    document.querySelector<HTMLElement>('.or')!.hidden = true
    document.querySelector<HTMLElement>('.join')!.style.marginTop = '25px'
  }
  code.value = room.slice(0, 6)
  pseudo.value = localStorage.getItem('nickname') ?? ''
  code.oninput = () =>
    (code.value = code.value.toUpperCase().replace(/[^A-Z2-9]/g, ''))
  document.querySelectorAll<HTMLButtonElement>('.skin').forEach(
    (b, i) =>
      (b.onclick = () => {
        unlock()
        note(440 + i * 190)
        skin = i
        document
          .querySelectorAll('.skin')
          .forEach((v, j) => v.setAttribute('aria-pressed', String(j === i)))
      }),
  )
  const form = document.querySelector('form')!
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (form.ariaBusy === 'true') return
    const pin = code.value.trim(),
      name = pseudo.value.trim()
    if (!name) return toast('Choisis un pseudo.')
    const join =
      !!room ||
      e.submitter?.id === 'join' ||
      (!!pin && e.submitter?.id !== 'create')
    if (join && pin.length !== 6)
      return toast('Entre les 6 caractères du salon.')
    form.ariaBusy = 'true'
    unlock()
    note(660)
    try {
      await go(join ? pin : '', name, skin)
    } catch (err) {
      toast(
        err instanceof Error ? err.message : 'Connexion impossible. Réessaie.',
      )
    } finally {
      form.ariaBusy = 'false'
    }
  }
  form.onkeydown = (e) => {
    if (
      e.key === 'Enter' &&
      code.value &&
      e.target instanceof HTMLInputElement
    ) {
      e.preventDefault()
      el('join').click()
    }
  }
  icons()
}
