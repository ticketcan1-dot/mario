import { duo, validPin } from '../duo'
import {
  createIcons,
  Volume2,
  VolumeX,
  CircleHelp,
  UsersRound,
  ArrowRight,
  Copy,
  Map,
  Smile,
  RotateCcw,
  LogOut,
  Lock,
  Star,
  X,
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
      ArrowRight,
      Copy,
      Map,
      Smile,
      RotateCcw,
      LogOut,
      Lock,
      Star,
      X,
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
export function home(go: (pin: string, skin: number) => Promise<void>) {
  const last =
    (online ? localStorage : sessionStorage).getItem('lastSalon') ?? ''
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
      `<h2>Comment jouer ?</h2><p>${online ? 'Choisis Dakiii ou Stella, puis copie le lien et envoie-le à ton duo.' : 'Mode local sans Supabase. Ouvre le lien dans un deuxième onglet de ce navigateur.'} Le lien ouvre la partie avec le personnage libre.</p><p><b>← → ou Q D</b> · Se déplacer<br><b>Espace, ↑ ou Z</b> · Sauter<br><b>F</b> · Interagir &nbsp; <b>E</b> · Émotes</p><p>Sur mobile, utilise le joystick et les boutons. Saute près de ton duo pour prendre de la hauteur. Pour chaque étoile, sautez ensemble juste dessous à moins de 0,32 s d’écart. Rejoignez le portail à deux.</p><p>Rouvre le lien dans le même navigateur pour retrouver ton personnage.</p>`,
    )
  el('home').innerHTML = `
 <div class="badge">${icon('users-round')}${online ? 'Coop en ligne' : 'Coop locale'}<span></span>2 joueurs</div>
 <div class="hero"><h1>Lumi<span>Duo</span></h1><div class="tag">Deux cœurs, une aventure</div></div>
 <div class="duo"><img src="${art[0]}" alt=""><img src="/coeur.svg" class="heart" alt=""><img src="${art[1]}" alt=""></div>
 <div class="petals">${Array.from({ length: 20 }, (_, i) => `<i style="left:${(i * 47) % 100}%;animation-delay:-${i * 1.77}s;animation-duration:${7 + (i % 6)}s"></i>`).join('')}</div>
 <section class="panel" aria-labelledby="title">
 <h2 id="title">Qui es-tu ?</h2>
 <p class="intro">Choisis ton personnage pour créer la partie.</p>
 <div class="choices">${duo.map((name, i) => `<button class="skin" aria-label="Jouer avec ${name}"><img src="${art[i]}" alt="">${name}<span>Jouer ${icon('arrow-right')}</span></button>`).join('')}</div>
 ${validPin(last) ? '<button id="resume">' + icon('rotate-ccw') + 'Reprendre la dernière partie</button>' : ''}
 <details><summary>J’ai un code</summary>
 <form class="join"><input aria-label="Code du salon" placeholder="Code à 6 caractères" id="code" maxlength="6" autocomplete="off" spellcheck="false"><button id="join">Rejoindre ${icon('arrow-right')}</button></form>
 </details>
 </section>
 <div id="connecting" class="panel" role="status" hidden><img src="/coeur.svg" alt=""><h2>Connexion…</h2></div>`
  const panel = document.querySelector<HTMLElement>('section.panel')!
  const code = el('code') as HTMLInputElement
  const connecting = el('connecting')
  const connect = async (pin: string, avatar = 0) => {
    if (!connecting.hidden) return
    if (pin && !validPin(pin)) return toast('Code de partie invalide.')
    panel.hidden = true
    connecting.hidden = false
    try {
      await go(pin, avatar)
    } catch (error) {
      connecting.hidden = true
      panel.hidden = false
      toast(
        error instanceof Error
          ? error.message
          : 'Connexion impossible. Réessaie.',
      )
    }
  }
  // Un lien d’invitation peut être ouvert sans clic. Les navigateurs
  // n’autorisent le son qu’au premier geste de la personne invitée.
  window.addEventListener('pointerdown', unlock, { once: true })
  window.addEventListener('keydown', unlock, { once: true })
  panel.querySelectorAll<HTMLButtonElement>('.skin').forEach((button, i) => {
    button.onclick = () => {
      note(440 + i * 190)
      void connect('', i)
    }
  })
  if (validPin(last)) el('resume').onclick = () => void connect(last)
  code.oninput = () =>
    (code.value = code.value.toUpperCase().replace(/[^A-Z2-9]/g, ''))
  document.querySelector('form.join')!.addEventListener('submit', (e) => {
    e.preventDefault()
    if (!validPin(code.value)) return toast('Entre les 6 caractères du salon.')
    void connect(code.value)
  })
  icons()
  if (room) {
    // La prélecture d'un lien ne doit pas réserver la seconde place.
    if ('prerendering' in document && document.prerendering) {
      document.addEventListener(
        'prerenderingchange',
        () => void connect(room),
        { once: true },
      )
    } else void connect(room)
  }
}
