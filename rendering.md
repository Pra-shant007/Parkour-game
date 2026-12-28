# Delhi Dash rendering

Open index.html locally. G switches between High and Lite. High requires WebGL 2 with EXT_color_buffer_float. Lite keeps the HDR environment, normal maps, displacement, water and static shadow maps, while skipping the depth and motion postprocessing passes and parallax tracing.

## Sources

Poly Haven supplies the following public domain assets under CC0 (https://polyhaven.com/license).

- Brick Wall 001 — https://polyhaven.com/a/brick_wall_001
- Cobblestone Floor 01 — https://polyhaven.com/a/cobblestone_floor_01
- Venice Sunset — https://polyhaven.com/a/venice_sunset

The two photographic material sets supply base color, height, normal and roughness maps. See https://docs.polyhaven.com/en/faq for capture methods. These are surface assets. Buildings use procedural geometry and generated artwork. The HDR panorama supplies illumination only.

Run node pack-light.cjs to rebuild lighting-assets.js with the locally stored maps, panorama and Three.js HDRLoader. Three.js uses the MIT license in THREE-LICENSE.txt.

## Verification

Run node test3d.cjs for physics and animation checks. Run node fx-test.cjs to generate motion-test.html and lite-test.html for WebGL testing in a browser. The motion test measures pixels with velocity above a small threshold during two running frames. Static environment shadows are cached. Haze uses a building height field that excludes small props. Crowd velocities approximate the whole person, while player motion uses the current skinned silhouette and the previous object transform. Brick parapets are visual details and do not change collision boundaries.

## Characters and animation

The Grab3D [man](https://grab3d.com/models/characters/man-base-character/) and [woman](https://grab3d.com/models/characters/woman-base-character/) rigged base characters are CC0. The GLB files include skin, clothing, normal and packed material textures and authored run and walk cycles. The project adapts proportions and clothing, reduces triangle counts with meshoptimizer, and samples the walk rigs into twenty instanced poses per model. The player uses a live 24-bone skeleton.

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

The [CMU BVH collection](https://github.com/una-dinosauria/cmu-mocap) supplies subject 13, takes 11 (forward jump) and 33 (ladder climb). These are retargeted, time warped and blended with custom hand adjustments. Wall climbing adapts ladder motion. Balancing and the double jump use custom blends. The scarf uses a pinned Verlet cloth grid with stretch, bend and shear constraints and a simple back collision boundary. Other garments follow the rig.

Run node build-cast.mjs to regenerate cast.js from runner.glb, walker.glb, 13_11.bvh and 13_33.bvh and 88_01.bvh. Open poses.html for an outfit and animation comparison. All runtime resources are local.

## Player movement and tailoring

Subject 88, take 01 from the same CMU dataset supplies the backflip body poses. The game blends those poses into front flips and corkscrews with custom rotation and timing. Press Space and then F, B or X. Clothing panels, trousers and shoes use the 24-bone rig. The shoulder scarf has separate cloth simulation. During climbing, a two-link arm solver targets alternating hand placements on the wall or pole. These approximate the surface without tracking individual handholds.
