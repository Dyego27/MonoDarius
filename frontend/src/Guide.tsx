import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Filter,
  Search,
  Star,
  Swords,
  Zap,
  X,
  Layers,
  ScanSearch,
  ArrowLeftRight,
  BookOpen,
} from 'lucide-react'
import { type Champion, type Matchup, levels, searchChampions, cdn } from './domain'
import { Portrait, Tactic, SpellPair, useCodex } from './shared'

export function Sidebar({
  current,
  choose,
  close,
  onlyFav,
  favorites,
  setOnlyFav,
  expanded,
}: {
  current: string
  choose: (id: string) => void
  close: () => void
  onlyFav: boolean
  favorites: string[]
  setOnlyFav: (value: boolean) => void
  expanded: boolean
}) {
  const { champions, matchups } = useCodex()
  const search = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('')
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault()
        search.current?.focus()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  useEffect(() => {
    if (expanded) search.current?.focus()
  }, [expanded])
  const visible = searchChampions(champions, q).filter(
    (c) =>
      c.id !== 'Darius' &&
      (!onlyFav || favorites.includes(c.id)) &&
      (!filter ||
        (filter === 'reviewed'
          ? !!matchups[c.id]
          : filter === 'missing'
            ? !matchups[c.id]
            : matchups[c.id]?.difficulty === filter)),
  )
  const featured = visible.filter(c => matchups[c.id])
    .sort((a,b) => Number(b.id === current) - Number(a.id === current))
  const rest = visible.filter((c) => !matchups[c.id])
  const list = (label: string, cs: Champion[]) =>
    cs.length > 0 && (
      <div className="champ-group">
        <div className="group-title micro flex justify-between items-center">
          {label}
          <span>{cs.length}</span>
        </div>
        {cs.map((c) => (
          <button
            className={'champ-row ' + (current === c.id ? 'chosen' : '')}
            key={c.id}
            aria-pressed={current === c.id}
            onClick={() => { choose(c.id); setQ('') }}
          >
            <Portrait id={c.id} />
            <span className="grow text-left">{c.name}</span>
            {favorites.includes(c.id) && <Star size={13} fill="currentColor" className="saved" />}
             {!!q && !matchups[c.id] && <small className="unguided">Sem guia</small>}
            {current === c.id ? <ChevronRight size={17} /> : null}
          </button>
        ))}
      </div>
    )
  return (
    <aside className={'side ' + (expanded ? 'expanded' : '')} aria-label="Escolher adversário">
      <div className="side-top">
        <div className="flex justify-between items-center">
          <h2>Adversários</h2>
          <button className="mobile-icon" onClick={close} aria-label="Fechar seleção">
            <X size={19} />
          </button>
        </div>
        <label className="field flex gap-2 items-center">
          <Search size={17} />
          <input
            ref={search}
            aria-label="Buscar campeão"
            placeholder="Buscar campeão"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              const first = q ? visible[0] : featured[0] || rest[0]
              if (e.key === 'Enter' && first) {
                choose(first.id)
                setQ('')
                e.currentTarget.blur()
              }
            }}
          />
          {q ? (
            <button
              onClick={() => {
                setQ('')
                search.current?.focus()
              }}
              aria-label="Limpar busca"
            >
              <X size={16} />
            </button>
          ) : (
            <kbd>/</kbd>
          )}
        </label>
        <div className="field select">
          <Filter size={15} />
          <select
            aria-label="Filtrar por dificuldade ou cobertura"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">Todos os adversários</option>
            <option value="reviewed">Com guia</option>
            {Object.entries(levels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
            <option value="missing">Sem guia</option>
          </select>
          <ChevronDown size={16} />
        </div>
        {onlyFav && (
          <button className="fav-filter flex gap-2 items-center" onClick={() => setOnlyFav(false)}>
            <Star size={13} fill="currentColor" /> Só favoritos <X size={14} />
          </button>
        )}
      </div>
      <div className="champions" key={q + filter + onlyFav + current}>
        {q ? list('Resultados', visible) : <>
          {list('Com guia', featured)}
          {list('Sem guia', rest)}
        </>}
        {visible.length === 0 && (
          <div className="no-results">
            <ScanSearch size={22} />
            <p>
              {onlyFav && !favorites.length
                ? 'Use a estrela na capa do confronto para salvar um favorito.'
                : filter && !q
                  ? 'Nenhum campeão para este filtro.'
                  : 'Nenhum campeão encontrado.'}
            </p>
            <button
              className="accent"
              onClick={() => {
                setFilter('')
                setQ('')
                setOnlyFav(false)
              }}
            >
              Limpar filtros
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}

function Hero({
  champ,
  guide,
  saved,
  save,
}: {
  champ: Champion
  guide?: Matchup
  saved: boolean
  save: () => void
}) {
  const [mecha, setMecha] = useState(() => { try { return localStorage.getItem('skin') === 'mecha' } catch { return false } })
  const [error, setError] = useState(false)
  const level = guide?.difficulty
  const art =
    guide && ['Vayne', 'Gangplank', 'DrMundo', 'Olaf'].includes(champ.id)
      ? '/art/'
      : cdn + 'img/champion/splash/'
  return (
    <section className="match-card">
      <div className="hero">
        <div className={'half hero-left ' + (mecha ? 'mecha' : '')}>
          <img
            src={mecha ? '/art/Darius_67.jpg' : '/art/Darius_15.jpg'}
            alt={mecha ? 'Mecha Kingdoms Darius' : 'God-King Darius'}
          />
        </div>
        <div className={'half hero-right ' + champ.id}>
          {error ? (
            <span className="gigantic">{champ.name[0]}</span>
          ) : (
            <img src={art + champ.id + '_0.jpg'} alt={champ.name} onError={() => setError(true)} />
          )}
        </div>
        <div className="hero-glaze" />
        <div className="split" />
        <div className="versus" aria-hidden="true">
          VS
        </div>
        <button
          className="skin-toggle"
          title="Alternar God-King e Mecha Kingdoms"
          onClick={() => {
            try { localStorage.setItem('skin', mecha ? 'god' : 'mecha') } catch { /* Session only */ }
            setMecha(!mecha)
          }}
        >
          <Layers size={15} />
          {mecha ? 'Mecha Kingdoms' : 'God-King'}
          <ArrowLeftRight size={14} />
        </button>
        <button
          className={'star ' + (saved ? 'saved' : '')}
          onClick={save}
          aria-label={saved ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
          aria-pressed={saved}
        >
          <Star size={18} fill={saved ? 'currentColor' : 'none'} />
        </button>
        <h1 aria-label={'Darius contra ' + champ.name}>
          <span>Darius</span>
          <span className={champ.name.length > 9 ? 'smaller' : ''}>{champ.name}</span>
        </h1>
      </div>
      <div className={'verdict ' + (level || '')}>
        <Swords size={18} />
        <b>{level ? levels[level] : 'Sem guia'}</b>
        <span className="verdict-line">{guide?.verdict || 'Disponível na análise de composição'}</span>
      </div>
    </section>
  )
}

export function Guide({
  champ, saved, save, draft, choose, openSearch,
}: {
  champ: Champion
  saved: boolean
  save: () => void
  draft: () => void
  choose: (id: string) => void
  openSearch: () => void
}) {
  const { matchups, notes, champions } = useCodex()
  const guide = matchups[champ.id]
  const entries = guide?.notes.filter(id => id.startsWith('series_')) ?? []
  const extras = guide?.notes.filter(id => ['gpFight','gpRengar','gpAP','gpB','mInv','mRunes','vSide'].includes(id)) ?? []
  return (
    <main className="guide min-w-0">
      <button className="mobile-choose" onClick={openSearch}>
        <Search size={17} /> Trocar adversário <ChevronDown size={16} />
      </button>
      <Hero champ={champ} guide={guide} saved={saved} save={save} />
      {!guide ? (
        <section className="empty section-box">
          <BookOpen size={28} />
          <h2>{champ.name} ainda não tem guia de rota</h2>
          <p>Este confronto não aparece na série. O draft já considera {champ.name} ao avaliar as equipes e recomendar feitiços e um plano para as lutas.</p>
          <button className="primary" onClick={draft}>Analisar draft <ArrowRight size={17} /></button>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {['Aatrox','Fiora','Jax','Vayne'].map(k => (
              <button key={k} className="mini" onClick={() => choose(k)}>
                <Portrait id={k} />{champions.find(c => c.id === k)?.name}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section className="lane-plan">
          <div className="section-head">
            <h2><Swords size={21} />Plano de rota</h2>
            <button className="primary" onClick={draft}>Analisar draft <ArrowRight size={16} /></button>
          </div>
          <div className="lane-grid">
            {entries[0] && <Tactic id={entries[0]} />}
            <article className="tactic SPELLS">
              <span className="tactic-icon"><Zap size={20}/></span>
              <div>
                <span className="micro">Feitiços para a rota</span>
                <h3><SpellPair spell={guide.spell}/></h3>
                <p>{guide.spellReason}</p>
              </div>
            </article>
            {entries.slice(1).map(id => <Tactic key={id} id={id}/>)}
          </div>
          {extras.length > 0 && <details className="extras">
            <summary><BookOpen size={16}/>Outras situações de jogo <ChevronDown size={16}/></summary>
            <div className="lane-grid">{extras.map(id => notes[id] && <Tactic key={id} id={id}/>)}</div>
          </details>}
        </section>
      )}
    </main>
  )
}
