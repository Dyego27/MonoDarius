import type { Context } from './planner'

export const items:Record<number,string> = {
  1054:'Escudo de Doran', 1055:'Lâmina de Doran', 2003:'Poção de Vida',
  1001:'Botas', 1036:'Espada Longa', 1028:'Cristal de Rubi', 1033:'Manto Anula-Magia',
  1029:'Armadura de Pano', 3123:'Chamado do Carrasco', 3047:'Botas Galvanizadas de Aço',
  3111:'Passos de Mercúrio', 3009:'Botas da Rapidez', 6631:'Quebrapassos',
  3078:'Força da Trindade', 3142:'Lâmina Fantasma de Youmuu', 3053:'Sinal de Sterak',
  3742:'Couraça do Defunto', 4401:'Força da Natureza', 3065:'Semblante Espiritual',
  3143:'Presságio de Randuin', 6333:'Dança da Morte', 6609:'Serrespada Quimiopunk',
  3071:'Cutelo Negro', 3026:'Anjo Guardião', 3161:'Lança de Shojin', 3140:'Bandana de Mercúrio',
}
export type Buy = { id:number; text:string }
const buy = (id:number,text:string):Buy => ({id,text})
const inList = (id:string,ids:string) => ids.split(' ').includes(id)
const armorUsers = 'Malphite Rammus Ornn KSante Poppy Sion Shen Skarner Chogath'
const strongHeal = 'DrMundo Briar Vladimir Warwick Sylas Aatrox Zac Swain Rengar'
const spellBurst = 'Akali Annie Diana Elise Evelynn Fizz Kassadin Katarina Leblanc Locke Malphite Syndra Veigar'
const spacing = 'Aatrox Illaoi Urgot Gangplank Yone Yorick Mordekaiser Sett'
const quick = 'Nasus Olaf Ashe Zilean Karma Singed Gangplank DrMundo'
const hardCC = 'Ahri Annie Elise Kennen Leona Lissandra Lux Morgana Neeko Ryze Syndra Teemo TwistedFate Veigar'
export function setupRunes(c:Context, global:boolean) {
  const {top, lane:{style}, name} = c
  const long = global && c.longRange
  const poke = ['mage','poke','shot'].includes(style)
  const combo = ['burst','crit','fighter'].includes(style)
  const stand = global && (c.protect || c.soloFront || c.frontline.length>=2)
  const mobility = long || (!stand && !poke && !combo && !inList(top,spacing))
  const secondWind = poke || inList(top,'Malphite Gangplank DrMundo')
  const tenacity = global
    ? c.cc.length>=2 || c.slow.length>=2 || (c.basic.length>0 && c.cc.length>0) || c.cc.includes(top)
    : c.cc.includes(top) || inList(top,hardCC+' '+quick)
  if (c.rangedGuide) {
    const chase = c.rangedGuide.chase
    return {
      tree:'Feitiçaria',
      primary:['Avanço da Tempestade','Manto de Nimbus','Celeridade','Tempestade Crescente'],
      secondary:'Determinação', minors:['Ventos Revigorantes','Crescimento Excessivo'],
      shards:['Velocidade de ataque','Força adaptativa',tenacity?'Tenacidade e resistência a lentidão':'Vida progressiva'],
      reason:'Para acelerar, cause dano equivalente a 25% da vida máxima do alvo em até 3s. '+chase,
      classic:'Na página antiga, três ataques ou habilidades distintos contra o mesmo campeão ativavam Ímpeto Gradual. '+chase,
      why:'Entre na moita depois do poke de '+name(top)+' para recuperar vida sem receber outro ataque. Preserve o máximo de vida para a volta da wave.',
      alternative:inList(top,'Vayne Kayle')?'Para ter os feitiços antes de '+name(top)+', troque Determinação por Inspiração com Reembolso e Perspicácia Cósmica. Você perde regeneração na rota.':
        global && c.protect?'Se precisar proteger '+c.carry+' contra a entrada em sequência, troque Ventos Revigorantes por Osso Revestido.':
        'Se conseguir chegar à luta com a vida cheia, use Precisão com Triunfo e Lenda: Espontaneidade para continuar batendo depois do primeiro abate.',
    }
  }
  const reason = 'Conquistador favorece a troca longa. Estenda o duelo depois que '+name(top)+' gastar a saída. Se o alvo abrir distância, preserve o E para a próxima entrada.'
  const secondary = mobility ? 'Feitiçaria' : 'Determinação'
  return {
    tree:'Precisão', primary:['Conquistador','Triunfo','Lenda: Espontaneidade','Até a Morte'],
    secondary, minors:mobility ? ['Manto de Nimbus','Celeridade'] : [secondWind?'Ventos Revigorantes':'Osso Revestido','Crescimento Excessivo'],
    shards:['Velocidade de ataque','Força adaptativa',tenacity?'Tenacidade e resistência a lentidão':combo&&!global?'Vida fixa':'Vida progressiva'],
    reason, why:mobility ? (long?'Com '+c.plan.ranged.length+' de alcance, ':'Para manter o contato, ')+
      'ative um feitiço de invocador para ganhar velocidade e alcançar a próxima marca.' :
      secondWind ? 'Recupere vida entre os ataques de '+name(top)+'. Saia do alcance entre últimos golpes para aproveitar a regeneração.' :
      'Deixe Osso Revestido disponível para o combo de '+(global && c.protect?c.anchor:name(top))+'. Se cair por um golpe isolado, recue até a próxima janela.',
    alternative:mobility?'Se perder muita vida antes de chegar, use Determinação com '+(secondWind?'Ventos Revigorantes':'Osso Revestido')+' e Crescimento Excessivo.':
      'Com a rota sob controle, troque a secundária por Feitiçaria com Manto de Nimbus e Celeridade para perseguir.',
  }
}
export function laneBuild(c:Context) {
  const {top, name, lane:{style,damage}} = c
  const rival = name(top)
  const ranged = !!c.rangedGuide || ['shot','mage','poke'].includes(style)
  const magic = damage==='ap'
  const heal = ['heal','drain'].includes(style)
  const armor = inList(top,armorUsers)
  const rushHeal = inList(top,strongHeal)
  const earlyBoots = ranged || inList(top,spacing)
  const start = ranged || inList(top,'Aatrox DrMundo Illaoi Singed Yorick Nasus') ? 1054:1055
  const shoe = c.basic.includes(top) ? 3047 : inList(top,quick) ? 3009 : inList(top,hardCC) ? 3111 :
     magic ? (inList(top,spellBurst) || c.cc.includes(top) ? 3111:3009) :
     damage==='ad' || inList(top,'Camille Garen Sett') ? 3047:3009
  const core = armor ? 3071 : inList(top,'Trundle Olaf Warwick Tryndamere Garen Nasus Sion Sett') ? 3078 :
    inList(top,'Vayne Quinn Akshan Caitlyn Ezreal Jayce Varus Senna Xerath') ? 3142 : 6631
  const early = [
    buy(start,(start===1054?'Recupere vida entre as trocas e preserve experiência.':'Dispute os primeiros ataques quando tiver vantagem de tropas.')+' Leve uma Poção de Vida.'),
    rushHeal ? buy(3123,'Se a cura de '+rival+' já virou uma troca, aplique dano físico antes da próxima cura. Se Ignite cobrir o duelo, adiante o item principal.') :
    earlyBoots ? buy(1001,'Use a velocidade contra '+rival+' para sair da zona de dano e voltar antes da recarga. Evite empurrar a wave com uma compra de área se quiser congelar.') :
    magic ? buy(1033,'Se o dano mágico de '+rival+' força sua volta à base, compre resistência antes de fechar dano.') :
    inList(top,'Tryndamere Jax Irelia Renekton Riven Pantheon') ? buy(1029,'Reduza o dano físico das primeiras trocas e aproveite a peça nas botas.') :
    buy(1028,'Ganhe margem para receber o primeiro combo de '+rival+' e devolver com a lâmina do Q.'),
  ]
  const boots = buy(shoe, shoe===3047?'Reduza o impacto dos ataques de '+rival+'. '+(top==='Varus'?'Contra uma build de poder de habilidade, antecipe resistência mágica para a detonação das marcas.':top==='Vayne'?'O dano verdadeiro continua passando.':'Antecipe se os ataques decidirem as trocas.') :
    shoe===3111?'A resistência mágica segura parte do combo. Tenacidade ajuda contra controles comuns, sem encurtar supressões ou arremessos.' :
    'Use a velocidade para escolher a distância contra '+rival+' e reduzir o efeito das lentidões.')
  const main = buy(core,core===3071?'Se '+rival+' comprar armadura, reduza a defesa dele durante a troca longa e facilite o dano físico da equipe.' :
    core===3078?'Intercale habilidades e ataques para ativar a Lâmina Arcana. Use o W logo após um ataque e continue o duelo na lateral.' :
    core===3142?'Ative fora da visão para chegar a '+rival+' sem gastar E. Sem vida extra, só comprometa a entrada após a fuga.' :
    'Ao alcançar '+rival+', use o ativo depois do W para prolongar a perseguição. Evite gastar os dois efeitos de lentidão juntos.')
  const coreItems = ranged||style==='crit' ? [boots,main]:[main,boots]
  const optional:Buy[] = []
  if (heal) optional.push(rushHeal ? buy(6609,'Complete o Carrasco apenas se a cura continuar decidindo as lutas. Não sacrifique sua defesa para fechar cedo.') :
    buy(3123,'Compre se a cura virar o duelo e Ignite estiver indisponível. Aplique com dano físico antes da recuperação.'))
  if (top==='Malzahar') optional.push(buy(3140,'Se a supressão sempre resultar em abate, use a bandana durante o R e saia da área de dano.'))
  if (core!==6631) optional.push(buy(6631,'No lugar de '+items[core]+', escolha vida e lentidão se já consegue entrar, mas perde o alvo depois do primeiro contato.'))
  if (style==='crit' || c.crit.includes(top)) optional.push(buy(3143,'Priorize se '+rival+' já acumulou crítico e você perde a segunda metade da troca.'))
  if (early[1].id!==1033 && inList(top,'Mordekaiser Gwen Gragas')) optional.push(buy(1033,'Se o dano mágico apertar já na primeira volta, priorize esta peça antes das botas.'))
  if (top==='Varus') optional.push(buy(4401,'Se Varus investir em dano mágico e a outra ameaça também for AP, priorize resistência mágica antes da armadura adicional.'))
  if (magic) optional.push(buy(heal ? 3065:4401,heal?'Se sobreviver ao primeiro ciclo, aumente a cura da sua lâmina nas trocas repetidas.':'Depois do primeiro item, se o dano mágico seguir alto durante toda a perseguição.'))
  else if (ranged && top!=='Varus') optional.push(buy(3742,'Se precisar chegar de outro ângulo e aguentar dano físico enquanto encurta.'))
  else if (!ranged) optional.push(buy(6333,'Se o dano físico chega antes do segundo Q e você consegue participar do abate para aproveitar a purificação do dano adiado.'))
  optional.push(buy(3053,'Se o combo inicial ainda tira sua chance de reagir, ganhe uma margem de vida para encaixar o próximo Q.'))
  return {early,core:coreItems,optional:optional.slice(0,3),runes:setupRunes(c,false)}
}

export function teamBuild(c:Context) {
  const {magic,physical,cc,crit,basic,heal,slow,enemies,frontline,soloFront,protect,support,longRange,anchor} = c
  const names = (list:string[])=>list.slice(0,3).map(c.name).join(', ')
  const ap = magic.length>=2 && magic.length>physical.length
  const mixed = magic.length>0 || enemies.length<4 || enemies.some(id=>!physical.includes(id))
  const access = longRange && !protect && !soloFront
  const first = access ? buy(3142,'Use a ativa no flanco de '+c.target+' depois que '+(c.setup||'um aliado')+' fechar o caminho. Evite receber o primeiro combo.') :
    frontline.length>=2 && !longRange ? buy(3071,'Reduza a armadura de '+names(frontline)+' ao acumular marcas. Priorize se já compraram armadura e há dano físico aliado.') :
    buy(6631,'Use o ativo entre o fim do W e o próximo ataque em '+anchor+'. Guarde o E para segurar a fuga.')
  const boots = basic.length ? buy(3047,'Reduza o impacto dos ataques de '+names(basic)+'.'+
    (cc.length?' Contra o controle de '+names(cc)+', leve o fragmento de tenacidade e complete Sinal de Sterak.':' Antecipe as botas se esses ataques já estiverem decidindo as trocas.')) :
    cc.length>=2 ? buy(3111,'Encurte os controles de '+names(cc)+'. Não conte com tenacidade para reduzir arremessos ou supressões.') :
    slow.length>=2 || longRange ? buy(3009,'Acompanhe o recuo de '+names(slow.length?slow:enemies)+' e reduza lentidões.') :
    physical.length>=2 ? buy(3047,'Absorva os ataques de '+names(physical)+' enquanto chega à quinta marca.') :
    ap ? buy(3111,'Priorize resistência mágica contra '+names(magic)+'.') : laneBuild(c).core.find(b=>[3009,3111,3047].includes(b.id))!
  const sterak = buy(3053,(soloFront?'Você é a primeira linha. ':'')+'O escudo dá tempo de acertar o segundo Q antes da execução. Compre depois de acumular vida adicional.')
  const armor = crit.length>=2 ? buy(3143,'Se '+names(crit)+' investirem em crítico, absorva os disparos e use o ativo no meio da luta.') :
    buy(3742,'Chegue pelo lado com velocidade e armadura'+(physical.length?' contra '+names(physical):' para suportar ataques físicos')+'. Abra com um ataque quando estiver em alcance.')
  const mr = support ? buy(3065,'Aproveite a proteção de '+support+' e a cura do Q contra '+(names(magic)||'dano mágico')+'.') :
    buy(4401,'Se '+(names(magic)||'o dano mágico')+' estiver desgastando você, acumule resistência durante a aproximação.')
  const death = buy(6333,'Contra dano físico, use o tempo extra para executar. Participe do abate para limpar o dano adiado.')
  const healCut = buy(6609,'Contra '+(names(heal)||'cura alta')+', antecipe Chamado do Carrasco e termine o item só se ninguém mantiver corta-cura na luta.')
  const second = ap || (magic.length>=2 && !physical.length) ? mr : (access || crit.length>=2 || physical.length>=3) && physical.length+basic.length>0 ? armor : sterak
  const core = [first,boots,second]
  const later:Buy[] = [], alt:Buy[] = []
  function add(b:Buy) {
    if (![...core,...later,...alt].some(x=>x.id===b.id)) (later.length<3?later:alt).push(b)
  }
  if (basic.length && cc.length) add(sterak)
  if (heal.length>=2 || heal.some(id=>inList(id,strongHeal))) add(healCut)
  if (ap || (mixed && magic.length>=2)) add(mr)
  if (crit.length>=2) add(armor)
  add(sterak)
  if (physical.length || basic.length || magic.length<3) add(armor)
  if (mixed && magic.length && !ap) add(mr)
  if (physical.length || basic.length || !ap) add(death)
  if (ap) add(buy(support?4401:3065,'Se o time inimigo concentrar quase todo o dano em magia, reforce sua resistência para repetir o Q.'))
  add(buy(3161,'Se já sobreviver à entrada, busque mais ciclos de Q e E em combates longos.'))
  add(buy(3026,'Antes de um objetivo decisivo, se você for o foco e houver aliados para cobrir a volta.'))
  if (heal.length && ![...core,...later,...alt].some(b=>b.id===healCut.id)) alt.unshift(healCut)
  if (ap && !physical.length && !basic.length) {
    const physicalOnly = [6333,3742,3143]
    for (let i=alt.length-1;i>=0;i--) if (physicalOnly.includes(alt[i].id)) alt.splice(i,1)
  }
  if (access) alt.unshift(buy(6631,'Substitua Youmuu se faltar vida para sobreviver ao primeiro contato ou se o alvo escapar após seu W.'))
  if (enemies.includes('Malzahar') || enemies.includes('Skarner')) alt.unshift(buy(3140,'Antecipe contra supressão se ela sempre impedir seu Q. Troque o último item situacional enquanto precisar da bandana.'))
  return {core,later,optional:alt.slice(0,3),runes:setupRunes(c,true)}
}
