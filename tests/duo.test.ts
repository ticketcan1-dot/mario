import test from 'node:test'
import assert from 'node:assert/strict'
import { identities, inviteLink, validPin } from '../src/duo'

test('La place invitée est toujours complémentaire, même en revenant', () => {
  for (const avatar of [0, 1]) {
    const host = identities(avatar, true)
    const guest = identities(avatar, false)
    assert.equal(host.name, avatar === 0 ? 'Dakiii' : 'Stella')
    assert.equal(guest.name, host.partner)
    assert.equal(host.name, guest.partner)
    assert.notEqual(guest.name, host.name)
  }
})
test('Le lien ne partage que le code et fonctionne pour les anciens salons', () => {
  const url = inviteLink(
    'https://jeu.test/?salon=OLD123&tracking=id#prive',
    'V7M2KL',
  )
  assert.equal(url, 'https://jeu.test/?salon=V7M2KL')
  assert.ok(validPin(new URL(url).searchParams.get('salon')!))
  for (const pin of ['123', 'AAAAA1', 'ABCDEF7', 'X"<>9Z'])
    assert.throws(() => inviteLink(url, pin))
})
