# TradeRoom v1 UI — review draft

New protected route /traderoom and scoped visual assets only. The existing authentication middleware remains unchanged. Real WebGL geometry, three equal research desks, global intelligence, council, risk, execution, lab and reconciliation. All events are synthetic replay examples; no market prices, live events, balances, brokerage accesses, or orders are connected. The held view does not substitute demo values. No production deployment.

## Review gates

- Existing logo byte-for-byte unchanged (blob 822747db51317d69d387c2bda4e8830f1d662677).
- Scoped locked brand tokens and licensed, locally hosted Orbitron, Inter and JetBrains Mono (licenses included). Font files pulled from official google/fonts repository and matched upstream blobs.
- Frozen v1 event consumer validates input, rejects foreign runs, gap and duplicate events, marks server-snapshot refresh needed and derives freshness as a separate check. No live transport or control is bound. Demo descriptions are not a backend inference. No actual chat/call event is simulated as a conversation.
- Keyboard-accessible controls and fallback desk/agent selects, reduced motion, explicit synthetic provenance. Mobile check and visual acceptance remain review gates.
- A separate browser fixture copies this exact route, assets and root layout without production authentication so screenshots and functionality can be tested credential-free. It is not a public route or production auth test.
- Unit tests: `node --test app/traderoom/model.test.mjs app/traderoom/wire.test.mjs` (Node 22+ type stripping).
- Repository governance lint: `node scripts/governance-lint.mjs`.
- Repo typechecking currently fails on clean main and the UI branch for the existing lib/engine/runTradeSwarm.ts:371 TS2352. The UI lane does not alter trading logic. Standard pnpm in the isolated executor also requested approval for existing sharp install scripts; required full checks stay mandatory before merge.
- Final visual acceptance is NOT claimed. Custom WebGL models are an initial implementation, not a pixel-exact match to the approved concept. Production event wiring, verified source data, full recovery/reconciliation, role authorization, final visual QA, and full green build all remain gates.

## V4 architectural renderer and preview
- Three.js `0.188.0` and matching types are pinned (MIT; official npm registry integrity verified). Lockfile strictly additive.
- Real WebGL2 physically based materials, beveled, faceted and curved rooms, cast shadows, textured green/stone surfaces, integrated signage, articulated synthetic seated/standing robots. Static geometry batches by material for fewer draw calls. Original WebGL1 fallback stays available; accessible room selection remains independent of 3D. No static image substitutes the operating floor.
- Explicit demo-only additional idle personas are not a verified backend roster; held view hides them. No synthetic agent movement without a matching reached fixture event.
- The separately reviewed one-line type fix from #118 (commit 0d1fbdd3d3f17a8d9104817793fac173428bfd55) is included solely to unblock the preview build; the older executor is not run or otherwise altered.
- Local development: `pnpm install --frozen-lockfile`, then `pnpm dev --hostname 127.0.0.1 --port 3486` and open `http://127.0.0.1:3486/traderoom`. Existing app authentication and authorized configured environment apply; no auth or trading checks are bypassed.
- Full optimized build passed after including the exact #118 type fix. V4 actual WebGL2 browser tests covered desktop/mobile, risk/Analyst facts, camera zoom/reset, held ledger, direct agent route, and no mobile overflow or JS errors. Further final rendering/parity checks remain pending before any release approval.
