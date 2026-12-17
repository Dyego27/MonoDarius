import type { Catalog, Draft, Plan } from './domain'
import profiles from './profiles.json' with { type: 'json' }
import opponents from './opponents.json' with { type: 'json' }

export const lanes: Record<string, typeof opponents.Aatrox> = opponents
const { FRONT, DIVE, ENGAGE, CATCH, PROTECT, SIDE, POKE } = profiles
const peel: Record<string,string> = profiles.PEEL
const group = (list:string) => list.split(' ')
const critical = group('Aphelios Caitlyn Draven Gangplank Jhin Jinx Nilah Samira Sivir Tristana Tryndamere Twitch Xayah Yasuo Yone Yunara Zeri')
const sustain = group('Aatrox Briar DrMundo Fiora Gwen Illaoi Kayn Maokai Nami Olaf Rengar Senna Sona Soraka Swain Sylas Trundle Vladimir Volibear Warwick XinZhao Zaahen Zac')
const healingAllies = group('Ivern Janna Karma Lulu Milio Nami Senna Seraphine Sona Soraka Taric Yuumi')
const slows = group('Ashe Anivia DrMundo Gangplank Karma Lillia Malphite Nasus Olaf Rumble Singed Zilean')
const ignite = group('Warwick Trundle Briar Illaoi')
export const spellFor = (id:string, data:Catalog) => data.matchups[id]?.spell ?? (ignite.includes(id) ? 'Ignite' : 'Ghost')
export const spellText = (id:string, data:Catalog) => data.ranged[id]?.spell ?? data.matchups[id]?.spellReason ??
  (ignite.includes(id) ? 'Use Ignite antes da cura decisiva no corpo a corpo. Sem Ghost, espere a wave chegar ao seu lado para ter distância de perseguição.' :
   data.ranged[id] ? 'Use Ghost depois de forçar a fuga ou o controle. Guarde Flash para acompanhar o último salto ou reposicionar a lâmina do Q.' :
   'Use Ghost para andar entre ataques e manter o alcance da lâmina. Com Flash disponível, ajuste o Q no fim da animação.')

export function analyze(draft:Draft, data:Catalog) {
  const a = draft.allies, e = draft.enemies, top = e[0]
  const name = (id:string) => data.champions.find(c=>c.id===id)?.name ?? ''
  const enemies = e.filter(Boolean), allies = a.filter(Boolean)
  const has = (ids:string[]) => enemies.filter(id=>ids.includes(id))
  const first = (ids:string[], list = allies) => name(list.find(id=>ids.includes(id)) ?? '')
  const ranged = enemies.filter(id=>data.ranged[id]).map(name)
  const rangedGuide = data.ranged[top]
  const threats = (trait:'AUTO_AD'|'REDUCIBLE_CC') => enemies.filter(id=>
    data.champions.some(champ=>champ.id===id && champ.traits.includes(trait)))
  const cc = threats('REDUCIBLE_CC'), basic = threats('AUTO_AD')
  const divers = has(DIVE), poke = has(POKE)
  const startOrder = [a[0],a[3],a[1],a[2]]
  const starter = first(ENGAGE,startOrder)
  const follow = first(ENGAGE,allies.filter(id=>name(id)!==starter))
  const setup = starter || first(CATCH)
  const carry = first(PROTECT,[a[2],a[1],a[0],a[3]])
  const front = first(FRONT,enemies)
  const protect = !!carry && divers.length >= 2 && ranged.length < 4
  const obstacle = [e[4],e[2],e[3],e[1],top].map(id=>peel[id]).find(Boolean)
  const targetId = [e[3],e[2],e[1],e[4],top].find(id=>id && !FRONT.includes(id) && id!=='Yuumi')
  const target = targetId ? name(targetId) : 'o alvo isolado'
  const longRange = ranged.length >= 3 || poke.length >= 2
  const noStart = !setup && allies.length===4
  const needAccess = longRange || (ranged.length>=2 && (!!obstacle || noStart))
  const laneSpell = spellFor(top,data), spell = needAccess ? 'Ghost' : laneSpell
  const spellReason = !needAccess ? spellText(top,data) :
    (laneSpell==='Ignite' ? 'Troque Ignite por Ghost. ' : 'Mantenha Ghost. ') +
    (ranged.length>=3 ? ranged.length+' adversários podem jogar à distância.' : poke.length>=2 ? poke.map(name).join(' e ')+' podem desgastar seu time antes do contato.' :
      obstacle ? 'Você precisa passar por '+obstacle+'.' : 'Seu time tem pouca iniciação direta.') +
    (protect ? ' Volte ao seu carry para cortar o avanço e perseguir na saída.' : ' Espere a primeira fuga e acelere para continuar batendo.')
  const anchor = protect ? name(divers[0]) : front || (divers.length>=2 ? name(divers[0]) : target)
  const plan: Plan = {
    strategy:'Entre na segunda onda', reason:'O primeiro contato decide quanto tempo você terá para bater. Espere a primeira rodada de controle antes de aparecer.',
    ranged, laneSpell, spell, spellReason,
    lane:(rangedGuide ? lanes[top].trade+' '+rangedGuide.chase : lanes[top].trade)+(spell!==laneSpell?' Sem Ignite, espere mais dano da passiva antes de executar.':''),
    opening:starter ? 'Deixe '+starter+' iniciar. Entre pelo lado depois do primeiro controle.'+(follow?' Combine com '+follow+' o próximo controle na fuga.':'') :
      setup ? 'Saia da visão com '+setup+'. Quando o controle acertar, feche a distância pela lateral.' :
      'Espere com um aliado fora da visão. Entre quando o adversário avançar para checar a moita ou gastar o primeiro controle.',
    fight:'Use AA e W em '+anchor+'. Siga andando entre ataques e guarde o puxão para a fuga. Tente executar com R assim que o dano for suficiente.',
    objective:SIDE.includes(top) ? 'Empurre a lateral de '+name(top)+' antes de agrupar. Se a wave passar do rio, combine quem volta para defender a torre.' :
     'Empurre a wave mais próxima do objetivo. Chegue ao rio com um aliado, limpe uma moita com a Lente e espere a rotação.',
    danger:obstacle ? 'Antes de gastar Flash, confira se o inimigo ainda tem '+obstacle+'. Ameace entrar para forçar a resposta.' :
      poke.length ? 'Não espere no rio sob o poke de '+poke.map(name).join(' e ')+'. Mude o ângulo pela selva.' :
      divers.length ? 'Se '+name(divers[0])+' sumir, cubra a entrada lateral antes de avançar.' : 'Sem visão atrás da parede, preserve Flash. Um alvo isolado pode ter cobertura.',
  }
  if (enemies.includes('Kindred')) plan.danger += ' Guarde o R até o alvo sair da ult de Kindred ou a área expirar.'
  if (enemies.length===1 && allies.length<4) {
    plan.strategy='Ganhe espaço contra '+name(top)
    plan.reason=(rangedGuide?.chase ?? lanes[top].title+'.')+' Complete as duas equipes para ajustar a entrada, as runas e a defesa.'
  } else if (protect) {
    plan.strategy='Proteja '+carry+' e vire a luta'
    plan.reason=divers.slice(0,2).map(name).join(' e ')+' podem saltar sobre '+carry+'. Ganhe as cinco marcas em quem entrar primeiro.'
    plan.opening='Fique a um E de '+carry+'. '+(setup?'Se '+setup+' avançar, cubra o espaço atrás.':'Puxe o primeiro invasor para longe do aliado.')
    plan.fight='Receba '+anchor+' com W e abra espaço para a lâmina do Q. Só avance depois de proteger '+carry+' e ativar a passiva.'
  } else if (longRange) {
    plan.strategy='Busque um pickoff antes do 5v5'
    plan.reason=(ranged.length>=3?'Contra '+ranged.length+' campeões de alcance, entrar de frente dá tempo para recuarem. ':'Sua equipe perde vida se esperar sob poke. ')+'Corte a passagem de '+target+' na rotação.'
    plan.fight='Se '+target+' passar sem proteção, entre andando e guarde E para a fuga. '+(front?'Se '+front+' bloquear, complete as marcas ali antes de trocar de alvo.':'Sem abertura, recue e espere outro ângulo.')
    if (noStart) plan.opening='Sem iniciação confiável, entre com '+name(a[0])+' pela selva depois de empurrar o meio. Espere '+target+' cruzar a área sem visão. Se vierem juntos, recue.'
    plan.objective='Chegue cedo com '+(setup||'um aliado')+'. Tire a visão da entrada e transforme o primeiro abate em dragão ou Barão, sem esticar a perseguição.'
  } else if (front || divers.length>=2) {
    plan.strategy='Empilhe na linha de frente'
    plan.reason=anchor+' precisa se aproximar para lutar. Use esse contato para ativar a passiva antes de avançar.'
    plan.fight='Bata em '+anchor+' sem gastar Flash. Na quinta marca, alcance '+(anchor===target?'o próximo alvo':target)+' com ataque ou lâmina do Q. Guarde R para o abate.'
  } else if (noStart) {
    plan.strategy='Pressione a lateral e atraia uma resposta'
    plan.reason='Seu time tem pouca iniciação. Faça alguém sair do grupo para defender a torre e mova primeiro.'
    plan.opening='Avance com visão da selva e volte pelo rio com '+name(a[0])+' quando a wave bater na torre.'
  }
  const picked = 1 + allies.length + enemies.length
  const magic = enemies.filter(id=>lanes[id].damage==='ap')
  const physical = enemies.filter(id=>lanes[id].damage==='ad')
  const soloFront = allies.length===4 && !first(FRONT)
  const verdict = picked<10 ? 'Leitura parcial' :
    longRange && (!setup || !!obstacle) ? 'Draft difícil' :
    protect || (front && setup && !longRange) ? 'Draft favorável' :
    noStart && !front ? 'Draft difícil' : 'Draft equilibrado'
  const tone = picked<10 ? '' : verdict==='Draft difícil' ? 'difficult' : verdict==='Draft equilibrado' ? 'balanced' : 'complete'
  const priority = protect ? 'Proteção do carry' : needAccess ? 'Mobilidade' :
    soloFront || cc.length>=2 ? 'Durabilidade' : 'Trocas longas'
  return { plan, picked, verdict, tone, priority, rangedGuide, complete:picked===10, anchor, target, protect, longRange, setup, carry, name,
    magic, physical, heal:has(sustain), cc, basic, crit:has(critical), slow:has(slows),
    support:first(healingAllies), soloFront, enemies,
    frontline:has(FRONT), top, lane:lanes[top] }
}
export type Context = ReturnType<typeof analyze>
