import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Star, Swords, Users } from 'lucide-react'
import { type Catalog, type Draft, initDraft, withOpponent } from './domain'
import { CatalogContext } from './shared'
import { Guide, Sidebar } from './Guide'
import { DraftPage } from './Draft'
import catalogData from '../../backend/src/main/resources/codex.json'
import './style.css'
import './builds.css'

const tabs = [
  ['matchups', 'Matchups', Swords],
  ['draft', 'Draft 5v5', Users],
] as const
type Tab = (typeof tabs)[number][0]
const route = (): Tab => tabs.find((t) => t[0] === location.hash.slice(1))?.[0] || 'matchups'
const narrow = () => window.matchMedia('(max-width: 800px)').matches
function App({ data }: { data: Catalog }) {
  const [tab, setTab] = useState(route)
  const [beforeDemo, setBeforeDemo] = useState<Draft>()
  const requestedLane = () => {
    const id = /^#matchups\/([A-Za-z0-9]+)$/.exec(location.hash)?.[1]
    return id && id!=='Darius' && data.champions.some(c=>c.id===id) ? id : undefined
  }
  const [draft, setDraft] = useState(() => {
    try {
      const parsed = JSON.parse(sessionStorage.getItem('monoDraft') || 'null') as Draft | null
      const ids = new Set(data.champions.map(c => c.id))
      if (Array.isArray(parsed?.allies) && Array.isArray(parsed.enemies) &&
          parsed.allies.length === 4 && parsed.enemies.length === 5 && parsed.enemies[0]) {
        const picked = ['Darius', ...parsed.allies, ...parsed.enemies].filter(id => id !== '')
        if (picked.every(id => ids.has(id)) && new Set(picked).size === picked.length) return withOpponent(parsed, requestedLane() ?? parsed.enemies[0])
      }
    } catch { /* Storage may be unavailable. */ }
    return initDraft(requestedLane())
  })
  useEffect(() => {
    try { sessionStorage.setItem('monoDraft', JSON.stringify(beforeDemo ?? draft)) } catch { /* Private browsing */ }
  }, [draft, beforeDemo])
  const [expanded, setExpanded] = useState(false)
  const [onlyFav, setOnlyFav] = useState(false)
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('favorites') || '[]')
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })
  const id = draft.enemies[0]
  const champ = data.champions.find((c) => c.id === id)!
  const saved = favorites.includes(id)
  function navigate(next: Tab, lane = id) {
    location.hash = next==='matchups' ? 'matchups/'+lane : next
    setTab(next)
    setExpanded(false)
    window.scrollTo(0, 0)
  }
  function choose(next: string) {
    setBeforeDemo(undefined)
    setDraft(withOpponent(beforeDemo ?? draft, next))
    navigate('matchups',next)
  }
  function toggleFavorite() {
    const values = saved ? favorites.filter((f) => f !== id) : [...favorites, id]
    setFavorites(values)
    try { localStorage.setItem('favorites', JSON.stringify(values)) } catch { /* Session only */ }
  }
  useEffect(() => {
    function hash() {
      const lane = requestedLane()
      if (lane) setDraft(old=>old.enemies[0]===lane ? old : withOpponent(old,lane))
      setTab(route())
      if (route() !== 'matchups') setExpanded(false)
      window.scrollTo(0, 0)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') setExpanded(false)
    }
    window.addEventListener('hashchange', hash)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('hashchange', hash)
      window.removeEventListener('keydown', key)
    }
  }, [])
  useEffect(() => {
    document.title =
      tab === 'matchups'
        ? 'Darius vs ' + champ.name + ' · Mono Darius'
        : 'Draft 5v5 · Mono Darius'
  }, [tab, champ])
  return (
    <CatalogContext.Provider value={data}>
      <header className="top">
        <div className="shell">
          <a
            href={'#matchups/'+id}
            className="brand"
            onClick={() => {
              setOnlyFav(false)
              navigate('matchups')
            }}
          >
            <img src="/crest.svg" alt="" />
            <span>
              Mono <em>Darius</em>
            </span>
          </a>
          <nav>
            {tabs.map(([key, label, Icon]) => (
              <a
                key={key}
                href={key==='matchups' ? '#matchups/'+id : '#draft'}
                aria-current={tab === key ? 'page' : undefined}
                onClick={() => navigate(key)}
              >
                <Icon size={18} />
                {label}
              </a>
            ))}
          </nav>
          <button
            className={'favorites ' + (onlyFav && tab === 'matchups' ? 'on' : '')}
            aria-pressed={onlyFav && tab === 'matchups'}
            onClick={() => {
              setOnlyFav(narrow() ? true : tab !== 'matchups' || !onlyFav)
              navigate('matchups')
              setExpanded(narrow())
            }}
          >
            <Star size={16} fill={onlyFav && tab === 'matchups' ? 'currentColor' : 'none'} /> Favoritos{' '}
            {favorites.length > 0 && <b>{favorites.length}</b>}
          </button>
        </div>
      </header>
      {tab === 'matchups' ? (
        <div className="shell guide-shell">
          {expanded && (
            <button className="overlay" aria-label="Fechar menu" onClick={() => setExpanded(false)} />
          )}
          <Sidebar
            current={id}
            expanded={expanded}
            close={() => setExpanded(false)}
            onlyFav={onlyFav}
            favorites={favorites}
            setOnlyFav={setOnlyFav}
            choose={choose}
          />
          <Guide
            champ={champ}
            saved={saved}
            save={toggleFavorite}
            draft={() => navigate('draft')}
            openSearch={() => setExpanded(true)}
          />
        </div>
      ) : (
        <DraftPage value={draft} setValue={setDraft} beforeDemo={beforeDemo} setBeforeDemo={setBeforeDemo} back={() => navigate('matchups')} />
      )}
      <footer>Mono Darius · Projeto independente da comunidade. Sem vínculo com a Riot Games.</footer>
    </CatalogContext.Provider>
  )
}

createRoot(document.getElementById('root')!).render(<App data={catalogData.catalog as unknown as Catalog} />)
