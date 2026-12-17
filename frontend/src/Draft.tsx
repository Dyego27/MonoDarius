import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Check,
  ChevronDown,
  LockKeyhole,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Swords,
  X,
  Route,
  Crosshair,
  ShieldAlert,
  Flag,
  Zap,
  ArrowRight,
  PlayCircle,
  ShoppingBag,
} from 'lucide-react'
import { type Draft, type Analysis, searchChampions, request, initDraft } from './domain'
import { Equipment, Portrait, SpellPair, useCodex } from './shared'

type Slot = { side: keyof Draft; index: number }
const roles = ['Topo', 'Selva', 'Meio', 'Atirador', 'Suporte']
function role({ side, index }: Slot) {
  return roles[index + (side === 'allies' ? 1 : 0)]
}

function Picker({
  slot,
  value,
  select,
  close,
}: {
  slot: Slot
  value: Draft
  select: (id: string) => void
  close: () => void
}) {
  const { champions } = useCodex()
  const [q, setQ] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const used = new Set(['Darius', ...value.enemies, ...value.allies])
  const selected = value[slot.side][slot.index]
  const list = searchChampions(champions, q).filter(c => !used.has(c.id) || c.id === selected)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.querySelector('input')?.focus()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="picker"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
      aria-label="Escolher campeão"
    >
      <div className="picker-inner">
        <div className="flex items-center justify-between">
          <h2>
            {role(slot)} · {slot.side === 'allies' ? 'Aliado' : 'Inimigo'}
          </h2>
          <button aria-label="Fechar" onClick={close}>
            <X size={20} />
          </button>
        </div>
        <label className="field flex items-center gap-2">
          <Search size={17} />
          <input
            autoFocus
            placeholder="Buscar campeão"
            aria-label="Buscar no draft"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && list[0]) select(list[0].id)
            }}
          />
        </label>
        <div className="picker-list">
          {list.map((c) => (
            <button onClick={() => select(c.id)} key={c.id}>
              <Portrait id={c.id} />
              {c.name}
              {c.id === selected && <Check size={13} />}
            </button>
          ))}
          {!list.length && <p>Nenhum campeão disponível para essa busca.</p>}
        </div>
        {selected && slot.index + (slot.side === 'allies' ? 1 : 0) > 0 && (
          <button className="accent" onClick={() => select('')}>
            Retirar campeão
          </button>
        )}
      </div>
    </dialog>
  )
}

function useAnalysis(value: Draft, retry: number, core: string | null) {
  const [analysis, setAnalysis] = useState<Analysis>()
  const lastValue = useRef(value)
  const [error, setError] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    setError(false)
    if (value !== lastValue.current) setAnalysis(undefined)
    lastValue.current = value
    request<Analysis>('draft', controller.signal, { ...value, core })
      .then((r) => {
        if (!controller.signal.aborted) setAnalysis(r)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true)
      })
    return () => controller.abort()
  }, [value, retry, core])
  return { analysis, error }
}

export function DraftPage({
  value,
  setValue,
  beforeDemo,
  setBeforeDemo,
  back,
}: {
  value: Draft
  setValue: (v: Draft) => void
  beforeDemo?: Draft
  setBeforeDemo: (v?: Draft) => void
  back: () => void
}) {
  const { champions, matchups, items } = useCodex()
  const [slot, setSlot] = useState<Slot>()
  const [retry, setRetry] = useState(0)
  const [core, setCore] = useState<string | null>(null)
  const { analysis, error } = useAnalysis(value, retry, core)
  const name = (id: string) => champions.find((c) => c.id === id)?.name
  function select(id: string) {
    if (!slot) return
    setCore(null)
    const next = [...value[slot.side]]
    next[slot.index] = id
    setValue({ ...value, [slot.side]: next })
    setSlot(undefined)
  }
  const team = (side: keyof Draft) => {
    const ally = side === 'allies'
    return (
      <div className={'team ' + side}>
        <h2>
          {ally ? <Shield size={20} /> : <Swords size={20} />}
          {ally ? 'Seu time' : 'Adversários'}
        </h2>
        <div className="slots">
          {(ally ? ['Darius', ...value.allies] : value.enemies).map((id, i) => {
            const locked = ally && !i
            return (
              <button
                key={i}
                disabled={locked}
                onClick={() => setSlot({ side, index: ally ? i - 1 : i })}
                aria-label={
                  (ally ? 'Aliado ' : 'Inimigo ') + roles[i] + ' ' + (name(id) || 'selecionar')
                }
              >
                {id ? (
                  <Portrait key={id} id={id} />
                ) : (
                  <span className="plus">
                    <Plus size={20} />
                  </span>
                )}
                <span>
                  <small>{roles[i]}</small>
                  <b>{name(id) || 'Selecionar'}</b>
                </span>
                {locked ? <LockKeyhole size={13} /> : <ChevronDown size={15} />}
              </button>
            )
          })}
        </div>
      </div>
    )
  }
  const plan = analysis?.plan
  const top = value.enemies[0]
  const demo: Draft = {
    enemies: ['Mordekaiser','Kindred','Ahri','Caitlyn','Janna'],
    allies: ['Vi','Viktor','Jinx','Nautilus'],
  }
  const steps = plan ? [
    ['Como entrar', Crosshair, plan.opening],
    ['Alvo e reset', Swords, plan.fight],
    ['Mapa e objetivos', Flag, plan.objective],
  ] as const : []
  const changed = plan && plan.spell !== plan.laneSpell
  return (
    <main className="page draft">
      <div className="draft-title">
        <div>
          <button className="back" onClick={back}><ArrowLeft size={15}/> Darius vs {name(top)}</button>
          <h1>Draft 5v5</h1>
        </div>
        <div className="tools">
          <button className="mini demo" onClick={() => {
            setBeforeDemo(beforeDemo ? undefined : value)
            setValue(beforeDemo ?? demo)
            setCore(null)
          }}>
            {beforeDemo ? <RotateCcw size={15}/> : <PlayCircle size={16}/>}
            {beforeDemo ? 'Voltar ao meu draft' : 'Exemplo com 4 ranged'}
          </button>
          <button className="mini" onClick={() => {
            setCore(null)
            setBeforeDemo(undefined)
            setValue(initDraft(top))
          }}>
            <RotateCcw size={14}/> Limpar outros picks
          </button>
        </div>
      </div>
      <section className="lineup section-box" aria-label="Escalações">
        {team('allies')}
        {team('enemies')}
      </section>
      {slot && <Picker slot={slot} value={value} select={select} close={() => setSlot(undefined)} />}
      {error ? (
        <div className="blank" role="alert">
          Não foi possível analisar o draft.{' '}
          <button className="accent" onClick={() => setRetry(retry + 1)}>Tentar novamente</button>
        </div>
      ) : analysis && plan ? (
        <section aria-live="polite" className="report">
          <div className="section-head draft-head">
            <h2><Route size={22}/>Como ganhar</h2>
            <span className={'counter-pill ' + (analysis.complete ? 'complete' : '')}>
              {analysis.complete ? <><Check size={14}/> Draft completo</> : 'Parcial · '+analysis.picked+'/10'}
            </span>
          </div>
          <div className="decision">
            <div>
              <span className="micro">Condição de vitória</span>
              <h3>{plan.strategy}</h3>
              <p>{plan.reason}</p>
              {plan.ranged.length > 0 && <div className="ranges">
                <Crosshair size={14}/><b>{plan.ranged.length} de alcance</b>
                <span>{plan.ranged.join(' · ')}</span>
              </div>}
            </div>
            <div className="summoners">
              <span className="micro"><Zap size={14}/>Feitiços para o jogo</span>
              <h3><SpellPair spell={plan.spell}/></h3>
              <p>{plan.spellReason}</p>
              {changed && <div className="switch">Na rota, Flash + {plan.laneSpell} <ArrowRight size={14}/> no 5v5, Flash + {plan.spell}</div>}
            </div>
          </div>
          <div className="steps">
            {steps.map(([title,Icon,body],i) => <article key={title}>
              <h3><Icon size={18}/>{title}<span>0{i+1}</span></h3>
              <p>{body}</p>
            </article>)}
          </div>
          <div className="danger"><ShieldAlert size={18}/><p>{plan.danger}</p></div>
          <details className="extras">
            <summary><Swords size={17}/>{matchups[top] ? 'Rota contra '+name(top) : 'Plano básico de rota'}<ChevronDown size={16}/></summary>
            <div className="detail-content">
              <p>{plan.lane}</p>
              {analysis.macro.includes('vSide') && <p>Se os dois aceitarem a troca, deixe Viktor lidar com Vayne na lateral e marque Ahri. Faça a troca depois de limpar a wave.</p>}
              {analysis.macro.includes('gpFront') && <p>Se Rengar estiver procurando um flanco, cubra Senna até ele entrar. Evite avançar sozinho para além dos barris.</p>}
              <button className="mini" onClick={back}>Ver confronto <ArrowRight size={14}/></button>
            </div>
          </details>
          {!!(analysis.equipment.length + analysis.runes.length) && (
            <details className="extras">
              <summary><ShoppingBag size={16}/>Opções de itens e runas <ChevronDown size={16}/></summary>
              <div className="detail-content">
                {analysis.availableCores.length > 1 && (
                  <div className="pills flex items-center gap-2" role="group" aria-label="Primeiro item">
                    <span className="micro">Primeiro item</span>
                    {analysis.availableCores.map(id => (
                      <button key={id} className={(core ?? analysis.availableCores[0]) === id ? 'active' : ''}
                        aria-pressed={(core ?? analysis.availableCores[0]) === id} onClick={() => setCore(id)}>
                        {items[id].name}
                      </button>
                    ))}
                  </div>
                )}
                <p>{top === 'DrMundo' ? 'Exemplo de partida contra Dr. Mundo. A ordem de compra pode variar.' : 'Opções para o confronto. Ajuste a defesa às ameaças da partida.'}</p>
                <Equipment items={analysis.equipment} runes={analysis.runes} />
              </div>
            </details>
          )}
          <p className="footnote">Leitura tática dos picks selecionados. Campeões que alternam formas contam pelo alcance que podem usar no 5v5.</p>
        </section>
      ) : <div className="blank">Analisando seleção…</div>}
    </main>
  )
}
