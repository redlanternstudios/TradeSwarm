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
