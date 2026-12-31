# KaleshVerse | Delhi Rooftops

Open **index.html** in Edge or Chrome with WebGL 2 enabled. The game runs from the file, offline. The build includes the models, arena, Three.js and Barlow fonts. See THIRD_PARTY.txt for notices.

## Private matches over the internet

1. Both players open the same updated index.html in a regular Edge or Chrome window. Pick your fighters and outfits. The host picks the arena.
2. The host selects **Private Match → Create Room → Copy Code**. Send the 16-character code to one friend privately. Keep the game open in the foreground.
3. The friend opens **Private Match**, pastes the code and presses **Join**. Read out the five-character player ID suffix and compare it with the host's request before the host chooses **Accept & Fight**.
4. Both players use the normal single-player keyboard or touch controls. Your own health is on the left. If both players picked identical outfits on the same fighter, the guest uses a contrasting outfit for this match.
5. Both must accept a rematch. Esc or Roster ends the session. Create a fresh room if disconnected. The round continues while you view controls.

Rooms are for two trusted players. The bundled PeerJS client contacts a public signaling service when creating or joining. WebRTC peers can see network addresses. The host's browser runs the simulation and sends combat updates, so keep that tab active. Network policies and restrictive NAT can prevent a connection. Try a different network if joining times out. Offline modes still work without an internet connection.

## Phase 1 • Free training

Move with WASD, hold Shift to sprint, E to duck, Q to dodge. The gold bar recharges after a dodge. Press Space to jump, then again in the air to flip. Drag to look around or use arrow keys. Scroll to zoom. Tab locks the camera and stance onto a passive practice partner. R resets both fighters. Esc returns to selection. The ? button pauses training and shows controls.

Press T or choose Drill for a seven-gate timed run. Follow the camera-relative arrow. Enter the glowing circle while performing the displayed action. The flip gate needs the second jump. Best time is saved locally when browser storage is available. The clock measures simulation time. R or Stop ends a drill.

On touch devices steer with the left pad, tap Run to toggle sprint and drag the background to orbit. Landscape is recommended.

## Phase 2 • Fighters

Use 1–4 or the portrait buttons to pick CarryMinati, Techno Gamerz, GamerFleet or Mythpat. Drag the preview to turn. C swaps between colorways. P starts training. F triggers a signature pose from idle.

Click a portrait or Play Dialogue to preview the intro. The recovered Delhi Dash pack has four intros and 24 reaction recordings. Voice On toggles dialogue playback. Reactions are selected locally during jumps, hits, stunts and wins. For private rooms both players should use the same creator build.

These are original stylized skeletal models with procedural movement and secondary animation.

## Phase 3 • CPU duel

Enter starts a 90-second duel. The selected arena determines which rival you face. Knock them out or finish with more HP. R starts a fresh match. While locked, W approaches, S retreats, and A/D circle the opponent. Tab returns to free camera. Use ? to pause.

- Tap J three times in rhythm for jab, cross, spin kick. K launches your rival. Press V after contact to chase, then J for an aerial strike.
- Hold L to block. Start guarding just before contact to counter a nearby strike or reflect a shot. Repeated heavy strikes break guard. Q dodges on the ground or in flight.
- Green and red show HP. The lower bars show cyan energy, pink fury and pale guard strength.

## Phase 4 • Powers

- U fires a shot for 15 energy. V blinks to the rival for 20. G toggles flight. Hold Space or E to change altitude. Flight drains 13 energy per simulation second. Energy recharges outside flight.
- I costs 35 energy with a 4.5 second cooldown. CarryMinati closes distance with Solar Rush. Techno Gamerz lifts nearby opponents with Monsoon Vortex. GamerFleet deals heavy area damage with Quake Slam. Mythpat teleports into a three-hit Phase Barrage.
- O fires Skybreaker when fury reaches 100. Damage taken and dealt builds fury. Overlapping beam windups cause a clash that repels both fighters.
- The game uses synthesized impact and ability sounds. Matches run locally against a CPU. Free training and drills retain the original movement controls.

## Phase 5 • Breakable cover

Cycle the arena button for Spice Market, Kite Terrace or Midnight Bazaar. The three layouts share a rooftop ring. Each duel starts with four stalls and six crates. Crates absorb one shot and stalls absorb two. Dodge through them, use a heavy attack, or smash a rival into cover for four bonus damage. Hard knockback into the rim causes a bounce and five damage. Broken pieces are cosmetic. A rematch restores all cover.

## Phase 6 • Arcade Cup

Choose Rookie, Pro or Elite on the roster. A or Arcade Cup starts a three-fight run against the other fighters in order. Each stage uses its own arena and raises difficulty by one level up to Elite. CPU opponents route around cover, chase in the air and choose attacks by distance and available energy. Pro and Elite can respond to incoming attacks.

R retries the current fight or advances after a victory. A stage win awards 500 points plus five per remaining HP, three per remaining second and a stage bonus of 0, 100 or 200. The total is rounded per stage. A completed cup saves the best local score per starting difficulty where browser storage is available. Esc leaves the current run.

## Phase 7 • Local versus

Select a fighter, choose 2 Player, pick a different rival, then press Start Duel. Both players share one physical keyboard and the same camera. Forward moves toward the rival. Open ? to pause and check both sets of controls.

| Action | P1 | P2 |
| --- | --- | --- |
| Movement | WASD | Arrow keys |
| Strike / Heavy / Guard | F G H | J K L |
| Shot / Signature / Ultimate | R T Y | U I O |
| Flight / Blink | Z X | N M |
| Jump / Sprint | Space / Left Shift | Enter / Right Shift |
| Dodge / Crouch | Q / E | Period / Slash |

Keyboard hardware may limit simultaneous key presses. Single-player modes support touch controls.

## Phase 8 • Replay and records

Select Replay after a match to review up to six seconds of the last exchange with a moving camera and slow finish. Esc returns to the result. The clip stays in memory until leaving or restarting the fight. Stats on the roster tracks wins, losses, draws, knockouts, longest combos and damage for human-controlled fighters. Both sides count in local versus.

## Story • Last Light

Choose Story on the roster to start or resume the selected fighter's three chapters. Each fighter has an introduction and ending. Progress is stored per fighter in the current browser when local storage is available. During the 160 HP boss fight, jump, dodge or fly to avoid the pulse. Guard reduces damage. Below half health the champion uses faster pulses. Win to unlock the black and gold outfit. C cycles unlocked outfits.

## Development

Run `npm run test:rooms` for two isolated Edge sessions with a temporary loopback signaling server. Use `npm run test:live` to run the same checks via public signaling. These tests run on a single machine. The browser test forces the last knockout after real hits to check both result screens and the rematch handshake.

Use Node.js and npm. Run `npm ci`, `npm run build`, then `npm test`. Run `node browser.cjs` with Edge installed for a local file smoke test and screenshots. The browser checks use software WebGL. The in-game inspection hook is available only with #test in the URL.

The simulation in src/motion.mjs runs at 120 steps per simulation second. src/rig.js builds weighted meshes and src/pose.js drives the skeleton. src/arena.js builds the scene. src/drill.js manages targets. Edit src files and rebuild to update index.html.
