import { updateSession } from '@/lib/supabase/middleware'
import { legacyMiddlewareExcluded, ownerPreviewMode } from '@/lib/supabase/owner-preview'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const mode=ownerPreviewMode(process.env)
  // Mirror the historical static/image exclusions when completely unconfigured.
  if(mode.kind==='legacy'&&legacyMiddlewareExcluded(request.nextUrl.pathname))return NextResponse.next()
  return await updateSession(request,mode)
}

// In owner-preview mode all paths must pass the allowlist, even dot-suffixed
// legacy APIs. The prior exclusions are preserved above in legacy mode only.
export const config = { matcher: ['/:path*'] }
