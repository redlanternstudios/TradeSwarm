# Original authored TradeRoom assets

RobotRoot, WorkstationRoot and LibraryRoot are original geometry authored for TradeRoom with Blender 4.3.2 by the project build. They do not contain third-party model/texture downloads, copied logos, external fonts or embedded external images. Blender is the authoring tool, not a runtime dependency. Robot rigid-body pivots bind only to the existing explicit replay roles and verified synthetic event movement; no model implies a real worker, order or connected backend.

Regenerate from repository root: `blender -b -t 4 --python app/traderoom/assets/build_models.py -- public/traderoom-ui/models`. The GLB files are the browser runtime assets. Role-specific animation stays in scene-pbr.ts, and original procedural geometry remains as an explicit fallback when authored assets are unavailable.

Robot rig nodes are RobotBody/RobotHead, Leg_L/R, Shin_L/R, Arm_L/R, Forearm_L/R. Materials are physically based ceramic ivory, brushed brass, graphite, optical dark green, architectural gray stone and forest casing. No external textures or model licensing obligations.

Asset SHA-256 (authoring output, checked against Git blob before publishing):
- robot.glb: `a0c62c40b0cc71ea241a1ab8e84c97c87382b0eecae0e1c700145c88dee4c3bd`
- workstation.glb: `09531485a12ee845e9e44c5a827d49cd72bb37bbc47e6f1d9f94f5ca3f3bcdb0`
- library.glb: `b98c75c79f84519325dd11c5bb606e215f37a5e77ded992cd1b825fc23f70e35`

## Original architectural shell, Plate01 geometry calibration
- Authoring: `python app/traderoom/assets/architecture-layout.py` then `blender -b -t 4 --python app/traderoom/assets/build_architecture.py -- public/traderoom-ui/models --bake-ao`.
- 41 physical wall segments, nine named reference sign anchors, 13 merged PBR material meshes, stone tile/grout, splayed cutaways, clear glass and actual warm practical channels. Original geometry with planar UV and color attributes, not an image, no external textures. Actual Cycles 12-sample ambient-occlusion vertex bake over the original solid geometry; subtle 0.76–1.0 multiplier preserves material readability. Live labels/data screens, exact authorized logo, actor rig and replay path remain separate real runtime objects. No worker or market activity is baked into shell.
- Exact 1672×941 reference frame sign-centroid positions are measured, approximate visual anchors rather than a claim of photoreal or pixel-level equality. Camera/manifest guard and source projection test prevent accidental drift. Shell failure keeps original V10 asset fallback visible; mobile uses capped pixel ratio and smaller shadow map.
- architecture.glb SHA-256 `51f17b2636fffcfabd55c3621f971b75767acd1087f487621eb99a253033bd35`.
