import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {runInThisContext} from 'node:vm'
import ts from 'typescript'
const require=createRequire(import.meta.url)
const {NextRequest,NextResponse}=require('next/server')
const jsx=require('react/jsx-runtime')
const ownerId='00000000-0000-4000-8000-000000000001'
const projectRef='fictionaltestproject'
const env={TRADEROOM_OWNER_PREVIEW:'true',NEXT_PUBLIC_TRADEROOM_OWNER_PREVIEW:'true',VERCEL_ENV:'preview',TRADEROOM_OWNER_USER_ID:ownerId,TRADEROOM_OWNER_PREVIEW_PROJECT_REF:projectRef,NEXT_PUBLIC_SUPABASE_URL:'https://'+projectRef+'.supabase.co',NEXT_PUBLIC_SUPABASE_ANON_KEY:'sb_publishable_fixture-only'}
const owner={id:ownerId,email_confirmed_at:'2026-12-31T00:00:00Z',is_anonymous:false,app_metadata:{traderoom_preview_role:'owner'}}
const foreign={...owner,id:'00000000-0000-4000-8000-000000000002'}
const root=new URL('../',import.meta.url)
function load(file, deps={},environment=env){
 const raw=readFileSync(new URL(file,root),'utf8')
 const transformed=ts.transpileModule(raw,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},reportDiagnostics:true})
 assert.equal(transformed.diagnostics?.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,file)
 const module={exports:{}}
 const fn=runInThisContext('(function(require,module,exports,process){'+transformed.outputText+'\n})',{filename:file})
 fn(k=>{if(Object.hasOwn(deps,k))return deps[k];throw new Error('Unexpected dependency '+k)},module,module.exports,{env:environment})
 return module.exports
}
const policy=load('lib/supabase/owner-preview.ts')
const held={...env,TRADEROOM_OWNER_USER_ID:undefined}
const forged={...owner,app_metadata:{},user_metadata:{traderoom_preview_role:'owner'}}
const request=(path,method='GET')=>new NextRequest(new URL(path,'https://paper-fixture.example'),{method,headers:{cookie:'fixture_old=old','x-owner-id':ownerId}})
function fixture({environment=env,user=owner,error=null,throws=false}={}){
 let provider=0,client=0,snapshots=0
 const getUser=async()=>{provider++;if(throws)throw new Error('fixture failure');return {data:{user},error}}
 const server={createClient:async()=>{client++;return {auth:{getUser}}}}
 const sdk={createServerClient:(url,key,{cookies})=>{
   client++;assert.equal(url,environment.NEXT_PUBLIC_SUPABASE_URL);assert.equal(key,environment.NEXT_PUBLIC_SUPABASE_ANON_KEY)
   assert.equal(cookies.getAll().find(c=>c.name==='fixture_old')?.value,'old')
   return {auth:{getUser:async()=>{cookies.setAll([{name:'fixture_refresh',value:'new',options:{httpOnly:true,path:'/'}}]);return getUser()}}}
 }}
 const lib=load('lib/supabase/middleware.ts',{'@supabase/ssr':sdk,'next/server':{NextResponse},'./owner-preview':policy},environment)
 const middleware=load('middleware.ts',{'@/lib/supabase/middleware':lib,'@/lib/supabase/owner-preview':policy,'next/server':{NextResponse}},environment)
 const route=load('app/api/traderoom/demo-replay/route.ts',{
  '@/lib/supabase/server':server,'@/lib/supabase/owner-preview':policy,
  '../../../traderoom/replay-transport':{validReplayNonce:n=>n==='fixture-nonce',createReplaySnapshot:n=>{snapshots++;return {fixture:n}}}
 },environment)
 const notFound=()=>{throw new Error('FIXTURE_NOT_FOUND')}
 const page=load('app/traderoom/[[...segments]]/page.tsx',{
  '../TradeRoom':{__esModule:true,default:()=>null},'next/navigation':{notFound},'@/lib/supabase/server':server,
  '@/lib/supabase/owner-preview':policy,'../model':{resolveTradeRoomRoute:()=>({valid:true})},
  '../workspace':{parseReplayBookmark:()=>({view:'fixture',cursor:0})},'react/jsx-runtime':jsx
 },environment)
 return {mw:middleware.middleware,route:route.GET,page:page.default,counts:()=>({client,provider,snapshots})}
}
const readPage=(f,segments=[])=>f.page({params:Promise.resolve({segments}),searchParams:Promise.resolve({})})
const api='/api/traderoom/demo-replay?nonce=fixture-nonce'
const counts=(client=0,provider=0,snapshots=0)=>({client,provider,snapshots})
const nochache=r=>assert.equal(r.headers.get('cache-control'),'private, no-store, max-age=0')
test('actual middleware with NextRequest/NextResponse: owner gets continuation and refreshed cookie',async()=>{
 const f=fixture();const r=await f.mw(request('/traderoom'));assert.equal(r.status,200);assert.equal(r.headers.get('x-middleware-next'),'1')
 nochache(r);assert.match(r.cookies.get('fixture_refresh')?.value??'',/^new$/);assert.deepEqual(f.counts(),counts(1,1))
})
test('actual middleware: missing user redirected off protected page, exact login remains visible, redirect strips query',async()=>{
 for(const [path,status,next] of [['/traderoom?next=legacy',307,'https://paper-fixture.example/auth/login'],['/auth/login',200,null]]){
  const f=fixture({user:null});const r=await f.mw(request(path));assert.equal(r.status,status);assert.equal(r.headers.get('location'),next);nochache(r);assert.equal(r.cookies.get('fixture_refresh')?.value,'new');assert.deepEqual(f.counts(),counts(1,1))
 }
})
test('actual middleware: unauthorized roles denied, no access to legacy routes and held provider never consulted',async()=>{
 for(const user of [foreign,forged,{...owner,is_anonymous:true},{...owner,email_confirmed_at:null}]){
  const f=fixture({user});const r=await f.mw(request('/traderoom'));assert.equal(r.status,403);nochache(r);assert.deepEqual(f.counts(),counts(1,1))
 }
 for(const [path,method,status] of [['/api/trade.svg','GET',404],['/war-room','GET',404],['/auth/sign-up','GET',404],['/api/traderoom/demo-replay','POST',405]]){
  const f=fixture();const r=await f.mw(request(path,method));assert.equal(r.status,status);nochache(r);assert.deepEqual(f.counts(),counts())
 }
 const f=fixture({environment:held});assert.equal((await f.mw(request('/traderoom'))).status,503);assert.deepEqual(f.counts(),counts())
})
test('actual middleware: legacy static exclusions retain old matcher wildcard and do not authenticate static files',async()=>{
 for(const path of ['/faviconXico','/api/trade.svg','/_next/static/main.js']){
  const f=fixture({environment:{}});const r=await f.mw(request(path));assert.equal(r.status,200);assert.equal(r.headers.get('x-middleware-next'),'1');assert.deepEqual(f.counts(),counts())
 }
})
test('direct actual replay route: owner before nonce and fixture snapshot',async()=>{
 const f=fixture();const r=await f.route(request(api));assert.equal(r.status,200);assert.deepEqual(await r.json(),{fixture:'fixture-nonce'});nochache(r)
 assert.deepEqual(f.counts(),counts(1,1,1))
 const g=fixture();assert.equal((await g.route(request('/api/traderoom/demo-replay?nonce=invalid'))).status,400);assert.deepEqual(g.counts(),counts(1,1))
})
test('direct actual replay route: held/foreign/forged/missing/provider failure cannot generate any snapshot',async()=>{
 for(const [opts,status,expected] of [[{environment:held},503,counts()],[{user:foreign},403,counts(1,1)],[{user:forged},403,counts(1,1)],[{user:null},401,counts(1,1)],[{throws:true},503,counts(1,1)],[{error:new Error('fixture')},401,counts(1,1)]]){
  const f=fixture(opts);const r=await f.route(request(api));assert.equal(r.status,status);nochache(r);assert.deepEqual(f.counts(),expected)
 }
 const f=fixture();assert.equal((await f.route(request('/api/legacy?nonce=fixture-nonce'))).status,404);assert.deepEqual(f.counts(),counts())
})
test('direct actual page: owner renders; held, unsafe path, foreign, forged, missing and provider error fail closed',async()=>{
 const f=fixture();assert.deepEqual((await readPage(f,['ledger'])).props.segments,['ledger']);assert.deepEqual(f.counts(),counts(1,1))
 for(const [opts,path,expected] of [[{environment:held},[],counts()],[{},['ledger','..'],counts()],[{user:foreign},[],counts(1,1)],[{user:forged},[],counts(1,1)],[{user:null},[],counts(1,1)],[{throws:true},[],counts(1,1)],[{error:new Error('fixture')},[],counts(1,1)]]){
  const g=fixture(opts);await assert.rejects(readPage(g,path),/FIXTURE_NOT_FOUND/);assert.deepEqual(g.counts(),expected)
 }
})
test('legacy page and replay preserve original scope; owner-only flag does not affect unconfigured app',async()=>{
 const f=fixture({environment:{},user:foreign});assert.ok(await readPage(f,['ledger']));assert.deepEqual(f.counts(),counts())
 assert.equal((await f.route(request(api))).status,200);assert.deepEqual(f.counts(),counts(1,1,1))
 const g=fixture({environment:{},user:null});assert.equal((await g.route(request(api))).status,401);assert.deepEqual(g.counts(),counts(1,1))
})
