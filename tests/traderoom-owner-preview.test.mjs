import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {ownerPreviewMode,legacyMiddlewareExcluded,ownerPreviewPath,isExactPreviewOwner,ownerPreviewDecision} from '../lib/supabase/owner-preview.ts'
const projectRef='fictionaltestproject'
const ownerId='00000000-0000-4000-8000-000000000001'
const env={
 TRADEROOM_OWNER_PREVIEW:'true',NEXT_PUBLIC_TRADEROOM_OWNER_PREVIEW:'true',VERCEL_ENV:'preview',
 TRADEROOM_OWNER_USER_ID:ownerId,TRADEROOM_OWNER_PREVIEW_PROJECT_REF:projectRef,
 NEXT_PUBLIC_SUPABASE_URL:'https://'+projectRef+'.supabase.co',NEXT_PUBLIC_SUPABASE_ANON_KEY:'sb_publishable_fixture-only'
}
const mode=ownerPreviewMode(env)
const owner={id:ownerId,email_confirmed_at:'2026-12-31T00:00:00Z',is_anonymous:false,app_metadata:{traderoom_preview_role:'owner'}}
const other={...owner,id:'00000000-0000-4000-8000-000000000002'}
const decide=async(path,method='GET',user=owner,m=mode,error=null)=>{
 let calls=0;const decision=await ownerPreviewDecision(m,path,method,async()=>{calls++;return {user,error}})
 return {decision,calls}
}
const denial=status=>({kind:'deny',status})
const next={kind:'next'}
test('only exact preview configuration activates, missing/malformed opt-ins fail closed',()=>{
 assert.deepEqual(ownerPreviewMode({}),{kind:'legacy'})
 assert.deepEqual(ownerPreviewMode({TRADEROOM_OWNER_PREVIEW:'',NEXT_PUBLIC_TRADEROOM_OWNER_PREVIEW:''}),{kind:'legacy'})
 assert.equal(mode.kind,'owner')
 for(const key of Object.keys(env)){
  assert.deepEqual(ownerPreviewMode({...env,[key]:undefined}),{kind:'held'},key)
  assert.deepEqual(ownerPreviewMode({...env,[key]:'not-the-approved-setting'}),{kind:'held'},key)
 }
 for(const patch of [{VERCEL_ENV:'production'},{VERCEL_ENV:'development'},{NEXT_PUBLIC_SUPABASE_URL:'https://another-project.example'},{NEXT_PUBLIC_SUPABASE_URL:env.NEXT_PUBLIC_SUPABASE_URL+'/'},{NEXT_PUBLIC_SUPABASE_ANON_KEY:'sb_secret_fixture'},{TRADEROOM_OWNER_USER_ID:'not-a-uuid'}]){
  assert.equal(ownerPreviewMode({...env,...patch}).kind,'held')
 }
})
test('default legacy static exclusions reproduce old route matcher',()=>{
 const before=/^\/(?!(?:_next\/static|_next\/image|favicon.ico|.*\.(?:svg|png|jpg|jpeg|gif|webp)$)).*/
 for(const p of ['/','/auth/login','/api/trade','/api/trade.svg','/trade.png','/traderoom-ui/models/robot.glb','/favicon.ico','/_next/static/chunks/x.js','/_next/image','/images/test.jpg','/path/a.webp']){
  assert.equal(legacyMiddlewareExcluded(p),!before.test(p),p)
 }
})
test('exact read page, private assets and harmless public assets remain readable',async()=>{
 for(const p of ['/traderoom','/traderoom/floor','/traderoom/desks','/traderoom/desks/equities/stock-trend-research','/traderoom/desks/options','/traderoom/ledger','/traderoom/ops','/traderoom/receipts/FIXTURE-R-001','/api/traderoom/demo-replay','/traderoom-ui/models/robot.glb']){
  assert.deepEqual(await decide(p),{decision:next,calls:1},p)
  assert.deepEqual(await decide(p,'HEAD'),{decision:next,calls:1},p)
 }
 for(const p of ['/images/tradeswarm-logo.jpg','/traderoom-ui/fonts/Inter.ttf','/_next/static/chunks/main.js','/favicon.ico']){
  assert.deepEqual(await decide(p,'GET',null),{decision:next,calls:0},p)
 }
})
test('legacy pages, APIs, private cohorts and unsafe suffix/normalization are denied before auth',async()=>{
 const paths=['/trade','/war-room','/markets','/ops','/account/billing','/auth/sign-up','/auth/sign-up-success','/api/trade','/api/trade/submit','/api/trade.svg','/api/scan','/api/internal','/api/analyze','/api/watchlist','/api/traderoom/local-cohort','/traderoom/local-cohort','/traderoom/local-cohort/a','/traderoom/other','/traderoom/ledger/foo','/api/traderoom/demo-replay/','/traderoom//ledger','/traderoom/%2fledger','/traderoom/desks/../ledger','/traderoom/./ops','/_next/image','/traderoom-ui/models/unknown.glb','/TRADEROOM']
 for(const p of paths){
  assert.equal(ownerPreviewPath(p),'deny',p)
  assert.deepEqual(await decide(p),{decision:denial(404),calls:0},p)
 }
 for(const m of ['POST','PUT','PATCH','DELETE','OPTIONS','TRACE'])for(const p of [...paths,'/','/auth/login','/traderoom','/api/traderoom/demo-replay','/_next/static/chunks/main.js']){
  assert.deepEqual(await decide(p,m),{decision:denial(405),calls:0},m+' '+p)
 }
})
test('owner proof is configured UUID AND trusted owner app role, never request or user metadata',async()=>{
 for(const u of [other,{...owner,is_anonymous:true},{...owner,email_confirmed_at:null},{...owner,app_metadata:{},user_metadata:{traderoom_preview_role:'owner'}},{...owner,app_metadata:{traderoom_preview_role:'staff'}},{...other,user_metadata:{id:ownerId,traderoom_preview_role:'owner'}}]){
  assert.equal(isExactPreviewOwner(mode,u),false)
  for(const p of ['/auth/login','/','/traderoom','/api/traderoom/demo-replay'])assert.deepEqual(await decide(p,'GET',u),{decision:denial(403),calls:1})
 }
 assert.equal(isExactPreviewOwner(mode,owner),true)
 assert.deepEqual(await decide('/traderoom','GET',owner,mode,{message:'fixture provider error'}),{decision:denial(403),calls:1})
})
test('missing session can reach only login; authenticated owner redirected off login and root',async()=>{
 assert.deepEqual(await decide('/auth/login','GET',null),{decision:next,calls:1})
 assert.deepEqual(await decide('/','GET',null),{decision:{kind:'redirect',to:'/auth/login'},calls:1})
 assert.deepEqual(await decide('/traderoom','GET',null),{decision:{kind:'redirect',to:'/auth/login'},calls:1})
 for(const p of ['/api/traderoom/demo-replay','/traderoom-ui/models/robot.glb'])assert.deepEqual(await decide(p,'GET',null),{decision:denial(401),calls:1})
 for(const p of ['/auth/login','/'])assert.deepEqual(await decide(p),{decision:{kind:'redirect',to:'/traderoom'},calls:1})
})
test('held config denies sensitive surfaces and never invokes provider; provider exception fails closed',async()=>{
 for(const p of ['/auth/login','/','/traderoom','/api/traderoom/demo-replay','/war-room','/api/trade'])assert.deepEqual(await decide(p,'GET',owner,{kind:'held'}),{decision:denial(503),calls:0})
 assert.deepEqual(await ownerPreviewDecision(mode,'/traderoom','GET',async()=>{throw Error('fixture unavailable')}),denial(503))
 assert.deepEqual(await ownerPreviewDecision(mode,'/api/traderoom/demo-replay','GET',async()=>{throw Error('fixture unavailable')}),denial(503))
})
test('source wiring: catch-all matcher, early legacy-only static exclusion, provider getUser and no-store for owner gate',async()=>{
 const root=await readFile(new URL('../middleware.ts',import.meta.url),'utf8')
 const lib=await readFile(new URL('../lib/supabase/middleware.ts',import.meta.url),'utf8')
 assert.match(root,/matcher:\s*\['\/:path\*'\]/)
 assert.match(root,/mode.kind==='legacy'&&legacyMiddlewareExcluded/)
 assert.match(lib,/if\(mode.kind!=='legacy'\)return updateOwnerPreview/)
 assert.match(lib,/client.auth.getUser\(\)/)
 assert.match(lib,/url.search=''/)
 assert.match(lib,/private, no-store, max-age=0/)
 assert.doesNotMatch(lib,/auth\.getSession\(/)
 assert.doesNotMatch(lib,/request\.headers\.get\(/)
})
