export const levels = {
  FACIL: 'Fácil',
  TRANQUILA: 'Tranquila',
  SKILL: 'Equilibrada',
  DIFICIL: 'Difícil',
  MUITO_DIFICIL: 'Muito difícil',
}
export type Difficulty = keyof typeof levels
export type Champion = { id: string; name: string }
export type Source = {
  id: string
  name: string
  title: string
  date: string | null
  patch: string | null
  type: 'captions' | 'description' | 'both'
}
export type Note = {
  id: string
  topic: 'LANE' | 'SPELLS' | 'ITEMS' | 'RUNES' | 'MACRO' | 'SKILLS' | 'WAVE'
  title: string
  body: string
  ref: { source: string; seconds: number | null }
  items: string[]
  runes: string[]
}
export type Matchup = {
  champion: string
  difficulty: Difficulty | null
  verdict: string
  spell: 'Ignite' | 'Ghost'
  spellReason: string
  verdictNote: string
  notes: string[]
  skillOrder: string[]
}
export type Catalog = {
  champions: Champion[]
  matchups: Record<string, Matchup>
  sources: Record<string, Source>
  notes: Record<string, Note>
  items: Record<string, { id: string; name: string; icon: number | null }>
  runes: Record<string, { name: string; tree: string }>
}
export type Draft = { allies: string[]; enemies: string[] }
export type Plan = {
  strategy: string
  reason: string
  laneSpell: string
  spell: string
  spellReason: string
  ranged: string[]
  lane: string
  opening: string
  fight: string
  objective: string
  danger: string
}
export type Analysis = {
  plan: Plan
  complete: boolean
  picked: number
  lane: string[]
  adaptations: string[]
  macro: string[]
  equipment: string[]
  runes: string[]
  availableCores: string[]
}
export const initDraft = (lane = 'Vayne'): Draft => ({
  allies: Array(4).fill(''),
  enemies: [lane, '', '', '', ''],
})
export function withOpponent(previous: Draft, lane: string): Draft {
  const clear = (id: string) => (id === lane ? '' : id)
  return { allies: previous.allies.map(clear), enemies: [lane, ...previous.enemies.slice(1).map(clear)] }
}
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
const aliases: Record<string,string> = {
  Gangplank: 'gp', Mordekaiser: 'morde', DrMundo: 'mundo', MonkeyKing: 'wukong',
  TwistedFate: 'tf', MissFortune: 'mf', Chogath: 'cho', JarvanIV: 'j4', AurelionSol: 'asol',
}
export function searchChampions(champions: Champion[], q: string) {
  const query = normalize(q)
  if (!query) return champions
  const rank = (champ: Champion) => {
    const terms = [normalize(champ.name), normalize(champ.id), aliases[champ.id] ?? '']
    if (terms.includes(query)) return 0
    if (terms.some(s => s.startsWith(query))) return 1
    return terms.some(s => s.includes(query)) ? 2 : 3
  }
  return champions.map(c => ({ c, rank: rank(c) })).filter(r => r.rank < 3)
    .sort((a, b) => a.rank - b.rank).map(r => r.c)
}
export const cdn = 'https://ddragon.leagueoflegends.com/cdn/'
export async function request<T>(path: string, signal: AbortSignal, body?: object): Promise<T> {
  const response = await fetch('/api/' + path, {
    signal,
    ...(body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : {}),
  })
  if (!response.ok) throw Error('API ' + response.status)
  return response.json()
}
