import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { ownerPreviewDecision, ownerPreviewMode } from './owner-preview'

async function updateOwnerPreview(request:NextRequest,mode:ReturnType<typeof ownerPreviewMode>){
  let response=NextResponse.next({request})
  const decision=await ownerPreviewDecision(mode,request.nextUrl.pathname,request.method,async()=>{
    if(mode.kind!=='owner')throw Error('owner preview held')
    const client=createServerClient(mode.url,mode.publishableKey,{
      cookies:{
        getAll(){return request.cookies.getAll()},
        setAll(cookiesToSet){
          cookiesToSet.forEach(({name,value})=>request.cookies.set(name,value))
          response=NextResponse.next({request})
          cookiesToSet.forEach(({name,value,options})=>response.cookies.set(name,value,options))
        }
      }
    })
    const {data,error}=await client.auth.getUser()
    return {user:data.user,error}
  })
  let result=response
  if(decision.kind==='redirect'){
    const url=request.nextUrl.clone()
    url.pathname=decision.to
    url.search=''
    result=NextResponse.redirect(url)
  }else if(decision.kind==='deny'){
    result=new NextResponse(decision.status===503?'Paper preview unavailable':'Unavailable',{status:decision.status})
  }
  if(result!==response)for(const cookie of response.cookies.getAll())result.cookies.set(cookie)
  result.headers.set('Cache-Control','private, no-store, max-age=0')
  result.headers.set('X-Content-Type-Options','nosniff')
  return result
}

export async function updateSession(request: NextRequest,mode=ownerPreviewMode(process.env)) {
  if(mode.kind!=='legacy')return updateOwnerPreview(request,mode)
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          )
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Protect the main app - redirect to login if not authenticated
  if (
    !user &&
    !request.nextUrl.pathname.startsWith('/auth') &&
    request.nextUrl.pathname !== '/'
  ) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    return NextResponse.redirect(url)
  }

  // Redirect logged in users away from auth pages
  if (user && request.nextUrl.pathname.startsWith('/auth')) {
    const url = request.nextUrl.clone()
    url.pathname = '/war-room'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

