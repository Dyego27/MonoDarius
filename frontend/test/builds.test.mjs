import test from 'node:test'
import assert from 'node:assert/strict'
import catalogData from '../../backend/src/main/resources/codex.json' with { type: 'json' }
import { analyze, lanes } from '../src/planner.ts'
import { laneBuild, teamBuild, items } from '../src/builds.ts'
import { initDraft, withOpponent } from '../src/domain.ts'

const {catalog} = catalogData
const champions = catalog.champions.map(c => c.id).filter(id=>id!=='Darius')
const demo = {allies:['Vi','Viktor','Jinx','Nautilus'],enemies:['Mordekaiser','Kindred','Ahri','Caitlyn','Janna']}
const plan = draft => analyze(draft,catalog)
const ids = list => list.map(b=>b.id)
function check(build) {
  const {primary,minors,shards} = build.runes
  assert.deepEqual([primary.length,minors.length,shards.length],[4,2,3])
  const active = [...build.core,...(build.later??[])]
  assert.equal(active.length,build.later?6:2)
  assert.equal(ids(active).filter(id=>[3047,3111,3009].includes(id)).length,1)
  const all = [...active,...build.optional,...(build.early??[])]
  assert.equal(new Set(ids(all)).size,all.length)
  assert.ok(build.optional.length>=1)
  for(const b of all) assert.ok(items[b.id] && b.text && !b.text.includes('undefined'))
}
test('Todos os adversários possuem janela, pós-6 e duas páginas completas',()=>{
  assert.deepEqual(new Set(Object.keys(lanes)),new Set(champions))
  for (const key of ['title','trade','ult']) assert.equal(new Set(Object.values(lanes).map(o=>o[key])).size,champions.length)
  for(const id of champions) {
    const ctx=plan(initDraft(id))
    check(laneBuild(ctx))
    check(teamBuild(ctx))
  }
})
test('Quatro ranged trocam Ignite por Ghost e priorizam o pickoff',()=>{
  const ctx=plan(demo)
  assert.equal(ctx.plan.laneSpell,'Ignite')
  assert.equal(ctx.plan.spell,'Ghost')
  assert.equal(ctx.plan.ranged.length,4)
  assert.match(ctx.plan.strategy,/pickoff/)
  assert.match(ctx.plan.opening,/Vi.*Nautilus/)
  assert.equal(teamBuild(ctx).core[0].id,3142)
  assert.deepEqual(laneBuild(ctx),laneBuild(plan(initDraft('Mordekaiser'))))
})
test('Controle, proteção, cura e crítico alteram o plano',()=>{
  const ctx=plan({...demo,enemies:['Tryndamere','Warwick','Yasuo','Draven','Soraka']})
  assert.match(ctx.plan.strategy,/Proteja Jinx/)
  const t=teamBuild(ctx)
  for(const item of [3143,6609]) assert.ok(ids([...t.core,...t.later]).includes(item))
  assert.equal(laneBuild(plan(initDraft('DrMundo'))).early[1].id,3123)
  assert.equal(laneBuild(plan(initDraft('Vayne'))).early[0].id,1054)
  assert.notEqual(teamBuild(ctx).runes.secondary,teamBuild(plan(demo)).runes.secondary)
  assert.deepEqual(withOpponent(demo,'Vi').allies,['','Viktor','Jinx','Nautilus'])
})
test('Inventários de 2.064 drafts completos, sem duplicatas ou botas extras',()=>{
  for(let n=0;n<champions.length*12;n++) {
    const step = 2*Math.floor(n/champions.length)+1
    const picks=Array.from({length:9},(_,k)=>champions[(n+k*step)%champions.length])
    const ctx=plan({enemies:picks.slice(0,5),allies:picks.slice(5)})
    assert.equal(ctx.complete,true)
    assert.ok(!JSON.stringify(ctx.plan).includes('undefined'))
    check(teamBuild(ctx))
  }
})

test('Os 84 ranged mantêm Feitiçaria com mobilidade na rota e no 5v5',()=>{
  const ranged=Object.keys(catalog.ranged)
  assert.equal(ranged.length,84)
  assert.equal(new Set(Object.values(catalog.ranged).map(x=>x.chase)).size,ranged.length)
  for (const id of ranged) {
    const allies=['Vi','Viktor','Jinx','Nautilus','Maokai'].filter(c=>c!==id).slice(0,4)
    const enemies=[id,...['Zac','Zed','Nilah','Braum','Ornn'].filter(c=>c!==id).slice(0,4)]
    const solo=plan(initDraft(id))
    const full=plan({allies,enemies})
    assert.ok(catalog.matchups[id]?.difficulty ?? catalog.ranged[id].difficulty)
    assert.equal(solo.plan.spell,'Ghost')
    for (const build of [laneBuild(solo),teamBuild(solo),teamBuild(full)]) {
      const r=build.runes
      assert.equal(r.tree,'Feitiçaria',id)
      assert.deepEqual(r.primary,['Avanço da Tempestade','Manto de Nimbus','Celeridade','Tempestade Crescente'])
      assert.equal(r.secondary,'Determinação')
      assert.match(r.classic,/Ímpeto Gradual/)
      assert.ok(r.reason.includes(catalog.ranged[id].chase))
      assert.doesNotMatch(JSON.stringify(r),/Agilidade nos Pés/)
    }
  }
  assert.doesNotMatch(JSON.stringify(catalog.notes),/Agilidade nos Pés/)
  assert.equal(laneBuild(plan(initDraft('Jax'))).runes.primary[0],'Conquistador')
})

test('Varus tem níveis, wave, rota de gank e janela contra a corrente',()=>{
  const match=plan(initDraft('Varus'))
  assert.equal(match.rangedGuide.difficulty,'MUITO_DIFICIL')
  assert.equal(match.rangedGuide.start,'Q → E → W')
  assert.match(match.rangedGuide.wave,/Nível 1/)
  assert.match(match.rangedGuide.gank,/selva/)
  assert.match(match.plan.spellReason,/Flash.*R/)
  assert.match(match.lane.ult,/corrente/)
  assert.ok(ids(laneBuild(match).core).includes(3047))
})

test('Mesmo um atacante físico mantém Galvanizadas, Sterak e o fragmento contra controle',()=>{
  for (const enemies of [demo.enemies,['Gragas','Zac','Ahri','Varus','Lulu']]) {
    const c=plan({...demo,enemies})
    const b=teamBuild(c)
    assert.ok(ids(b.core).includes(3047))
    assert.ok(ids([...b.core,...b.later]).includes(3053))
    assert.match(b.runes.shards[2],/Tenacidade/)
    assert.ok(!ids([...b.core,...b.optional,...b.later]).includes(3111))
  }
  const ap=teamBuild(plan({...demo,enemies:['Gragas','Elise','Ahri','Ziggs','Lux']}))
  assert.ok(ids(ap.core).includes(3111))
})

test('O plano muda conforme a iniciação aliada e alerta sobre a ult de Kindred',()=>{
  const c=plan(demo)
  assert.match(c.plan.danger,/Janna.*Kindred/)
  assert.equal(c.priority,'Mobilidade')
  const other=plan({...demo, allies:['Graves','Zed','Ezreal','Sona']})
  assert.equal(other.verdict,'Draft difícil')
  assert.match(other.plan.opening,/Sem iniciação.*Graves/)
  assert.notEqual(other.plan.opening,c.plan.opening)
})
