import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  start,
  input,
  action,
  tick,
  exitX,
  type Input,
} from '../src/scenes/physics'
import type { Level } from '../src/levels'

const level = (n: number): Level =>
  JSON.parse(
    readFileSync('src/levels/' + String(n).padStart(2, '0') + '.json', 'utf8'),
  )
// Aucun changement de position forcé. Deux contrôleurs rejoignent chaque
// objectif par les mêmes entrées que le clavier.
for (let n = 1; n <= 20; n++)
  test('Parcours ' + n + ' avec son étoile', () => {
    const def = level(n)
    for (const avatar of [0, 1]) {
      const s = start(n, def)
      const [p, q] = s.players
      const frame = (a: Partial<Input> = {}, b: Partial<Input> = {}) =>
        tick(
          s,
          def,
          [
            { ...input(), ...a },
            { ...input(), ...b },
          ],
          avatar,
        )
      const rest = (t = 80) => {
        for (let i = 0; i < t; i++) frame()
      }
      function walk(a: number, b: number, limit = 450) {
        for (let f = 0; f < limit; f++) {
          const dir = (x: number) => (Math.abs(x) < 3 ? 0 : Math.sign(x))
          const m = dir(a - p.x),
            j = dir(b - q.x)
          if (s.win || (!m && !j)) return
          frame({ move: m }, { move: j })
        }
        assert.fail(
          'Cible inaccessible ' + JSON.stringify([a, b, p.x, p.y, q.x, q.y]),
        )
      }
      for (const m of s.steps) {
        const x = m.x
        switch (m.kind) {
          case 'plate':
            walk(x + 307, x + 485)
            walk(x + 307, x + 605)
            break
          case 'lever':
            walk(x + 190, x + 490)
            frame({ use: true }, { use: true })
            break
          case 'boost':
            walk(x + 325, x + 369)
            frame({ jump: true })
            break
          case 'light':
            walk(x + 115, x + 140)
            walk(x + 490, x + 515)
            break
          case 'color':
            walk(x + 156, x + 180)
            frame({ jump: true }, { jump: true })
            walk(x + 266, x + 272)
            rest()
            assert.equal(p.y, avatar === 0 ? 385 : 407)
            assert.equal(q.y, avatar === 0 ? 407 : 385)
            frame({ jump: true }, { jump: true })
            walk(x + 380, x + 400)
            rest()
            walk(x + 495, x + 519)
            break
          case 'carry':
            walk(x + 213, x + 310)
            frame({ use: true }, { use: true })
            for (let i = 0; i < 94; i++) frame({ move: 1 }, { move: 1 })
            break
          case 'lift':
            walk(x + 300, x + 360)
            break
          case 'scale':
            walk(x + 217, x + 434)
            frame({}, { jump: true })
            rest()
            frame({ jump: true })
            break
          case 'bond':
            walk(x + 190, x + 470)
            for (let i = 0; i < 35; i++) frame({ move: -1 }, { move: 1 })
            break
        }
        rest(150)
        assert.ok(m.done, JSON.stringify({ kind: m.kind, p, q, m }))
      }
      walk(def.star - 21, def.star + 21)
      frame({ jump: true }, { jump: true })
      rest()
      assert.ok(s.star)
      walk(exitX(s), exitX(s) - 25)
      assert.ok(s.win)
      assert.equal(s.falls, 0)
    }
  })
test('Les deux joueurs doivent franchir la sortie', () => {
  const d = level(1),
    s = start(1, d)
  for (let i = 0; i < 350; i++) tick(s, d, [{ ...input(), move: 1 }, input()])
  assert.equal(s.steps[0].done, false)
  assert.equal(s.win, false)
  assert.equal(s.star, false)
})
test('Les leviers expirent et ne peuvent être activés par une seule personne', () => {
  const d = level(3),
    s = start(3, d)
  const press = { ...input(), use: true }
  s.players[0].x = 190
  s.players[1].x = 490
  tick(s, d, [press, input()])
  for (let i = 0; i < 61; i++) tick(s, d, [input(), input()])
  tick(s, d, [input(), press])
  assert.ok(!s.steps[0].done)
  s.players[1].x = 190
  tick(s, d, [input(), press])
  assert.ok(!s.steps[0].done)
})
test('Les émotes partagées imposent la proximité', () => {
  const s = start(1, level(1))
  s.players[1].x = 450
  action(s, 0, 0)
  assert.equal(s.players[0].emote, -1)
  s.players[1].x = 125
  action(s, 0, 5)
  assert.equal(s.players[1].emote, 5)
})
