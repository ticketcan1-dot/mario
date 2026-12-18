let ctx: AudioContext | undefined
export let muted = localStorage.getItem('mute') === 'yes'
export function unlock() {
  ctx ??= new AudioContext()
  if (!muted) void ctx.resume()
}
export function toggle() {
  muted = !muted
  localStorage.setItem('mute', muted ? 'yes' : 'no')
  if (muted) void ctx?.suspend()
  else unlock()
}
export function note(hz: number, duration = 0.19, volume = 0.05) {
  if (muted || !ctx || ctx.state !== 'running') return
  const osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    now = ctx.currentTime
  osc.type = 'triangle'
  osc.frequency.value = hz
  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(volume, now + 0.017)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start()
  osc.stop(now + duration)
}
let beat = 0
setInterval(() => {
  if (document.hidden) return
  const tune = [
    392, 494, 587, 740, 659, 0, 494, 0, 330, 392, 494, 587, 440, 0, 392, 0, 294,
    370, 440, 659, 587, 494, 440, 0, 262, 330, 392, 494, 587, 0, 392, 0,
  ]
  const hz = tune[beat++ % tune.length]
  if (hz) note(hz, 0.86, 0.021)
}, 365)
