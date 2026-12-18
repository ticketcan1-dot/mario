export type Kind =
  | 'plate'
  | 'boost'
  | 'lever'
  | 'color'
  | 'light'
  | 'carry'
  | 'scale'
  | 'lift'
  | 'bond'
export interface Level {
  title: string
  world: number
  route: Kind[]
  star: number
}
const files = import.meta.glob<Level>('./[0-9]*.json', {
  eager: true,
  import: 'default',
})
export const levels: Level[] = [
  { title: 'Le refuge', world: 0, route: [], star: -1 },
  ...Object.keys(files)
    .sort()
    .map((k) => files[k]),
]
export const worlds = [
  'Vallée des pétales',
  'Grottes opalines',
  'Archipel céleste',
  'Palais des astres',
]
