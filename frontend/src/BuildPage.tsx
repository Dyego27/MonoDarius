import { useState } from 'react'
import { Aperture, ArrowRight, Crosshair, Gem, ShoppingBag, Swords, Route } from 'lucide-react'
import { cdn } from './domain'
import { SpellPair } from './shared'
import { items, laneBuild, teamBuild, type Buy, type setupRunes } from './builds'
import type { Context } from './planner'

export function Views({global=false,open,change}:{global?:boolean;open:boolean;change:(next:boolean)=>void}) {
  const Icon = global ? Route : Swords
  return <div role="group" aria-label={global?'Guia da partida':'Guia de rota'} className="views">
    <button aria-pressed={!open} onClick={()=>change(false)}><Icon size={18}/>{global?'Como ganhar':'Plano de rota'}</button>
    <button aria-pressed={open} onClick={()=>change(true)}><ShoppingBag size={17}/>Runas e itens</button>
  </div>
}
const runeUrls:Record<string,string> = {
  'Conquistador':'Precision/Conqueror/Conqueror',
  'Agilidade nos Pés':'Precision/FleetFootwork/FleetFootwork',
  'Triunfo':'Precision/Triumph',
  'Lenda: Espontaneidade':'Precision/LegendAlacrity/LegendAlacrity',
  'Até a Morte':'Sorcery/LastStand/LastStand',
  'Manto de Nimbus':'Sorcery/NimbusCloak/6361',
  'Celeridade':'Sorcery/Celerity/CelerityTemp',
  'Ventos Revigorantes':'Resolve/SecondWind/SecondWind',
  'Osso Revestido':'Resolve/BonePlating/BonePlating',
  'Crescimento Excessivo':'Resolve/Overgrowth/Overgrowth'
}
function Icon({id,rune}:{id?:number;rune?:string}) {
  const [failed,fail] = useState('')
  const url = rune ? cdn+'img/perk-images/Styles/'+runeUrls[rune]+'.png' : cdn+'16.24.1/img/item/'+id+'.png'
  return failed===url ? <span className="missing-icon">{rune?<Aperture size={20}/>:<ShoppingBag size={19}/>}</span> :
    <img alt="" src={url} width={38} height={38} onError={()=>fail(url)} />
}
type Runes = ReturnType<typeof setupRunes>
function RunePage({r}:{r:Runes}) {
  return <article className="build-card rune-page">
    <h3><Aperture size={20}/>Página de runas</h3>
    {[{title:'Precisão',rows:r.primary,why:r.reason},{title:r.secondary,rows:r.minors,why:r.why}].map(t=>
      <section key={t.title} className="rune-path">
        <h4 className="micro">{t.title}</h4>
        <ul>{t.rows.map(n=><li key={n}><Icon rune={n}/>{n}</li>)}</ul>
        <p>{t.why}</p>
      </section>)}
    <section className="rune-path shards">
      <h4 className="micro">Fragmentos</h4>
      {r.shards.map((s,i)=><div key={s}><Gem size={15}/> {i+1} · {s}</div>)}
    </section>
    <p className="swap"><b>Outra opção</b> {r.alternative}</p>
  </article>
}
function Purchases({title,list,offset,labels}:{title:string;list:Buy[];offset?:number;labels?:string[]}) {
  return <section className="purchases">
    <h4 className="micro">{title}</h4>
    <ol>{list.map(({id,text},i)=><li key={id}>
      <div className="shop-icon"><Icon id={id}/>{offset!==undefined&&<b>{i+offset}</b>}</div>
      <div><strong>{items[id]}</strong>{labels&&<small>{labels[i]}</small>}<p>{text}</p></div>
    </li>)}</ol>
  </section>
}
export function StackPlan({context:c}:{context?:Context}) {
  return <article className="stack-guide">
    <h3><Crosshair size={19}/>{c ? 'Cinco marcas e reset':'Como completar as cinco marcas'}</h3>
    <div className="combo" aria-label="Sequência de cinco marcas">{['AA','W','Q externo','AA','AA'].map((s,i)=>
      <span key={i}><b>{i+1}</b>{s}</span>)}<ArrowRight size={15}/><strong>R</strong>
    </div>
    <p>{c?'Comece em '+c.anchor+' se estiver ao seu alcance. ':''}AA é o ataque básico. Use W logo após o primeiro ataque, dê um passo para acertar a lâmina e ande entre os próximos ataques. O cabo do Q e o puxão do E não aplicam marcas.</p>
    <p>Com cinco marcas ou um abate de R, acerte outro campeão com um ataque ou a lâmina do Q para aplicar as cinco de uma vez. Se o R já mata, execute mesmo antes da quinta e use a nova ativação no próximo alvo.</p>
  </article>
}
export function BuildPage({context:c,global=false}:{context:Context;global?:boolean}) {
  const lane = laneBuild(c)
  const team = global ? teamBuild(c) : null
  const build = team ?? lane
  const rival = c.name(c.top)
  return <div className="build-page">
    <section className="build-caption">
      <div><span className="micro">{global?'Draft 5v5 · '+c.picked+'/10 escolhas':'Duelo no topo'}</span>
        <h2>{global?'Build para a partida':'Como comprar contra '+rival}</h2>
        <p>{global? c.plan.strategy+'. '+(!c.complete?'A sugestão muda com os próximos picks.':'Reavalie a ordem conforme quem ganhar vantagem.') : c.lane.title+'. '+c.lane.trade}</p>
      </div>
      <SpellPair spell={global?c.plan.spell:c.plan.laneSpell}/>
    </section>
    {team && <section className="slots-overview">
      <div><b>Inventário sugerido</b><p>Ordem de compra após a saída da base</p></div>
      <ol>{[...team.core,...team.later].map((b,i)=><li key={b.id} title={items[b.id]} aria-label={i+1+' · '+items[b.id]}><Icon id={b.id}/></li>)}</ol>
    </section>}
    <div className="build-grid">
      <RunePage r={build.runes}/>
      <article className="build-card shopping">
        <h3><ShoppingBag size={20}/>{global?'Compras para o 5v5':'Compras para ganhar a rota'}</h3>
        {!team && <Purchases title="Começo de rota" list={lane.early} labels={['Saída','1ª volta']}/>}
        <Purchases title="Obrigatórios do plano" list={build.core} offset={1}/>
        {team && <Purchases title="Situacionais para fechar a build" list={team.later} offset={4}/>}
        <Purchases title={global?'Opcionais para substituir':'Opcionais contra '+rival} list={build.optional}/>
      </article>
    </div>
    <StackPlan context={global?c:undefined}/>
    <p className="build-credit">Referência 26.24 · Os obrigatórios formam o núcleo sugerido. Antecipe defesa se estiver atrás. {global?'Perfis supõem builds comuns. Confira o dano e os itens reais no placar.':'Compare com a composição completa no Draft 5v5 antes de fechar as botas.'}</p>
  </div>
}

