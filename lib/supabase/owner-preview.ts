// Server callers only. The public navigation flag is not an authorization decision.
// Source-only paper preview gate; no broker, database write, or provider configuration.
type Env = Readonly<Record<string, string | undefined>>
type Mode = {kind:'legacy'} | {kind:'held'} | {
  kind:'owner', ownerId:string, projectRef:string, url:string, publishableKey:string
}
type Decision = {kind:'next'} | {kind:'redirect', to:'/auth/login'|'/traderoom'} |
  {kind:'deny',status:401|403|404|405|503}
type PathKind='static'|'login'|'root'|'read'|'demo'|'private-asset'|'deny'
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const ref = /^[a-z0-9]{20}$/
const publicAssets = new Set([
  '/favicon.ico','/images/tradeswarm-logo.jpg',
  '/traderoom-ui/fonts/Orbitron.ttf','/traderoom-ui/fonts/Inter.ttf','/traderoom-ui/fonts/JetBrainsMono.ttf'
])
const privateAssets = new Set([
  '/traderoom-ui/models/robot.glb','/traderoom-ui/models/workstation.glb',
  '/traderoom-ui/models/library.glb','/traderoom-ui/models/architecture.glb'
])
const object = (value:unknown):value is Record<string,unknown> => typeof value==='object' && value!==null
export function ownerPreviewMode(env:Env):Mode {
  const a=env.TRADEROOM_OWNER_PREVIEW,b=env.NEXT_PUBLIC_TRADEROOM_OWNER_PREVIEW
  // No flag configured is the historical app. A partial or malformed opt-in
  // never falls through to the legacy surface. No live/production activation.
  if((a===undefined||a==='')&&(b===undefined||b===''))return {kind:'legacy'}
  if(a!=='true'||b!=='true'||env.VERCEL_ENV!=='preview')return {kind:'held'}
  const ownerId=env.TRADEROOM_OWNER_USER_ID, projectRef=env.TRADEROOM_OWNER_PREVIEW_PROJECT_REF
  const url=env.NEXT_PUBLIC_SUPABASE_URL, key=env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  // The project identity must be operator-pinned and the URL must be canonical.
  // Owner preview requires modern publishable key; never accept a privileged key.
  if(!ownerId||!uuid.test(ownerId)||!projectRef||!ref.test(projectRef)||
     url!=='https://'+projectRef+'.supabase.co'||!key||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return {kind:'held'}
  return {kind:'owner',ownerId,projectRef,url,publishableKey:key}
}
export function legacyMiddlewareExcluded(path:string){
  return /^\/(?:_next\/static|_next\/image|favicon.ico)/.test(path)||/\.(?:svg|png|jpg|jpeg|gif|webp)$/.test(path)
}
export function ownerPreviewPath(path:string):PathKind {
  // No URL normalization tricks, query/body-controlled roles, suffix exceptions,
  // or broad /api allowlist. Static Next bundles contain no private plan/config.
  if(!path.startsWith('/')||path.includes('//')||!/^[a-zA-Z0-9_./-]+$/.test(path)||path.split('/').some(p=>p==='.'||p==='..'))return 'deny'
  if(publicAssets.has(path)||path.startsWith('/_next/static/'))return 'static'
  if(privateAssets.has(path))return 'private-asset'
  if(path==='/auth/login')return 'login'
  if(path==='/')return 'root'
  if(path==='/api/traderoom/demo-replay')return 'demo'
  if(path==='/traderoom'||path==='/traderoom/floor-two'||/^\/traderoom\/(?:floor|desks|research|decisions|ledger|lab|receipts|ops)$/.test(path)||
     /^\/traderoom\/desks\/(?:equities|options|crypto|intelligence|risk|execution|lab|reconciliation|swarm)(?:\/[a-z0-9-]+)?$/.test(path)||
     /^\/traderoom\/receipts\/FIXTURE-R-[0-9]{3}$/.test(path))return 'read'
  return 'deny'
}
export function isExactPreviewOwner(mode:Mode,user:unknown):boolean {
  return mode.kind==='owner'&&object(user)&&user.id===mode.ownerId&&
    user.is_anonymous!==true&&typeof user.email_confirmed_at==='string'&&
    user.email_confirmed_at!==''&&object(user.app_metadata)&&
    user.app_metadata.traderoom_preview_role==='owner'
}
// Call verify only for an allowlisted signed-in/read or auth page. Cookies and
// identity are provided by the regular Supabase getUser(), never request headers.
export async function ownerPreviewDecision(mode:Mode,path:string,method:string,verify:()=>Promise<{user:unknown,error:unknown}>):Promise<Decision>{
  const type=ownerPreviewPath(path)
  if(mode.kind==='legacy')throw Error('owner preview decision must not intercept legacy mode')
  if(method!=='GET'&&method!=='HEAD')return {kind:'deny',status:405}
  if(type==='static')return {kind:'next'}
  if(mode.kind==='held')return {kind:'deny',status:503}
  if(type==='deny')return {kind:'deny',status:404}
  try {
    const result=await verify()
    if(result.user!==null&&result.user!==undefined){
      if(result.error||!isExactPreviewOwner(mode,result.user))return {kind:'deny',status:403}
      return type==='login'||type==='root'?{kind:'redirect',to:'/traderoom'}:{kind:'next'}
    }
    if(type==='login')return {kind:'next'}
    if(type==='demo'||type==='private-asset')return {kind:'deny',status:401}
    return {kind:'redirect',to:'/auth/login'}
  }catch{
    return type==='login'?{kind:'next'}:{kind:'deny',status:503}
  }
}
