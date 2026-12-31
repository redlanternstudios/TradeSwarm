import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { accountError } from './auth-errors.ts'

test('network failure remains truthful for sign-in and uncertain signup',()=>{
  for(const error of [new TypeError('Failed to fetch'),{name:'AuthRetryableFetchError',message:'backend detail'},{status:503},{message:'Network request failed' }]){
    assert.match(accountError(error,'signin'),/sign-in service couldn’t be reached/)
    assert.match(accountError(error,'signup'),/couldn’t confirm your account was created/)
    assert.doesNotMatch(accountError(error,'signup'),/backend detail|Failed to fetch/)
  }
})
test('credential, verification and rate-limit messages are distinct and safe',()=>{
  assert.match(accountError({code:'invalid_credentials'},'signin'),/email or password was not accepted/)
  assert.match(accountError({code:'email_not_confirmed'},'signin'),/verify your email/)
  assert.match(accountError({status:429},'signup'),/Too many attempts/)
  assert.doesNotMatch(accountError({message:'internal endpoint foo.bar'},'signin'),/foo.bar/)
  assert.match(accountError(null,'signup'),/couldn’t confirm/)
})
test('cosmetic preview default retains normal links and exact provider methods, not an auth gate',()=>{
  const login=readFileSync(new URL('./login/page.tsx',import.meta.url),'utf8')
  const signup=readFileSync(new URL('./sign-up/page.tsx',import.meta.url),'utf8')
  assert.match(login,/NEXT_PUBLIC_TRADEROOM_OWNER_PREVIEW === "true"/)
  assert.match(login,/ownerPreview\s*\?[^:]+:<|ownerPreview\s*\?[^:]+:\s*<p/s)
  assert.match(login,/href="\/auth\/sign-up"/)
  assert.match(login,/supabase\.auth\.signInWithPassword\(\{\s*email,\s*password,/)
  assert.match(login,/router\.push\("\/"\)/)
  assert.match(signup,/supabase\.auth\.signUp\(\{\s*email,\s*password,\s*options:/)
  assert.match(signup,/process\.env\.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL/)
  assert.match(signup,/router\.push\("\/auth\/sign-up-success"\)/)
  assert.match(signup,/if \(password !== confirmPassword\)/)
  assert.match(signup,/if \(password.length < 6\)/)
  for(const source of [login,signup]){
    assert.match(source,/try \{\s*const supabase = createClient\(\)/)
    assert.match(source,/finally \{\s*setIsLoading\(false\)/)
  }
})
