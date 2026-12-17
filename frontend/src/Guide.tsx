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
  Crosshair,
} from 'lucide-react'
import { BuildPage, StackPlan, Views } from './BuildPage'
import { analyze, lanes, spellText } from './planner'
import { initDraft, type Champion, type Matchup, levels, searchChampions, cdn } from './domain'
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
          : filter === 'editorial'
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
            <option value="reviewed">Guias da série</option>
            {Object.entries(levels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
            <option value="editorial">Guias complementares</option>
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
          {list('Guias da série', featured)}
          {list('Guias complementares', rest)}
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
        <b>{level ? levels[level] : 'Análise de habilidades'}</b>
        <span className="verdict-line">{guide?.verdict || lanes[champ.id].title}</span>
      </div>
    </section>
  )
}

export function Guide({
  champ, saved, save, draft, openSearch,
}: {
  champ: Champion
  saved: boolean
  save: () => void
  draft: () => void
  openSearch: () => void
}) {
  const [build,setBuild] = useState(false)
  const data = useCodex()
  const { matchups, notes } = data
  const context = analyze(initDraft(champ.id),data)
  const {lane} = context
  const poke = ['shot','mage','poke'].includes(lane.style)
  const wave = poke ? 'Use a moita para cortar a visão e deixe a primeira wave vir. Ceda o último golpe que custaria muita vida, mas mantenha a experiência. Se a wave bater na sua torre, junte duas ondas antes de devolver.' :
    lane.style==='tank' ? 'Ocupe o espaço entre o adversário e a tropa. Dê os últimos golpes sem acertar a wave inteira com Q. Se tiver que empurrar, leve a onda até a torre para ela voltar.' :
    'Se tiver mais tropas, ameace um ataque e reinicie com W. Se perder a corrida pelo nível 2, recue. Segure a wave perto da sua torre para poder perseguir sem entrar na torre inimiga.'

  const guide = matchups[champ.id]
  const entries = guide?.notes.filter(id => id.startsWith('series_')) ?? []
  const extras = guide?.notes.filter(id => ['gpFight','gpRengar','vSide','vCamps'].includes(id)) ?? []
  return (
    <main className="guide min-w-0">
      <button className="mobile-choose" onClick={openSearch}>
        <Search size={17} /> Trocar adversário <ChevronDown size={16} />
      </button>
      <Hero champ={champ} guide={guide} saved={saved} save={save} />
      <section className="lane-plan">
        <div className="section-head">
          <Views open={build} change={setBuild}/>
          <button className="primary" onClick={draft}>Analisar draft <ArrowRight size={16} /></button>
        </div>
        {build ? <BuildPage context={context}/> : <>
          <div className="lane-grid">
            <article className="tactic LANE">
              <span className="tactic-icon"><Swords size={20}/></span>
              <div><span className="micro">Janela de troca</span><h3>{guide?lane.title:'Quando avançar'}</h3><p>{lane.trade}</p></div>
            </article>
            <article className="tactic SPELLS">
              <span className="tactic-icon"><Zap size={20}/></span>
              <div><span className="micro">Feitiços para a rota</span>
                <h3><SpellPair spell={context.plan.laneSpell}/></h3><p>{spellText(champ.id,data)}</p>
              </div>
            </article>
            <article className="tactic WAVE">
              <span className="tactic-icon"><Layers size={20}/></span>
              <div><span className="micro">Primeiras waves</span><h3>{poke?'Preserve vida e experiência':'Controle o tamanho da wave'}</h3><p>{wave}</p></div>
            </article>
            <article className="tactic SKILLS">
              <span className="tactic-icon"><Crosshair size={20}/></span>
              <div><span className="micro">Do nível 6 em diante</span><h3>Como fechar o duelo</h3><p>{lane.ult}</p></div>
            </article>
            {entries.map(id => <Tactic key={id} id={id}/>)}
            <article className="tactic SKILLS">
              <span className="tactic-icon"><BookOpen size={20}/></span>
              <div><span className="micro">Habilidades</span><h3>Priorize Q → E → W</h3><p>{poke?'Comece de Q para farmar da borda. Se precisar punir uma aproximação no nível 2, aprenda E.':'Comece de W se puder vencer a troca corpo a corpo. Se precisar espaçar, escolha Q e garanta as três habilidades até o nível 3.'} Coloque pontos no R sempre que possível.</p></div>
            </article>
          </div>
          <StackPlan/>
          {!guide && <p className="build-credit">Guia complementar baseado nas habilidades. Em rotas raras, use como hipótese de jogo. Não há classificação de dificuldade da série para este confronto.</p>}
          {extras.length > 0 && <details className="extras">
            <summary><BookOpen size={16}/>Outras situações de jogo <ChevronDown size={16}/></summary>
            <div className="lane-grid">{extras.map(id => notes[id] && <Tactic key={id} id={id}/>)}</div>
          </details>}
        </>}
      </section>
    </main>
  )
}
