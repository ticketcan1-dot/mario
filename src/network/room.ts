import { identities } from '../duo'
import { createClient } from '@supabase/supabase-js'
import type { State, Input } from '../scenes/physics'
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_ANON_KEY
const db =
  url && key
    ? createClient(url, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      })
    : null
export const online = !!db
export type Scores = Record<number, { star: boolean; seconds: number }>
type Room = {
  avatar: number
  host: boolean
  topic: string
  level: number
  unlocked: number
  scores: Scores
}
export type Packet = {
  state?: State
  input?: Input
  choose?: number
  scores?: Scores
  unlocked?: number
  name?: string
  bye?: boolean
  host?: boolean
}
export const randomCode = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (v) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v % 32],
  ).join('')
const token = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('')

export async function enter(
  pin: string,
  creating: boolean,
  skin: number,
  receive: (packet: Packet) => void,
  status: (partner: string) => void,
) {
  const id = 'lumi:' + pin
  const storage = db ? localStorage : sessionStorage
  const secret = storage.getItem(id) ?? token()
  let room: Room
  if (db) {
    const { data, error } = await db.rpc('lumiduo_enter', {
      pin,
      secret,
      creating,
      skin,
    })
    if (error) throw new Error(error.message)
    room = data
  } else {
    const data = JSON.parse(localStorage.getItem('demo' + pin) ?? 'null')
    if (creating && data) throw Error('Code déjà utilisé')
    if (!creating && !data)
      throw Error(
        'Salon local introuvable. Utilise deux onglets du même navigateur.',
      )
    const local = data ?? {
      owner: secret,
      avatar: skin,
      level: 1,
      unlocked: 1,
      scores: {},
      topic: pin,
    }
    if (local.owner !== secret) {
      if (local.guest && local.guest !== secret) throw Error('Salon complet')
      local.guest = secret
    }
    localStorage.setItem('demo' + pin, JSON.stringify(local))
    room = { ...local, host: secret === local.owner }
  }
  storage.setItem(id, secret)
  const host = room.host,
    topic = 'lumiduo:' + room.topic
  // Le serveur fixe le rôle, y compris au retour avec un ancien lien.
  const { name, partner } = identities(room.avatar, host)
  const presence = { host, name }
  let last = 0,
    peer = '',
    connected = false
  function update(value: string) {
    if (peer !== value) {
      peer = value
      status(peer)
    }
  }
  function handle(p: Packet) {
    if (p.host !== !host) return
    last = Date.now()
    if (p.bye) {
      last = 0
      update('')
      return
    }
    update(partner)
    receive(p)
  }
  const bc = db ? null : new BroadcastChannel(topic)
  const channel = db?.channel(topic, {
    config: { presence: { key: host ? 'host' : 'guest' } },
  })
  if (bc) {
    bc.onmessage = (e) => handle(e.data)
    connected = true
  }
  if (channel) {
    channel
      .on('broadcast', { event: 'game' }, (e) => handle(e.payload))
      .on('presence', { event: 'sync' }, () => {
        const other =
          channel.presenceState<typeof presence>()[host ? 'guest' : 'host']?.[0]
        if (!other) update('')
        else if (Date.now() - last < 4000) update(partner)
      })
      .subscribe(async (state) => {
        connected = state === 'SUBSCRIBED'
        if (connected) {
          await channel.track(presence)
          send({})
        } else update('')
      })
  }
  function send(p: Packet) {
    if (!connected) return
    const payload = { ...p, ...presence }
    bc?.postMessage(payload)
    void channel?.send({ type: 'broadcast', event: 'game', payload })
  }
  const beat = setInterval(() => {
    if (Date.now() - last > 4200) update('')
    send({})
  }, 1000)
  send({})
  window.addEventListener('pagehide', () => send({ bye: true }))
  async function save(s: State) {
    if (!host || !s.level) return
    if (db) {
      const { error } = await db.rpc('lumiduo_save', {
        pin,
        secret,
        stage_id: s.level,
        won: s.win,
        bonus: s.star,
        duration: s.time,
      })
      if (error) throw error
    } else {
      const data = JSON.parse(localStorage.getItem('demo' + pin)!)
      Object.assign(data, {
        scores: room.scores,
        unlocked: room.unlocked,
        level: room.level,
      })
      localStorage.setItem('demo' + pin, JSON.stringify(data))
    }
  }
  return {
    room,
    name,
    partner,
    send,
    save,
    close() {
      clearInterval(beat)
      send({ bye: true })
      bc?.close()
      if (channel) void db?.removeChannel(channel)
    },
  }
}
