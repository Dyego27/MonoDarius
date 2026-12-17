import { createContext, useContext, useState } from 'react'
import {
  Crosshair,
  Zap,
  Route,
  Swords,
  Waves,
  ShoppingBag,
  Aperture,
  Flame,
  Footprints,
} from 'lucide-react'
import { cdn, type Catalog } from './domain'

export const CatalogContext = createContext<Catalog | null>(null)
export function useCodex() {
  return useContext(CatalogContext)!
}
const localIcons = new Set(
  'Vayne Darius DrMundo Gangplank Olaf Aatrox Ahri Akali Akshan Alistar Ambessa Viktor Nautilus Senna Rengar Fiora Jax Sett Varus'.split(
    ' ',
  ),
)
export function Portrait({ id }: { id: string }) {
  const [missing, setMissing] = useState<string>()
  if (missing === id) return <span className="portrait initials">{id.slice(0, 2)}</span>
  return (
    <img
      className="portrait"
      alt=""
      loading="lazy"
      src={localIcons.has(id) ? '/art/' + id + '.png' : cdn + '16.24.1/img/champion/' + id + '.png'}
      onError={() => setMissing(id)}
    />
  )
}
export const topics = {
  LANE: ['Fase de rotas', Crosshair],
  SPELLS: ['Feitiços', Zap],
  MACRO: ['Macro', Route],
  ITEMS: ['Itens', ShoppingBag],
  RUNES: ['Runas', Aperture],
  WAVE: ['Controle de wave', Waves],
  SKILLS: ['Execução', Swords],
} as const
export function SpellPair({ spell }: { spell: string }) {
  const ignite = spell === 'Ignite'
  const Second = ignite ? Flame : Footprints
  return (
    <span className="spell-pair">
      <span><Zap size={16} fill="currentColor" />Flash</span>
      <i>+</i>
      <span className={ignite ? 'ignite' : 'ghost'}><Second size={17}/>{spell}</span>
    </span>
  )
}
export function Equipment({ items, runes }: { items: string[]; runes: string[] }) {
  const data = useCodex()
  return (
    <>
      {items.length > 0 && (
        <div className="gear flex flex-wrap gap-2">
          {items.map((x) => {
            const item = data.items[x]
            return (
              <span key={x}>
                {item.icon && (
                  <img
                    src={cdn + '16.24.1/img/item/' + item.icon + '.png'}
                    alt=""
                    onError={(e) => {
                      e.currentTarget.hidden = true
                    }}
                  />
                )}
                {item.name}
              </span>
            )
          })}
        </div>
      )}
      {[...new Set(runes.map((id) => data.runes[id].tree))].map((tree) => (
        <div key={tree} className="runes">
          <b>{tree}</b>{' '}
          {runes
            .map((id) => data.runes[id])
            .filter((r) => r.tree === tree)
            .map((r) => r.name)
            .join(' · ')}
        </div>
      ))}
    </>
  )
}
export function Tactic({
  id,
  hideEquipment = false,
}: {
  id: string
  hideEquipment?: boolean
}) {
  const note = useCodex().notes[id]
  const [label, Icon] = topics[note.topic]
  return (
    <article className={'tactic ' + note.topic}>
      <span className="tactic-icon">
        <Icon size={20} />
      </span>
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="micro">{label}</span>
        </div>
        <h3>{note.title}</h3>
        <p>{note.body}</p>
        {!hideEquipment && <Equipment items={note.items} runes={note.runes} />}
      </div>
    </article>
  )
}
