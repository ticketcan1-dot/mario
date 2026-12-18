// Les indices suivent l’ordre des sprites et des plateformes de couleur.
export const duo = ['Dakiii', 'Stella'] as const
export const validPin = (pin: string) => /^[A-Z2-9]{6}$/.test(pin)

export function identities(avatar: number, host: boolean) {
  const local = host ? avatar : 1 - avatar
  return { name: duo[local], partner: duo[1 - local] }
}

export function inviteLink(href: string, pin: string) {
  if (!validPin(pin)) throw new Error('Code de partie invalide.')
  const link = new URL(href)
  link.search = '?salon=' + pin
  link.hash = ''
  return link.href
}
