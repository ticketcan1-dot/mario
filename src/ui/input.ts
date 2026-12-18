import { input, emotes, pairs } from '../scenes/physics'
import { btn, el, icons, toast, dialog } from './home'
const names = ['Câlin', 'Bisou', 'Coucou', 'Cœur', 'Danse', 'High five', 'Rire']
export function controls(near: () => boolean) {
  const held = new Set<string>()
  let now = input(),
    stick = 0
  const touch = el('touch')
  touch.innerHTML =
    '<div id="pad"><i></i></div>' +
    btn('te', 'Émotes', 'smile') +
    btn('use', 'Interagir', 'hand') +
    btn('jump', 'Sauter', 'arrow-big-up')
  const wheel = document.createElement('div')
  wheel.id = 'wheel'
  wheel.hidden = true
  el('play').append(wheel)
  wheel.innerHTML =
    '<span>Émotes</span>' +
    emotes
      .map((e, i) => {
        const a = (2 * Math.PI * i) / 7
        return `<button style="left:${130 + 92 * Math.sin(a)}px;top:${130 - 92 * Math.cos(a)}px" title="${names[i]}" aria-label="${names[i]}">${e}</button>`
      })
      .join('')
  wheel.querySelectorAll('button').forEach(
    (b, i) =>
      (b.onclick = () => {
        wheel.hidden = true
        if (pairs.includes(i) && !near())
          return toast('Rapproche-toi de ton duo !')
        now.emote = i
      }),
  )
  const toggle = () => (wheel.hidden = !wheel.hidden)
  el('emote').onclick = el('te').onclick = toggle
  el('jump').onpointerdown = () => (now.jump = true)
  el('use').onpointerdown = () => (now.use = true)
  const pad = el('pad'),
    thumb = pad.firstElementChild as HTMLElement
  function move(e: PointerEvent) {
    if (!pad.hasPointerCapture(e.pointerId)) return
    const r = pad.getBoundingClientRect()
    const x = Math.max(-29, Math.min(29, e.clientX - r.left - r.width / 2))
    thumb.style.transform = 'translateX(' + x + 'px)'
    stick = Math.abs(x) < 6 ? 0 : Math.sign(x)
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    move(e)
  }
  pad.onpointermove = move
  pad.onlostpointercapture = () => {
    stick = 0
    thumb.style.transform = ''
  }
  window.onkeydown = (e) => {
    if (dialog.open) return
    const k = e.key.toLowerCase()
    if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k))
      e.preventDefault()
    if (e.repeat) return
    held.add(k)
    if ([' ', 'arrowup', 'z', 'w'].includes(k)) now.jump = true
    if (k === 'f') now.use = true
    if (k === 'e') toggle()
    if (k === 'escape') wheel.hidden = true
  }
  window.onkeyup = (e) => held.delete(e.key.toLowerCase())
  window.onblur = () => {
    held.clear()
    stick = 0
    now = input()
  }
  icons()
  return () => {
    const left = held.has('q') || held.has('a') || held.has('arrowleft'),
      right = held.has('d') || held.has('arrowright')
    const out = { ...now, move: stick || Number(right) - Number(left) }
    now = input()
    return dialog.open ? input() : out
  }
}
