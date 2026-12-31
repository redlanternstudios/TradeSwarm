/** Standalone synthetic preview integrity check; no application or network access. */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
const html=fs.readFileSync(new URL('../public/traderoom/index.html',import.meta.url),'utf8')
const source=html.match(/<script id="fixture" type="application\/json">([\s\S]*?)<\/script>/)?.[1]
assert.ok(source)
const fixture=JSON.parse(source)
test('exact synthetic fixture fingerprint and ordered stable event IDs',()=>{
 const sha=createHash('sha256').update(source).digest('hex')
 assert.ok(html.includes('title="'+sha+'"'))
 assert.deepEqual(fixture.events.map(e=>e.id),Array.from({length:12},(_,i)=>'DEMO-'+String(i+1).padStart(3,'0')))
 assert.equal(fixture.events[0].agent,'ROBBY')
 assert.equal(fixture.events.at(-1).agent,'SRE')
 assert.equal(fixture.events.at(-1).state,'idle')
})
test('five named pods and exact twelve roles each have an interactive seat',()=>{
 const roles=['ROBBY','DATA','RESEARCHER','TRUTH','FINANCE','LEGAL','BACKEND','QA','SUPERVISOR','SRE','LIBRARIAN','ANALYTICS'].sort()
 assert.deepEqual(fixture.roster.map(a=>a.id).sort(),roles)
 assert.deepEqual(fixture.events.map(a=>a.agent).sort(),roles)
 assert.equal(new Set(fixture.roster.map(a=>a.pod)).size,5)
 assert.equal([...html.matchAll(/class="seat" data-agent="([^"]+)" role="button" tabindex="0"/g)].length,12)
 assert.match(html,/id="mobile-agent"/)
})
test('bounded concept has no network, storage, trade, or broker execution controls',()=>{
 assert.match(html,/connect-src 'none'/)
 assert.doesNotMatch(html,/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|localStorage|sessionStorage)\s*\(/)
 assert.doesNotMatch(html,/\/api\/trade|sendOrder|placeOrder|brokerKey|apiKey/)
 assert.doesNotMatch(html,/<(?:script|link|img)\b[^>]*(?:src|href)=["']https?:/i)
 assert.match(html,/DEMO · SYNTHETIC/)
 assert.match(html,/Ledger not connected/)
 assert.match(html,/No trades,/)
})
