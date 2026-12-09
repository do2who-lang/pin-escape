import { LevelBlueprint } from './types';

/**
 * 26 escalating multi-step logic puzzles. Levels 1-8 use the 90 x 144 portrait
 * simulation grid; later wings use larger grids (114 x 172 up to 120 x 192).
 * Every level requires reasoning about pin order, re-insertable routing, or enemy elimination.
 */
export const LEVELS: LevelBlueprint[] = [
  {
    id: 1,
    name: 'Order Matters',
    floorLabel: 'Basement B1 • Cellar',
    subtitle: 'Burn the barricade before quenching the lava',
    theme: 'cellar',
    hint: '1) Pull the middle Lava pin first so it burns the wood wall. 2) Pull the top Water pin to cool the lava into stone. 3) Pull the shield gate to escape!',
    parMoves: 3,
    winGoal: 'reach_exit',
    interiors: [
      { x: 18, y: 18, w: 54, h: 108 },
    ],
    rects: [
      { x: 15, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 72, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 15, y: 126, w: 60, h: 4, element: 'wall' },
      { x: 15, y: 16, w: 60, h: 3, element: 'wall' },

      // Center guide chute holding Water directly above Lava
      { x: 37, y: 19, w: 3, h: 72, element: 'wall' },
      { x: 51, y: 19, w: 3, h: 72, element: 'wall' },

      // Raised Hero & Exit ledges framing recessed hearth pit (x=37..53)
      { x: 18, y: 115, w: 19, h: 11, element: 'wall' },
      { x: 53, y: 115, w: 19, h: 11, element: 'wall' },

      // Wood barricade inside hearth pit (raised so the lava chute stays sealed)
      { x: 41, y: 91, w: 8, h: 35, element: 'wood' },

      // Top Water (pulling this first ruins your lava!)
      { x: 40, y: 36, w: 11, h: 12, element: 'water' },
      // Mid Lava
      { x: 41, y: 71, w: 9, h: 8, element: 'lava' },
    ],
    pins: [
      { id: 'p_water', x1: 40, y1: 50, x2: 51, y2: 50, dirX: 1, dirY: 0, pullDist: 22, style: 'brass', hintOrder: 2 },
      { id: 'p_lava', x1: 40, y1: 81, x2: 51, y2: 81, dirX: -1, dirY: 0, pullDist: 22, style: 'steel', hintOrder: 1 },
      { id: 'p_gate', x1: 34, y1: 80, x2: 34, y2: 114, dirX: 0, dirY: 1, pullDist: 38, style: 'brass', hintOrder: 3 },
    ],
    hero: { x: 26, y: 115 },
    exit: { x: 64, y: 115 },
  },

  {
    id: 2,
    name: 'Eliminate the Guard',
    floorLabel: 'Floor 1 • Hallway',
    subtitle: 'Defeat the burglar before opening your door',
    theme: 'backyard',
    hint: '1) Drop Lava onto the burglar in the center pit to defeat him. 2) Drop Water to cool the lava into a stone floor. 3) Pull the vertical gate to escape!',
    parMoves: 3,
    winGoal: 'reach_exit',
    interiors: [
      { x: 18, y: 18, w: 54, h: 108 },
    ],
    rects: [
      { x: 15, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 72, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 15, y: 126, w: 60, h: 4, element: 'wall' },
      { x: 15, y: 16, w: 60, h: 3, element: 'wall' },

      // Chute above burglar's recessed hallway pit
      { x: 37, y: 19, w: 3, h: 66, element: 'wall' },
      { x: 53, y: 19, w: 3, h: 66, element: 'wall' },

      // Floor platforms with central recessed pit where Burglar stands
      { x: 18, y: 116, w: 19, h: 10, element: 'wall' },
      { x: 54, y: 116, w: 18, h: 10, element: 'wall' },

      // Top Water
      { x: 40, y: 36, w: 13, h: 11, element: 'water' },
      // Mid Lava
      { x: 40, y: 69, w: 13, h: 9, element: 'lava' },
    ],
    pins: [
      { id: 'p_water', x1: 40, y1: 49, x2: 53, y2: 49, dirX: 1, dirY: 0, pullDist: 22, style: 'brass', hintOrder: 2 },
      { id: 'p_lava', x1: 40, y1: 80, x2: 53, y2: 80, dirX: -1, dirY: 0, pullDist: 22, style: 'steel', hintOrder: 1 },
      { id: 'p_gate', x1: 35, y1: 80, x2: 35, y2: 115, dirX: 0, dirY: 1, pullDist: 38, style: 'brass', hintOrder: 3 },
    ],
    hero: { x: 25, y: 116 },
    exit: { x: 64, y: 116 },
    enemies: [
      { id: 'guard_1', x: 46, y: 125, kind: 'burglar' },
    ],
  },

  {
    id: 3,
    name: 'The Pin Bridge',
    floorLabel: 'Floor 2 • Kitchen',
    subtitle: 'Route one water tank across two lava pits',
    theme: 'kitchen',
    hint: '1) Open left hatch + tank briefly to cool the LEFT lava pit. 2) RE-INSERT left hatch & open right hatch so water flows across to cool the RIGHT lava pit. 3) Pull the center gate!',
    parMoves: 5,
    winGoal: 'reach_exit',
    interiors: [
      { x: 15, y: 18, w: 60, h: 108 },
    ],
    rects: [
      { x: 12, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 75, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 12, y: 126, w: 66, h: 4, element: 'wall' },
      { x: 12, y: 16, w: 66, h: 3, element: 'wall' },

      // Upper-left single Water tank (sized tightly so dumping all left NEVER overflows to right!)
      { x: 42, y: 19, w: 3, h: 30, element: 'wall' },
      { x: 15, y: 47, w: 12, h: 3, element: 'wall' },
      { x: 39, y: 47, w: 6, h: 3, element: 'wall' },
      { x: 16, y: 38, w: 26, h: 9, element: 'water' },

      // Horizontal routing channel floor at y=70 with TWO hatches: Left (x=28..40) and Right (x=48..60)
      { x: 15, y: 70, w: 13, h: 3, element: 'wall' },
      { x: 40, y: 70, w: 8, h: 3, element: 'wall' },
      { x: 60, y: 70, w: 15, h: 3, element: 'wall' },

      // Ground floor: Hero ledge | Deeper Lava Pit 1 (27..41) | Island | Lava Pit 2 (47..61) | Exit ledge
      { x: 15, y: 113, w: 12, h: 13, element: 'wall' },
      { x: 41, y: 113, w: 6, h: 13, element: 'wall' },
      { x: 61, y: 113, w: 14, h: 13, element: 'wall' },
      { x: 27, y: 116, w: 14, h: 10, element: 'lava' },
      { x: 47, y: 116, w: 14, h: 10, element: 'lava' },
    ],
    pins: [
      { id: 'p_tank', x1: 27, y1: 48, x2: 39, y2: 48, dirX: -1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 2 },
      { id: 'p_left', x1: 28, y1: 71, x2: 40, y2: 71, dirX: -1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 1 },
      { id: 'p_right', x1: 48, y1: 71, x2: 60, y2: 71, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 3 },
      { id: 'p_gate', x1: 44, y1: 74, x2: 44, y2: 112, dirX: 0, dirY: 1, pullDist: 40, style: 'steel', hintOrder: 4 },
    ],
    hero: { x: 20, y: 113 },
    exit: { x: 68, y: 113 },
  },

  {
    id: 4,
    name: 'The Double Vault',
    floorLabel: 'Floor 3 • Vault',
    subtitle: 'Burn the vault floor, cool the magma, then claim the gold',
    theme: 'parlor',
    hint: '1) Pull Lava to burn the wooden ceiling onto the steel catch pin. 2) Pull Water to cool it into stone. 3) Pull the catch pin, then drop the Gold!',
    parMoves: 4,
    winGoal: 'collect_gold',
    interiors: [
      { x: 18, y: 18, w: 54, h: 108 },
    ],
    rects: [
      { x: 15, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 72, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 15, y: 126, w: 60, h: 4, element: 'wall' },
      { x: 15, y: 16, w: 60, h: 3, element: 'wall' },

      // Top divider: Gold (left) vs Water (right)
      { x: 43, y: 19, w: 3, h: 27, element: 'wall' },
      { x: 19, y: 21, w: 24, h: 22, element: 'gold', density: 0.92 },
      { x: 46, y: 34, w: 25, h: 9, element: 'water' },

      // Middle lava shelf ledges + central lava chamber
      { x: 18, y: 69, w: 15, h: 3, element: 'wall' },
      { x: 57, y: 69, w: 15, h: 3, element: 'wall' },
      { x: 33, y: 60, w: 24, h: 8, element: 'lava' },

      // Lower wooden vault barrier spanning the shaft above the steel catch pin!
      { x: 18, y: 84, w: 15, h: 5, element: 'wall' },
      { x: 57, y: 84, w: 15, h: 5, element: 'wall' },
      { x: 33, y: 84, w: 24, h: 5, element: 'wood' },

      // Catch-pin funnel walls protecting the Hero until player releases it
      { x: 18, y: 97, w: 15, h: 3, element: 'wall' },
      { x: 57, y: 97, w: 15, h: 3, element: 'wall' },
    ],
    pins: [
      { id: 'p_gold', x1: 18, y1: 45, x2: 43, y2: 45, dirX: -1, dirY: 0, pullDist: 26, style: 'brass', hintOrder: 4 },
      { id: 'p_water', x1: 46, y1: 45, x2: 72, y2: 45, dirX: 1, dirY: 0, pullDist: 26, style: 'brass', hintOrder: 2 },
      { id: 'p_lava', x1: 33, y1: 70, x2: 57, y2: 70, dirX: -1, dirY: 0, pullDist: 26, style: 'steel', hintOrder: 1 },
      { id: 'p_catch', x1: 33, y1: 98, x2: 57, y2: 98, dirX: 1, dirY: 0, pullDist: 26, style: 'steel', hintOrder: 3 },
    ],
    hero: { x: 45, y: 126 },
    exit: { x: 45, y: 126 },
  },

  {
    id: 5,
    name: 'Spikes & Sentinel',
    floorLabel: 'Floor 4 • Parlor',
    subtitle: 'Clear two rooms in sequence — watch the decoy trap',
    theme: 'backyard',
    hint: 'Drop Sand onto the spikes (ignore the left Lava trap!), drop right Lava onto the Burglar, cool it with right Water, then open the vertical gate!',
    parMoves: 4,
    winGoal: 'reach_exit',
    interiors: [
      { x: 15, y: 18, w: 60, h: 108 },
    ],
    rects: [
      { x: 12, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 75, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 12, y: 126, w: 66, h: 4, element: 'wall' },
      { x: 12, y: 16, w: 66, h: 3, element: 'wall' },

      // Upper 3 chutes: Left Trap Lava | Mid Sand | Right Water-over-Lava
      { x: 26, y: 19, w: 3, h: 55, element: 'wall' },
      { x: 44, y: 19, w: 3, h: 55, element: 'wall' },
      { x: 61, y: 19, w: 3, h: 55, element: 'wall' },

      // Decoy trap lava above Hero (DO NOT PULL!) — staggered higher than p_sand so handles never collide
      { x: 16, y: 26, w: 10, h: 24, element: 'lava' },
      // Mid Sand above Spike pit
      { x: 29, y: 59, w: 15, h: 11, element: 'sand', density: 0.94 },
      // Right stacked Water over Lava (above Burglar pit)
      { x: 47, y: 33, w: 14, h: 10, element: 'water' },
      { x: 47, y: 58, w: 14, h: 12, element: 'lava' },

      // Ground floor: Hero ledge | Spike pit (28..42) | Divider | Burglar pit (47..61) | Exit ledge
      { x: 15, y: 116, w: 13, h: 10, element: 'wall' },
      { x: 42, y: 116, w: 5, h: 10, element: 'wall' },
      { x: 61, y: 116, w: 14, h: 10, element: 'wall' },
      { x: 28, y: 121, w: 14, h: 5, element: 'spikes' },
    ],
    pins: [
      { id: 'p_trap', x1: 15, y1: 52, x2: 26, y2: 52, dirX: -1, dirY: 0, pullDist: 16, style: 'steel' },
      { id: 'p_sand', x1: 29, y1: 72, x2: 44, y2: 72, dirX: -1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 1 },
      { id: 'p_water', x1: 47, y1: 45, x2: 61, y2: 45, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 3 },
      { id: 'p_lava', x1: 47, y1: 72, x2: 61, y2: 72, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 2 },
      { id: 'p_gate', x1: 44, y1: 76, x2: 44, y2: 115, dirX: 0, dirY: 1, pullDist: 42, style: 'brass', hintOrder: 4 },
    ],
    hero: { x: 21, y: 116 },
    exit: { x: 68, y: 116 },
    enemies: [
      { id: 'guard_parlor', x: 54, y: 125, kind: 'burglar' },
    ],
  },

  {
    id: 6,
    name: 'Twin Flood Valves',
    floorLabel: 'Floor 5 • Boiler Room',
    subtitle: 'Burn wood and pulse both pressurized valves without flooding',
    theme: 'boiler',
    hint: '1) Pull Lava to burn the wood wall. 2) Briefly open & RE-INSERT the left water valve. 3) Briefly open & RE-INSERT the right water valve. 4) Pull the shield gate to escape!',
    parMoves: 6,
    winGoal: 'reach_exit',
    canDrown: true,
    interiors: [
      { x: 15, y: 18, w: 60, h: 108 },
    ],
    rects: [
      { x: 12, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 75, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 12, y: 126, w: 66, h: 4, element: 'wall' },
      { x: 12, y: 16, w: 66, h: 3, element: 'wall' },

      // Giant pressurized Water Tank spanning top with TWO 4-cell re-insertable nozzles!
      { x: 15, y: 54, w: 17, h: 3, element: 'wall' },
      { x: 36, y: 54, w: 14, h: 3, element: 'wall' },
      { x: 54, y: 54, w: 21, h: 3, element: 'wall' },
      { x: 16, y: 36, w: 58, h: 17, element: 'water' },

      // Left chute walls guiding Lava onto Wood barricade
      { x: 28, y: 57, w: 3, h: 42, element: 'wall' },
      { x: 40, y: 57, w: 3, h: 42, element: 'wall' },
      { x: 31, y: 73, w: 9, h: 8, element: 'lava' },

      // Ground floor: Hero | Wood Pit (29..41) | Island | Lava Pit 2 (46..58) | Exit
      { x: 15, y: 116, w: 14, h: 10, element: 'wall' },
      { x: 41, y: 116, w: 5, h: 10, element: 'wall' },
      { x: 58, y: 116, w: 17, h: 10, element: 'wall' },
      { x: 33, y: 99, w: 6, h: 27, element: 'wood' },
      { x: 46, y: 117, w: 12, h: 9, element: 'lava' },
    ],
    pins: [
      { id: 'p_w1', x1: 31, y1: 55, x2: 37, y2: 55, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 2 },
      { id: 'p_w2', x1: 49, y1: 55, x2: 55, y2: 55, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 3 },
      { id: 'p_burn', x1: 31, y1: 83, x2: 40, y2: 83, dirX: -1, dirY: 0, pullDist: 16, style: 'steel', hintOrder: 1 },
      { id: 'p_gate', x1: 27, y1: 78, x2: 27, y2: 115, dirX: 0, dirY: 1, pullDist: 40, style: 'steel', hintOrder: 4 },
    ],
    hero: { x: 21, y: 116 },
    exit: { x: 68, y: 116 },
  },

  {
    id: 7,
    name: 'Hot-Drop Trap',
    floorLabel: 'Floor 6 • Conservatory',
    subtitle: 'Drop the burglar BEFORE cooling the lava pit',
    theme: 'conservatory',
    hint: 'Cooling the lava first will save the burglar! 1) Pull the burglar pin to drop him into HOT lava. 2) Pull Water to cool the lava. 3) Drop Sand onto spikes. 4) Pull the gate!',
    parMoves: 4,
    winGoal: 'reach_exit',
    interiors: [
      { x: 15, y: 18, w: 60, h: 108 },
    ],
    rects: [
      { x: 12, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 75, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 12, y: 126, w: 66, h: 4, element: 'wall' },
      { x: 12, y: 16, w: 66, h: 3, element: 'wall' },

      // Left chute: Sand above Spike Pit
      { x: 27, y: 26, w: 3, h: 48, element: 'wall' },
      { x: 43, y: 19, w: 3, h: 55, element: 'wall' },
      { x: 30, y: 58, w: 13, h: 12, element: 'sand', density: 0.94 },

      // Right stacked shaft: Water (top) -> Burglar standing on p_drop (mid) -> Hot Lava Pit (floor)!
      { x: 61, y: 19, w: 3, h: 55, element: 'wall' },
      { x: 46, y: 33, w: 15, h: 10, element: 'water' },

      // Ground floor: Hero | Spike Pit (29..42) | Divider | Hot Lava Pit (46..60) | Exit
      { x: 15, y: 116, w: 14, h: 10, element: 'wall' },
      { x: 42, y: 116, w: 4, h: 10, element: 'wall' },
      { x: 60, y: 116, w: 15, h: 10, element: 'wall' },
      { x: 29, y: 121, w: 13, h: 5, element: 'spikes' },
      { x: 46, y: 117, w: 14, h: 9, element: 'lava' },
      // Living vines accent
      { x: 66, y: 24, w: 6, h: 16, element: 'plant', density: 0.7 },
    ],
    pins: [
      { id: 'p_sand', x1: 30, y1: 72, x2: 43, y2: 72, dirX: -1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 3 },
      { id: 'p_water', x1: 46, y1: 45, x2: 61, y2: 45, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 2 },
      { id: 'p_drop', x1: 46, y1: 72, x2: 61, y2: 72, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 1 },
      { id: 'p_gate', x1: 44, y1: 76, x2: 44, y2: 115, dirX: 0, dirY: 1, pullDist: 42, style: 'brass', hintOrder: 4 },
    ],
    hero: { x: 21, y: 116 },
    exit: { x: 68, y: 116 },
    enemies: [
      { id: 'burglar_drop', x: 53, y: 70, kind: 'burglar' },
    ],
  },

  {
    id: 8,
    name: 'Grand Mansion Escape',
    floorLabel: 'Floor 7 • Sunset Rooftop',
    subtitle: 'Burn, trap-drop, pulse both flood valves, and escape!',
    theme: 'rooftop',
    hint: '1) Pull left Lava to burn the wood wall. 2) Pull the right pin to drop the Boss into hot lava. 3) Briefly pulse & RE-INSERT both top water valves! 4) Pull the shield gate to escape!',
    parMoves: 7,
    winGoal: 'reach_exit',
    canDrown: true,
    interiors: [
      { x: 14, y: 18, w: 62, h: 108 },
    ],
    rects: [
      { x: 11, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 76, y: 16, w: 3, h: 113, element: 'wall' },
      { x: 11, y: 126, w: 68, h: 4, element: 'wall' },
      { x: 11, y: 16, w: 68, h: 3, element: 'wall' },

      // Pressurized top Water Tank with TWO 4-cell re-insertable flood valves
      { x: 14, y: 52, w: 18, h: 3, element: 'wall' },
      { x: 36, y: 52, w: 14, h: 3, element: 'wall' },
      { x: 54, y: 52, w: 22, h: 3, element: 'wall' },
      { x: 15, y: 35, w: 60, h: 16, element: 'water' },

      // Left mid chute: Lava above Wood wall
      { x: 28, y: 55, w: 3, h: 44, element: 'wall' },
      { x: 40, y: 55, w: 3, h: 44, element: 'wall' },
      { x: 31, y: 73, w: 9, h: 8, element: 'lava' },

      // Right mid chute: Boss Burglar standing on p_drop above Hot Lava Pit
      { x: 44, y: 55, w: 3, h: 30, element: 'wall' },
      { x: 59, y: 55, w: 3, h: 30, element: 'wall' },

      // Ground floor: Hero | Wood Pit (29..41) | Island | Hot Lava Pit (45..59) | Exit
      { x: 14, y: 116, w: 15, h: 10, element: 'wall' },
      { x: 41, y: 116, w: 4, h: 10, element: 'wall' },
      { x: 59, y: 116, w: 17, h: 10, element: 'wall' },
      { x: 33, y: 99, w: 6, h: 27, element: 'wood' },
      { x: 45, y: 117, w: 14, h: 9, element: 'lava' },
    ],
    pins: [
      { id: 'p_w1', x1: 31, y1: 53, x2: 37, y2: 53, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 3 },
      { id: 'p_w2', x1: 49, y1: 53, x2: 55, y2: 53, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 4 },
      { id: 'p_burn', x1: 31, y1: 83, x2: 40, y2: 83, dirX: -1, dirY: 0, pullDist: 16, style: 'steel', hintOrder: 1 },
      { id: 'p_drop', x1: 47, y1: 83, x2: 59, y2: 83, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 2 },
      { id: 'p_gate', x1: 27, y1: 86, x2: 27, y2: 115, dirX: 0, dirY: 1, pullDist: 34, style: 'brass', hintOrder: 5 },
    ],
    hero: { x: 20, y: 116 },
    exit: { x: 69, y: 116 },
    enemies: [
      { id: 'boss_burglar', x: 53, y: 81, kind: 'burglar' },
    ],
  },

  // =========================================================================
  // GRAND MANOR WING — BIGGER 114 x 172 MULTI-CHAMBER & TWO-STORY PUZZLES!
  // =========================================================================

  {
    id: 9,
    name: "The Alchemist's Lab",
    floorLabel: 'Grand Manor • Wing 1',
    subtitle: 'Dissolve stone boulders with acid, neutralize it, and defeat the guard',
    theme: 'alchemist',
    isGrandManor: true,
    gridW: 114,
    gridH: 172,
    hint: '1) Pull Acid (left) to dissolve the stone boulder wall. 2) Pull top-left Water to neutralize the acid! 3) Drop middle Lava on the burglar, then cool it with middle Water. 4) Drop Sand over the right spikes!',
    parMoves: 5,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 20, w: 86, h: 134 },
    ],
    rects: [
      // Massive Grand Manor outer walls
      { x: 11, y: 18, w: 3, h: 139, element: 'wall' },
      { x: 100, y: 18, w: 3, h: 139, element: 'wall' },
      { x: 11, y: 154, w: 92, h: 4, element: 'wall' },
      { x: 11, y: 18, w: 92, h: 3, element: 'wall' },

      // Three vertical puzzle chutes across the lab (chute 1 guides acid straight into pit!)
      { x: 30, y: 21, w: 3, h: 109, element: 'wall' },
      { x: 47, y: 21, w: 3, h: 109, element: 'wall' },
      { x: 52, y: 21, w: 3, h: 80, element: 'wall' },
      { x: 68, y: 21, w: 3, h: 80, element: 'wall' },
      { x: 73, y: 50, w: 3, h: 51, element: 'wall' },
      { x: 88, y: 50, w: 3, h: 51, element: 'wall' },

      // Chute 1 (Left): Water over Acid -> over recessed Stone Boulder Wall!
      { x: 33, y: 37, w: 14, h: 10, element: 'water' },
      { x: 36, y: 79, w: 8, h: 6, element: 'acid' },

      // Chute 2 (Mid): Water over Lava -> over Guard pit!
      { x: 55, y: 36, w: 13, h: 11, element: 'water' },
      { x: 55, y: 74, w: 13, h: 11, element: 'lava' },

      // Chute 3 (Right): Sand -> staggered higher than p_lava so handles never collide!
      { x: 76, y: 54, w: 12, h: 12, element: 'sand', density: 0.94 },

      // Ground floor: Hero | Recessed Acid Pit (33..47) | Island | Guard Pit (53..68) | Island | Spike Pit | Exit
      { x: 14, y: 144, w: 19, h: 10, element: 'wall' },
      { x: 33, y: 151, w: 14, h: 3, element: 'wall' },
      { x: 47, y: 144, w: 6, h: 10, element: 'wall' },
      { x: 68, y: 144, w: 6, h: 10, element: 'wall' },
      { x: 88, y: 144, w: 12, h: 10, element: 'wall' },

      // Stone Boulder Wall inside recessed pit (requires Acid!)
      { x: 37, y: 138, w: 6, h: 13, element: 'boulder' },
      // Right Spike Pit
      { x: 74, y: 149, w: 14, h: 5, element: 'spikes' },
    ],
    pins: [
      { id: 'p_w1', x1: 33, y1: 49, x2: 47, y2: 49, dirX: -1, dirY: 0, pullDist: 22, style: 'brass', hintOrder: 2 },
      { id: 'p_acid', x1: 33, y1: 87, x2: 47, y2: 87, dirX: -1, dirY: 0, pullDist: 22, style: 'steel', hintOrder: 1 },
      { id: 'p_w2', x1: 55, y1: 49, x2: 68, y2: 49, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 4 },
      { id: 'p_lava', x1: 55, y1: 87, x2: 68, y2: 87, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 3 },
      { id: 'p_sand', x1: 76, y1: 68, x2: 88, y2: 68, dirX: 1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 5 },
    ],
    hero: { x: 21, y: 144 },
    exit: { x: 94, y: 144 },
    enemies: [
      { id: 'lab_guard', x: 61, y: 153, kind: 'burglar' },
    ],
  },

  {
    id: 10,
    name: 'The Burning Canal',
    floorLabel: 'Grand Manor • Wing 2',
    subtitle: 'Float oil across the water canal to ignite a distant wood wall',
    theme: 'kitchen',
    isGrandManor: true,
    gridW: 114,
    gridH: 172,
    hint: '1) Pull Oil FIRST so it floats across the water canal to the distant wood wall! 2) Pull the Lava spark to ignite the oil slick. 3) Drop Sand onto the spikes, then open the Exit Gate!',
    parMoves: 4,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 20, w: 86, h: 134 },
    ],
    rects: [
      { x: 11, y: 18, w: 3, h: 139, element: 'wall' },
      { x: 100, y: 18, w: 3, h: 139, element: 'wall' },
      { x: 11, y: 154, w: 92, h: 4, element: 'wall' },
      { x: 11, y: 18, w: 92, h: 3, element: 'wall' },

      // Left Oil + small Lava Spark chute (shifted right of Hero for clean ember clearance)
      { x: 32, y: 21, w: 3, h: 105, element: 'wall' },
      { x: 46, y: 21, w: 3, h: 72, element: 'wall' },
      { x: 37, y: 44, w: 6, h: 2, element: 'lava' },
      { x: 35, y: 76, w: 11, h: 10, element: 'oil' },

      // Stone canopy roof protecting the distant Wood wall from above (must use floating Oil!)
      { x: 54, y: 92, w: 18, h: 4, element: 'wall' },

      // Right Sand chute over Spike Pit
      { x: 72, y: 48, w: 3, h: 46, element: 'wall' },
      { x: 87, y: 48, w: 3, h: 46, element: 'wall' },
      { x: 75, y: 73, w: 12, h: 13, element: 'sand', density: 0.94 },

      // Ground floor: Hero ledge | Self-contained Water Canal (33..65) | Curb Wall (65..72) | Spike Pit (72..87) | Exit ledge
      { x: 14, y: 141, w: 19, h: 13, element: 'wall' },
      { x: 33, y: 150, w: 32, h: 4, element: 'wall' },
      { x: 65, y: 141, w: 7, h: 13, element: 'wall' },
      { x: 87, y: 141, w: 13, h: 13, element: 'wall' },

      // Permanent Water Canal (stays full even after Wood burns, so the Lava spark ALWAYS quenches 100%!)
      { x: 33, y: 145, w: 27, h: 5, element: 'water' },
      // Distant Wood Barricade blocking exit side of canal
      { x: 60, y: 135, w: 5, h: 15, element: 'wood' },
      // Right Spike Pit
      { x: 72, y: 149, w: 15, h: 5, element: 'spikes' },
    ],
    pins: [
      { id: 'p_spark', x1: 35, y1: 48, x2: 46, y2: 48, dirX: -1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 2 },
      { id: 'p_oil', x1: 35, y1: 88, x2: 46, y2: 88, dirX: -1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 1 },
      { id: 'p_sand', x1: 75, y1: 88, x2: 87, y2: 88, dirX: 1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 3 },
      { id: 'p_gate', x1: 89, y1: 106, x2: 89, y2: 140, dirX: 0, dirY: 1, pullDist: 38, style: 'brass', hintOrder: 4 },
    ],
    hero: { x: 20, y: 141 },
    exit: { x: 94, y: 141 },
  },

  {
    id: 11,
    name: 'Two-Story Manor',
    floorLabel: 'Grand Manor • 2 Stories',
    subtitle: 'Clear Floor 2, clear Floor 1 below, then drop through the trapdoor!',
    theme: 'parlor',
    isGrandManor: true,
    gridW: 114,
    gridH: 172,
    hint: 'Floor 2: Burn wood with Lava, then cool with Water. Floor 1: Drop the burglar into hot Lava, cool with Water, drop Sand on spikes. Finally pull the Trapdoor so you descend to Floor 1!',
    parMoves: 6,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 18, w: 86, h: 136 },
    ],
    rects: [
      // Outer 2-story mansion frame
      { x: 11, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 100, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 11, y: 154, w: 92, h: 4, element: 'wall' },
      { x: 11, y: 16, w: 92, h: 3, element: 'wall' },

      // ---- FLOOR 2 (Upper Story at y=84) ----
      // Chute above Floor 2 Wood Wall (guides lava straight into recessed hearth!)
      { x: 40, y: 19, w: 3, h: 52, element: 'wall' },
      { x: 54, y: 19, w: 3, h: 52, element: 'wall' },
      { x: 43, y: 27, w: 11, h: 9, element: 'water' },
      { x: 45, y: 50, w: 7, h: 4, element: 'lava' },

      // Floor 2 structural deck with recessed hearth pit (x=40..54) & right Trapdoor opening (x=82..94)!
      { x: 14, y: 84, w: 26, h: 6, element: 'wall' },
      { x: 40, y: 89, w: 14, h: 3, element: 'wall' },
      { x: 54, y: 84, w: 28, h: 6, element: 'wall' },
      { x: 94, y: 84, w: 6, h: 6, element: 'wall' },
      { x: 45, y: 76, w: 5, h: 13, element: 'wood' },

      // ---- FLOOR 1 (Lower Story at y=144) ----
      // Under Floor 2 deck: Left Sand chute (over spikes) & Mid-right Water + Burglar chute (over hot lava)!
      { x: 33, y: 90, w: 3, h: 32, element: 'wall' },
      { x: 48, y: 90, w: 3, h: 32, element: 'wall' },
      { x: 36, y: 106, w: 12, h: 12, element: 'sand', density: 0.94 },

      { x: 57, y: 90, w: 3, h: 32, element: 'wall' },
      { x: 74, y: 90, w: 3, h: 32, element: 'wall' },
      { x: 60, y: 96, w: 14, h: 9, element: 'water' },

      // Floor 1 deck: Exit ledge (left) | Spike Pit (34..49) | Island | Hot Lava Pit (58..73) | Landing ledge (right)
      { x: 14, y: 144, w: 20, h: 10, element: 'wall' },
      { x: 49, y: 144, w: 9, h: 10, element: 'wall' },
      { x: 73, y: 144, w: 27, h: 10, element: 'wall' },
      { x: 34, y: 149, w: 15, h: 5, element: 'spikes' },
      { x: 58, y: 145, w: 15, h: 9, element: 'lava' },
    ],
    pins: [
      // Floor 2 pins
      { id: 'p_w1', x1: 43, y1: 38, x2: 54, y2: 38, dirX: 1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 2 },
      { id: 'p_burn', x1: 43, y1: 56, x2: 54, y2: 56, dirX: -1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 1 },
      { id: 'p_trapdoor', x1: 82, y1: 85, x2: 94, y2: 85, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 6 },
      // Floor 1 pins
      { id: 'p_sand', x1: 36, y1: 120, x2: 48, y2: 120, dirX: -1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 5 },
      { id: 'p_w2', x1: 60, y1: 107, x2: 74, y2: 107, dirX: 1, dirY: 0, pullDist: 22, style: 'brass', hintOrder: 4 },
      { id: 'p_drop', x1: 60, y1: 120, x2: 74, y2: 120, dirX: 1, dirY: 0, pullDist: 22, style: 'steel', hintOrder: 3 },
    ],
    hero: { x: 22, y: 84 },
    waypoints: [
      { x: 88, y: 84, dropToY: 144 },
    ],
    exit: { x: 22, y: 144 },
    enemies: [
      { id: 'manor_guard', x: 67, y: 118, kind: 'burglar' },
    ],
  },

  {
    id: 12,
    name: 'Grand Citadel Finale',
    floorLabel: 'Grand Manor • Citadel',
    subtitle: 'Acid, boulders, boss trap-drop, flood valve, and a 2-story escape!',
    theme: 'citadel',
    isGrandManor: true,
    gridW: 114,
    gridH: 172,
    canDrown: true,
    hint: 'Floor 2: Dissolve the stone boulder with Acid, then neutralize with top Water! Floor 1: Drop the Boss into hot lava, briefly pulse & RE-INSERT the water valve without flooding, drop Sand on spikes, then open the Trapdoor!',
    parMoves: 7,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 18, w: 86, h: 136 },
    ],
    rects: [
      // Outer Citadel walls
      { x: 11, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 100, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 11, y: 154, w: 92, h: 4, element: 'wall' },
      { x: 11, y: 16, w: 92, h: 3, element: 'wall' },

      // ---- FLOOR 2 (Upper Story at y=84): Stone Boulder inside recessed pit dissolved by Acid + Water ----
      { x: 39, y: 19, w: 3, h: 52, element: 'wall' },
      { x: 55, y: 19, w: 3, h: 52, element: 'wall' },
      { x: 42, y: 27, w: 13, h: 10, element: 'water' },
      { x: 44, y: 52, w: 9, h: 6, element: 'acid' },

      // Floor 2 solid deck with recessed acid catch pit (x=41..55) & Trapdoor opening (x=82..94)
      { x: 14, y: 84, w: 27, h: 6, element: 'wall' },
      { x: 41, y: 90, w: 14, h: 3, element: 'wall' },
      { x: 55, y: 84, w: 27, h: 6, element: 'wall' },
      { x: 94, y: 84, w: 6, h: 6, element: 'wall' },
      // Stone boulder wall blocking Floor 2
      { x: 45, y: 77, w: 6, h: 13, element: 'boulder' },

      // ---- FLOOR 1 (Lower Story at y=144): Boss Hot-Drop + Flood Valve + Spikes ----
      // Left Sand chute over spikes
      { x: 32, y: 90, w: 3, h: 32, element: 'wall' },
      { x: 47, y: 90, w: 3, h: 32, element: 'wall' },
      { x: 35, y: 106, w: 12, h: 12, element: 'sand', density: 0.94 },

      // Mid-right Pressurized Water Tank with 4-cell re-insertable flood valve above Boss Burglar!
      { x: 54, y: 90, w: 3, h: 33, element: 'wall' },
      { x: 76, y: 90, w: 3, h: 33, element: 'wall' },
      { x: 57, y: 106, w: 7, h: 3, element: 'wall' },
      { x: 68, y: 106, w: 8, h: 3, element: 'wall' },
      { x: 57, y: 96, w: 19, h: 10, element: 'water' },

      // Floor 1 deck: Exit (left) | Spike Pit (33..48) | Island | Hot Lava Pit (57..74) | Landing (right)
      { x: 14, y: 144, w: 19, h: 10, element: 'wall' },
      { x: 48, y: 144, w: 9, h: 10, element: 'wall' },
      { x: 74, y: 144, w: 26, h: 10, element: 'wall' },
      { x: 33, y: 149, w: 15, h: 5, element: 'spikes' },
      { x: 57, y: 145, w: 17, h: 9, element: 'lava' },
    ],
    pins: [
      // Floor 2
      { id: 'p_w1', x1: 42, y1: 39, x2: 55, y2: 39, dirX: 1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 2 },
      { id: 'p_acid', x1: 42, y1: 60, x2: 55, y2: 60, dirX: -1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 1 },
      { id: 'p_trapdoor', x1: 82, y1: 85, x2: 94, y2: 85, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 6 },
      // Floor 1
      { id: 'p_sand', x1: 35, y1: 120, x2: 47, y2: 120, dirX: -1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 5 },
      { id: 'p_valve', x1: 63, y1: 107, x2: 69, y2: 107, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 4 },
      { id: 'p_drop', x1: 57, y1: 121, x2: 76, y2: 121, dirX: 1, dirY: 0, pullDist: 22, style: 'steel', hintOrder: 3 },
    ],
    hero: { x: 21, y: 84 },
    waypoints: [
      { x: 88, y: 84, dropToY: 144 },
    ],
    exit: { x: 21, y: 144 },
    enemies: [
      { id: 'citadel_boss', x: 66, y: 119, kind: 'burglar' },
    ],
  },

  // =========================================================================
  // MASTERMIND WING — COMPLEX MULTI-STEP DEDUCTION & THREE-STORY MANOR!
  // =========================================================================

  {
    id: 13,
    name: 'Shared Water Bridge',
    floorLabel: 'Mastermind • Wing 1',
    subtitle: 'Dissolve stone, defeat the guard, then split ONE water tank across both pits',
    theme: 'alchemist',
    isGrandManor: true,
    gridW: 114,
    gridH: 172,
    hint: '1) Pull Acid (left) to dissolve the stone boulder. 2) Pull Lava (right) to defeat the guard. 3) Open Left Hatch + Top Water briefly to neutralize Acid, then RE-INSERT Left Hatch & open Right Hatch so water flows across to cool Lava! 4) Pull Center Gate!',
    parMoves: 7,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 18, w: 86, h: 136 },
    ],
    rects: [
      { x: 11, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 100, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 11, y: 154, w: 92, h: 4, element: 'wall' },
      { x: 11, y: 16, w: 92, h: 3, element: 'wall' },

      // Top-left SINGLE Water Tank supplying the horizontal bridge channel below
      { x: 52, y: 19, w: 3, h: 27, element: 'wall' },
      { x: 14, y: 44, w: 18, h: 3, element: 'wall' },
      { x: 46, y: 44, w: 9, h: 3, element: 'wall' },
      { x: 15, y: 34, w: 37, h: 10, element: 'water' },

      // Horizontal bridge channel at y=66 with TWO re-insertable hatches: Left (34..46) & Right (68..80)
      { x: 14, y: 66, w: 20, h: 3, element: 'wall' },
      { x: 46, y: 66, w: 22, h: 3, element: 'wall' },
      { x: 80, y: 66, w: 20, h: 3, element: 'wall' },

      // Lower Left Acid chamber (below Left Hatch, directly above Stone Boulder)
      { x: 31, y: 69, w: 3, h: 61, element: 'wall' },
      { x: 46, y: 69, w: 3, h: 61, element: 'wall' },
      { x: 37, y: 83, w: 6, h: 7, element: 'acid' },

      // Lower Right Lava chamber (below Right Hatch, directly above Burglar Pit)
      { x: 65, y: 69, w: 3, h: 36, element: 'wall' },
      { x: 80, y: 69, w: 3, h: 36, element: 'wall' },
      { x: 68, y: 82, w: 12, h: 9, element: 'lava' },

      // Ground floor: Hero | Acid Stone Pit (34..46) | Center Divider | Guard Pit (68..82) | Exit
      { x: 14, y: 144, w: 20, h: 10, element: 'wall' },
      { x: 34, y: 151, w: 12, h: 3, element: 'wall' },
      { x: 46, y: 144, w: 22, h: 10, element: 'wall' },
      { x: 82, y: 144, w: 18, h: 10, element: 'wall' },
      { x: 37, y: 138, w: 6, h: 13, element: 'boulder' },
    ],
    pins: [
      { id: 'p_tank', x1: 32, y1: 45, x2: 46, y2: 45, dirX: -1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 4 },
      { id: 'p_left', x1: 34, y1: 67, x2: 46, y2: 67, dirX: -1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 3 },
      { id: 'p_right', x1: 68, y1: 67, x2: 80, y2: 67, dirX: 1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 5 },
      { id: 'p_acid', x1: 34, y1: 92, x2: 46, y2: 92, dirX: -1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 1 },
      { id: 'p_lava', x1: 68, y1: 93, x2: 80, y2: 93, dirX: 1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 2 },
      { id: 'p_gate', x1: 56, y1: 100, x2: 56, y2: 143, dirX: 0, dirY: 1, pullDist: 44, style: 'brass', hintOrder: 6 },
    ],
    hero: { x: 21, y: 144 },
    exit: { x: 92, y: 144 },
    enemies: [
      { id: 'bridge_guard', x: 75, y: 153, kind: 'burglar' },
    ],
  },

  {
    id: 14,
    name: 'The Acid-Sand Paradox',
    floorLabel: 'Mastermind • Wing 2',
    subtitle: 'Acid dissolves sand! Neutralize left before opening the divider',
    theme: 'conservatory',
    isGrandManor: true,
    gridW: 114,
    gridH: 172,
    hint: 'Keep the center divider closed while Acid works! 1) Drop Acid to dissolve the stone boulder. 2) Neutralize Acid with left Water. 3) Drop Sand over the spikes. 4) Drop the Burglar into HOT lava, then cool with right Water. 5) Pull the center divider!',
    parMoves: 6,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 18, w: 86, h: 136 },
    ],
    rects: [
      { x: 11, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 100, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 11, y: 154, w: 92, h: 4, element: 'wall' },
      { x: 11, y: 16, w: 92, h: 3, element: 'wall' },

      // Left chute: Water over Acid -> over Stone Boulder
      { x: 27, y: 19, w: 3, h: 112, element: 'wall' },
      { x: 43, y: 19, w: 3, h: 112, element: 'wall' },
      { x: 30, y: 34, w: 13, h: 10, element: 'water' },
      { x: 34, y: 73, w: 6, h: 7, element: 'acid' },

      // Center chute: Sand over Spikes (staggered pin at y=58)
      { x: 48, y: 24, w: 3, h: 36, element: 'wall' },
      { x: 63, y: 24, w: 3, h: 36, element: 'wall' },
      { x: 51, y: 43, w: 12, h: 13, element: 'sand', density: 0.94 },

      // Right chute: Water -> Burglar Hot-Drop -> Hot Lava Pit!
      { x: 69, y: 19, w: 3, h: 68, element: 'wall' },
      { x: 86, y: 19, w: 3, h: 68, element: 'wall' },
      { x: 72, y: 32, w: 14, h: 10, element: 'water' },

      // Ground floor: Hero | Stone Acid Pit (30..43) | Shared Divider (45) | Spike Pit (49..64) | Island | Hot Lava Pit (70..85) | Exit
      { x: 14, y: 144, w: 16, h: 10, element: 'wall' },
      { x: 30, y: 151, w: 13, h: 3, element: 'wall' },
      { x: 43, y: 144, w: 6, h: 10, element: 'wall' },
      { x: 64, y: 144, w: 6, h: 10, element: 'wall' },
      { x: 85, y: 144, w: 15, h: 10, element: 'wall' },

      { x: 34, y: 138, w: 6, h: 13, element: 'boulder' },
      { x: 49, y: 149, w: 15, h: 5, element: 'spikes' },
      { x: 70, y: 145, w: 15, h: 9, element: 'lava' },
    ],
    pins: [
      { id: 'p_w1', x1: 30, y1: 46, x2: 43, y2: 46, dirX: -1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 2 },
      { id: 'p_acid', x1: 30, y1: 82, x2: 43, y2: 82, dirX: -1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 1 },
      { id: 'p_sand', x1: 51, y1: 58, x2: 63, y2: 58, dirX: -1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 3 },
      { id: 'p_w2', x1: 72, y1: 44, x2: 86, y2: 44, dirX: 1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 5 },
      { id: 'p_drop', x1: 72, y1: 82, x2: 86, y2: 82, dirX: 1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 4 },
      { id: 'p_div', x1: 45, y1: 106, x2: 45, y2: 143, dirX: 0, dirY: 1, pullDist: 40, style: 'brass', hintOrder: 6 },
    ],
    hero: { x: 20, y: 144 },
    exit: { x: 93, y: 144 },
    enemies: [
      { id: 'paradox_guard', x: 79, y: 80, kind: 'burglar' },
    ],
  },

  {
    id: 15,
    name: 'Canal & Catacombs',
    floorLabel: 'Mastermind • 2 Stories',
    subtitle: 'Burn the Floor 2 canal wall with floating oil, then clear the Floor 1 catacombs',
    theme: 'boiler',
    isGrandManor: true,
    gridW: 114,
    gridH: 172,
    hint: 'Floor 2: Release Oil FIRST across the canal, then Spark it! Floor 1: Drop the right Burglar into HOT lava BEFORE pulling left Water (otherwise left water flows across and cools the lava early!). Then dissolve the stone with Acid -> pull both Waters -> open the Trapdoor!',
    parMoves: 7,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 18, w: 86, h: 136 },
    ],
    rects: [
      { x: 11, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 100, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 11, y: 154, w: 92, h: 4, element: 'wall' },
      { x: 11, y: 16, w: 92, h: 3, element: 'wall' },

      // ---- FLOOR 2 (y=80): Floating Oil Canal + Canopy-Protected Wood Wall ----
      { x: 31, y: 19, w: 3, h: 48, element: 'wall' },
      { x: 44, y: 19, w: 3, h: 39, element: 'wall' },
      { x: 36, y: 30, w: 5, h: 2, element: 'lava' },
      { x: 34, y: 47, w: 9, h: 7, element: 'oil' },
      // Canopy protecting far wood wall
      { x: 51, y: 55, w: 16, h: 3, element: 'wall' },

      // Floor 2 deck with compact recessed Water Canal (32..56) & Trapdoor (82..94)
      { x: 14, y: 80, w: 18, h: 10, element: 'wall' },
      { x: 32, y: 88, w: 32, h: 3, element: 'wall' },
      { x: 64, y: 80, w: 18, h: 10, element: 'wall' },
      { x: 94, y: 80, w: 6, h: 10, element: 'wall' },
      { x: 32, y: 85, w: 24, h: 3, element: 'water' },
      { x: 56, y: 76, w: 4, h: 12, element: 'wood' },

      // ---- FLOOR 1 (y=144): Left Acid Stone Boulder + Right Boss Hot-Drop ----
      // Left Acid + Water chute
      { x: 32, y: 91, w: 3, h: 40, element: 'wall' },
      { x: 47, y: 91, w: 3, h: 40, element: 'wall' },
      { x: 35, y: 93, w: 12, h: 10, element: 'water' },
      { x: 38, y: 107, w: 6, h: 11, element: 'acid' },

      // Right Water + Burglar Hot-Drop chute
      { x: 58, y: 91, w: 3, h: 32, element: 'wall' },
      { x: 74, y: 91, w: 3, h: 32, element: 'wall' },
      { x: 61, y: 93, w: 13, h: 11, element: 'water' },

      // Floor 1 deck: Exit (left) | Acid Pit (34..47) | Island | Hot Lava Pit (59..74) | Landing (right)
      { x: 14, y: 144, w: 20, h: 10, element: 'wall' },
      { x: 34, y: 151, w: 13, h: 3, element: 'wall' },
      { x: 47, y: 144, w: 12, h: 10, element: 'wall' },
      { x: 74, y: 144, w: 26, h: 10, element: 'wall' },
      { x: 38, y: 138, w: 6, h: 13, element: 'boulder' },
      { x: 59, y: 145, w: 15, h: 9, element: 'lava' },
    ],
    pins: [
      // Floor 2
      { id: 'p_spark', x1: 34, y1: 34, x2: 44, y2: 34, dirX: -1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 2 },
      { id: 'p_oil', x1: 34, y1: 56, x2: 44, y2: 56, dirX: -1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 1 },
      { id: 'p_trapdoor', x1: 82, y1: 82, x2: 94, y2: 82, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 7 },
      // Floor 1
      { id: 'p_w1', x1: 35, y1: 105, x2: 47, y2: 105, dirX: -1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 4 },
      { id: 'p_acid', x1: 35, y1: 120, x2: 47, y2: 120, dirX: -1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 3 },
      { id: 'p_w2', x1: 61, y1: 106, x2: 74, y2: 106, dirX: 1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 6 },
      { id: 'p_drop', x1: 61, y1: 121, x2: 74, y2: 121, dirX: 1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 5 },
    ],
    hero: { x: 20, y: 80 },
    waypoints: [
      { x: 88, y: 80, dropToY: 144 },
    ],
    exit: { x: 21, y: 144 },
    enemies: [
      { id: 'catacomb_guard', x: 67, y: 119, kind: 'burglar' },
    ],
  },

  {
    id: 16,
    name: 'Three-Story Clocktower',
    floorLabel: 'Mastermind • 3 Stories!',
    subtitle: 'Zig-zag down 3 full floors: burn wood, dissolve stone, bury spikes, defeat the boss!',
    theme: 'citadel',
    isGrandManor: true,
    gridW: 118,
    gridH: 188,
    hint: 'Floor 3 (top): Burn wood with Lava -> cool with Water. Floor 2 (mid): Dissolve stone with Acid -> neutralize with Water. Floor 1 (bottom): Drop Boss into HOT Lava -> cool with Water, and drop Sand on spikes! Then open BOTH Trapdoors to zig-zag all the way out!',
    parMoves: 9,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 16, w: 90, h: 156 },
    ],
    rects: [
      // Massive 3-Story Clocktower outer walls
      { x: 11, y: 14, w: 3, h: 161, element: 'wall' },
      { x: 104, y: 14, w: 3, h: 161, element: 'wall' },
      { x: 11, y: 172, w: 96, h: 4, element: 'wall' },
      { x: 11, y: 14, w: 96, h: 3, element: 'wall' },

      // ========= FLOOR 3 (ATTIC, y=64): Hero left -> Trapdoor 1 right (x=94) =========
      { x: 46, y: 17, w: 3, h: 34, element: 'wall' },
      { x: 62, y: 17, w: 3, h: 34, element: 'wall' },
      { x: 49, y: 19, w: 13, h: 10, element: 'water' },
      { x: 52, y: 40, w: 7, h: 4, element: 'lava' },

      { x: 14, y: 64, w: 34, h: 5, element: 'wall' },
      { x: 48, y: 68, w: 14, h: 3, element: 'wall' },
      { x: 62, y: 64, w: 26, h: 5, element: 'wall' },
      { x: 100, y: 64, w: 4, h: 5, element: 'wall' },
      { x: 53, y: 52, w: 5, h: 16, element: 'wood' },

      // ========= FLOOR 2 (PARLOR, y=116): Land right (x=94) -> Trapdoor 2 left (x=24) =========
      { x: 46, y: 71, w: 3, h: 32, element: 'wall' },
      { x: 62, y: 71, w: 3, h: 32, element: 'wall' },
      { x: 49, y: 73, w: 13, h: 10, element: 'water' },
      { x: 53, y: 90, w: 6, h: 7, element: 'acid' },

      { x: 14, y: 116, w: 4, h: 5, element: 'wall' },
      { x: 30, y: 116, w: 18, h: 5, element: 'wall' },
      { x: 48, y: 121, w: 14, h: 3, element: 'wall' },
      { x: 62, y: 116, w: 42, h: 5, element: 'wall' },
      { x: 53, y: 110, w: 6, h: 11, element: 'boulder' },

      // ========= FLOOR 1 (GROUND, y=164): Land left (x=24) -> Grand Exit right (x=96) =========
      // Left-mid Sand chute over Spikes
      { x: 36, y: 121, w: 3, h: 27, element: 'wall' },
      { x: 52, y: 121, w: 3, h: 27, element: 'wall' },
      { x: 39, y: 134, w: 13, h: 11, element: 'sand', density: 0.94 },

      // Right-mid Water + Boss Burglar Hot-Drop over Hot Lava Pit
      { x: 62, y: 121, w: 3, h: 29, element: 'wall' },
      { x: 80, y: 121, w: 3, h: 29, element: 'wall' },
      { x: 65, y: 123, w: 15, h: 10, element: 'water' },

      // Ground Floor deck: Landing (left) | Spike Pit (38..53) | Island | Hot Lava Pit (63..79) | Exit (right)
      { x: 14, y: 164, w: 24, h: 8, element: 'wall' },
      { x: 53, y: 164, w: 10, h: 8, element: 'wall' },
      { x: 79, y: 164, w: 25, h: 8, element: 'wall' },
      { x: 38, y: 168, w: 15, h: 4, element: 'spikes' },
      { x: 63, y: 165, w: 16, h: 7, element: 'lava' },
    ],
    pins: [
      // Floor 3 pins
      { id: 'p_w3', x1: 49, y1: 31, x2: 62, y2: 31, dirX: 1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 2 },
      { id: 'p_burn', x1: 49, y1: 46, x2: 62, y2: 46, dirX: -1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 1 },
      { id: 'p_td1', x1: 88, y1: 65, x2: 100, y2: 65, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 8 },
      // Floor 2 pins
      { id: 'p_w2', x1: 49, y1: 85, x2: 62, y2: 85, dirX: 1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 4 },
      { id: 'p_acid', x1: 49, y1: 99, x2: 62, y2: 99, dirX: -1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 3 },
      { id: 'p_td2', x1: 18, y1: 117, x2: 30, y2: 117, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 9 },
      // Floor 1 pins
      { id: 'p_sand', x1: 39, y1: 147, x2: 52, y2: 147, dirX: -1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 7 },
      { id: 'p_w1', x1: 65, y1: 135, x2: 80, y2: 135, dirX: 1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 6 },
      { id: 'p_drop', x1: 65, y1: 149, x2: 80, y2: 149, dirX: 1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 5 },
    ],
    hero: { x: 22, y: 64 },
    waypoints: [
      { x: 94, y: 64, dropToY: 116 },
      { x: 24, y: 116, dropToY: 164 },
    ],
    exit: { x: 96, y: 164 },
    enemies: [
      { id: 'clocktower_boss', x: 72, y: 147, kind: 'burglar' },
    ],
  },

  // =========================================================================
  // GRANDMASTER WING (17–21) — DECOYS, AQUEDUCTS, FLOOD VALVES & DUAL GUARDS
  // =========================================================================

  {
    id: 17,
    name: 'Acidic Ambush',
    floorLabel: 'Grandmaster • Wing 1',
    subtitle: 'Dodge the decoy lava, dissolve the stone + guard, and hot-drop the sentinel',
    theme: 'alchemist',
    isGrandManor: true,
    gridW: 114,
    gridH: 172,
    hint: 'Ignore the far-left Lava trap! 1) Drop Acid onto the stone boulder & left guard. 2) Neutralize Acid with left Water. 3) Drop the right guard into HOT Lava, then cool with right Water. 4) Drop Sand onto spikes, then open the divider & Exit Gate!',
    parMoves: 7,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 18, w: 86, h: 136 },
    ],
    rects: [
      { x: 11, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 100, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 11, y: 154, w: 92, h: 4, element: 'wall' },
      { x: 11, y: 16, w: 92, h: 3, element: 'wall' },

      // Far-left Decoy Lava trap above Hero (DO NOT PULL!)
      { x: 26, y: 19, w: 3, h: 108, element: 'wall' },
      { x: 15, y: 24, w: 10, h: 16, element: 'lava' },

      // Chute 1 (29..44): Water over Acid -> over Stone Boulder + Left Guard
      { x: 44, y: 19, w: 3, h: 108, element: 'wall' },
      { x: 29, y: 31, w: 15, h: 10, element: 'water' },
      { x: 33, y: 67, w: 8, h: 6, element: 'acid' },

      // Chute 2 (50..65): Water over Guard #2 Hot-Drop -> over Hot Lava Pit
      { x: 47, y: 19, w: 3, h: 66, element: 'wall' },
      { x: 65, y: 19, w: 3, h: 66, element: 'wall' },
      { x: 50, y: 31, w: 15, h: 10, element: 'water' },

      // Chute 3 (74..86): Sand over Spikes
      { x: 71, y: 26, w: 3, h: 38, element: 'wall' },
      { x: 86, y: 26, w: 3, h: 38, element: 'wall' },
      { x: 74, y: 47, w: 12, h: 11, element: 'sand', density: 0.94 },

      // Ground floor: Hero | Acid Stone Pit (29..44) | Island | Hot Lava Pit (50..65) | Island | Spike Pit (74..86) | Exit
      { x: 14, y: 144, w: 15, h: 10, element: 'wall' },
      { x: 29, y: 151, w: 15, h: 3, element: 'wall' },
      { x: 44, y: 144, w: 6, h: 10, element: 'wall' },
      { x: 65, y: 144, w: 9, h: 10, element: 'wall' },
      { x: 86, y: 144, w: 14, h: 10, element: 'wall' },

      { x: 35, y: 141, w: 5, h: 10, element: 'boulder' },
      { x: 50, y: 145, w: 15, h: 9, element: 'lava' },
      { x: 74, y: 149, w: 12, h: 5, element: 'spikes' },
    ],
    pins: [
      { id: 'p_trap', x1: 14, y1: 44, x2: 26, y2: 44, dirX: -1, dirY: 0, pullDist: 16, style: 'steel' },
      { id: 'p_w1', x1: 29, y1: 43, x2: 44, y2: 43, dirX: -1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 2 },
      { id: 'p_acid', x1: 29, y1: 75, x2: 44, y2: 75, dirX: -1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 1 },
      { id: 'p_w2', x1: 50, y1: 43, x2: 65, y2: 43, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 4 },
      { id: 'p_drop', x1: 50, y1: 81, x2: 65, y2: 81, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 3 },
      { id: 'p_sand', x1: 74, y1: 60, x2: 86, y2: 60, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 5 },
      { id: 'p_div', x1: 47, y1: 108, x2: 47, y2: 143, dirX: 0, dirY: 1, pullDist: 38, style: 'brass', hintOrder: 6 },
      { id: 'p_gate', x1: 89, y1: 108, x2: 89, y2: 143, dirX: 0, dirY: 1, pullDist: 38, style: 'steel', hintOrder: 7 },
    ],
    hero: { x: 20, y: 144 },
    exit: { x: 95, y: 144 },
    enemies: [
      { id: 'ambush_g1', x: 42, y: 150, kind: 'burglar' },
      { id: 'ambush_g2', x: 57, y: 79, kind: 'burglar' },
    ],
  },

  {
    id: 18,
    name: 'The Acid-Lava Vault',
    floorLabel: 'Grandmaster • Wing 2',
    subtitle: 'Dissolve the stone vault cap, burn the timber seal, then claim the gold',
    theme: 'parlor',
    isGrandManor: true,
    gridW: 114,
    gridH: 172,
    hint: 'Ignore the far-right Lava trap! 1) Pull Lava first to burn the wood onto the catch pin. 2) Pull Acid to dissolve the stone cap. 3) Pull left Water to neutralize the Acid and cool the Lava. 4) Release the catch pin, then drop the Gold!',
    parMoves: 5,
    winGoal: 'collect_gold',
    interiors: [
      { x: 14, y: 18, w: 86, h: 136 },
    ],
    rects: [
      { x: 11, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 100, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 11, y: 154, w: 92, h: 4, element: 'wall' },
      { x: 11, y: 16, w: 92, h: 3, element: 'wall' },

      // Center Vault Shaft (45..69)
      { x: 42, y: 19, w: 3, h: 48, element: 'wall' },
      { x: 69, y: 19, w: 3, h: 52, element: 'wall' },
      { x: 47, y: 21, w: 20, h: 16, element: 'gold', density: 0.92 },

      // Upper-left Acid + Water 1 chute spilling onto Stone Cap at y=72
      { x: 14, y: 69, w: 28, h: 3, element: 'wall' },
      { x: 18, y: 29, w: 22, h: 10, element: 'water' },
      { x: 20, y: 50, w: 18, h: 6, element: 'acid' },

      // Lower vault side walls, leaving a 2-cell acid spill gap above the cap
      { x: 42, y: 69, w: 3, h: 42, element: 'wall' },
      { x: 69, y: 71, w: 3, h: 40, element: 'wall' },

      // Stone Vault Cap inside center shaft
      { x: 45, y: 71, w: 24, h: 4, element: 'boulder' },
      // Lava inside center shaft above Wood Cap (starts under the acid/water chute)
      { x: 46, y: 90, w: 19, h: 5, element: 'lava' },

      // Isolated Decoy Lava (protected by its own chute)
      { x: 83, y: 19, w: 3, h: 79, element: 'wall' },
      { x: 87, y: 55, w: 11, h: 10, element: 'lava' },

      // Lower Wood Seal flanked by walls
      { x: 14, y: 107, w: 31, h: 4, element: 'wall' },
      { x: 69, y: 107, w: 31, h: 4, element: 'wall' },
      { x: 45, y: 107, w: 24, h: 4, element: 'wood' },

      // Catch-pin funnel protecting Hero at bottom center
      { x: 14, y: 122, w: 31, h: 3, element: 'wall' },
      { x: 69, y: 122, w: 31, h: 3, element: 'wall' },
    ],
    pins: [
      { id: 'p_gold', x1: 45, y1: 39, x2: 69, y2: 39, dirX: -1, dirY: 0, pullDist: 26, style: 'brass', hintOrder: 5 },
      { id: 'p_w1', x1: 14, y1: 41, x2: 42, y2: 41, dirX: -1, dirY: 0, pullDist: 22, style: 'brass', hintOrder: 3 },
      { id: 'p_acid', x1: 14, y1: 58, x2: 42, y2: 58, dirX: -1, dirY: 0, pullDist: 22, style: 'steel', hintOrder: 2 },
      { id: 'p_lava', x1: 45, y1: 97, x2: 69, y2: 97, dirX: -1, dirY: 0, pullDist: 26, style: 'steel', hintOrder: 1 },
      { id: 'p_trap', x1: 86, y1: 68, x2: 100, y2: 68, dirX: 1, dirY: 0, pullDist: 18, style: 'steel' },
      { id: 'p_catch', x1: 45, y1: 123, x2: 69, y2: 123, dirX: 1, dirY: 0, pullDist: 26, style: 'brass', hintOrder: 4 },
    ],
    hero: { x: 57, y: 154 },
    exit: { x: 57, y: 154 },
  },

  {
    id: 19,
    name: 'Triple Split Aqueduct',
    floorLabel: 'Grandmaster • Wing 3',
    subtitle: 'Route ONE water tank through 3 re-insertable hatches to clear stone, wood & guard',
    theme: 'kitchen',
    isGrandManor: true,
    gridW: 114,
    gridH: 172,
    canDrown: true,
    hint: '1) Drop Acid (left), Lava (mid), and Burglar (right) into their pits. 2) Open Hatch 1, pulse Top Water, RE-INSERT Top Water, then close Hatch 1. 3) Do the same for Hatch 2 and Hatch 3 — keep Top Water re-inserted between pulses so you do not flood!',
    parMoves: 14,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 18, w: 86, h: 136 },
    ],
    rects: [
      { x: 11, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 100, y: 16, w: 3, h: 141, element: 'wall' },
      { x: 11, y: 154, w: 92, h: 4, element: 'wall' },
      { x: 11, y: 16, w: 92, h: 3, element: 'wall' },

      // Top-left Pressurized Water Tank supplying the 3-hatch horizontal aqueduct
      { x: 52, y: 19, w: 3, h: 25, element: 'wall' },
      { x: 14, y: 41, w: 11, h: 3, element: 'wall' },
      { x: 37, y: 41, w: 18, h: 3, element: 'wall' },
      { x: 15, y: 28, w: 37, h: 13, element: 'water' },

      // Aqueduct channel floor at y=60 with THREE re-insertable hatches: Left(25..37), Mid(50..60), Right(74..84)
      { x: 14, y: 60, w: 11, h: 3, element: 'wall' },
      { x: 37, y: 60, w: 13, h: 3, element: 'wall' },
      { x: 60, y: 60, w: 14, h: 3, element: 'wall' },
      { x: 84, y: 60, w: 16, h: 3, element: 'wall' },

      // Lower Chute 1 (Acid -> Stone centered inside wider 25..38 pit so Acid never splashes onto Hero!)
      { x: 22, y: 63, w: 3, h: 68, element: 'wall' },
      { x: 37, y: 63, w: 3, h: 68, element: 'wall' },
      { x: 29, y: 77, w: 6, h: 6, element: 'acid' },

      // Lower Chute 2 (Lava -> Wood)
      { x: 47, y: 63, w: 3, h: 64, element: 'wall' },
      { x: 60, y: 63, w: 3, h: 64, element: 'wall' },
      { x: 51, y: 78, w: 8, h: 5, element: 'lava' },

      // Lower Chute 3 (Burglar Hot-Drop -> Hot Lava Pit)
      { x: 71, y: 63, w: 3, h: 32, element: 'wall' },
      { x: 84, y: 63, w: 3, h: 32, element: 'wall' },

      // Ground floor: Hero | Stone Pit (25..38) | Island | Wood Pit (50..60) | Island | Lava Pit (74..86) | Exit
      { x: 14, y: 144, w: 11, h: 10, element: 'wall' },
      { x: 25, y: 151, w: 13, h: 3, element: 'wall' },
      { x: 38, y: 144, w: 12, h: 10, element: 'wall' },
      { x: 60, y: 144, w: 14, h: 10, element: 'wall' },
      { x: 86, y: 144, w: 14, h: 10, element: 'wall' },

      { x: 30, y: 138, w: 4, h: 13, element: 'boulder' },
      { x: 52, y: 132, w: 6, h: 22, element: 'wood' },
      { x: 74, y: 145, w: 12, h: 9, element: 'lava' },
    ],
    pins: [
      { id: 'p_tank', x1: 25, y1: 42, x2: 37, y2: 42, dirX: -1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 5 },
      { id: 'p_h1', x1: 25, y1: 61, x2: 37, y2: 61, dirX: -1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 4 },
      { id: 'p_h2', x1: 50, y1: 61, x2: 60, y2: 61, dirX: -1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 6 },
      { id: 'p_h3', x1: 74, y1: 61, x2: 84, y2: 61, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 7 },
      { id: 'p_acid', x1: 25, y1: 85, x2: 37, y2: 85, dirX: -1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 1 },
      { id: 'p_lava', x1: 50, y1: 85, x2: 60, y2: 85, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 2 },
      { id: 'p_drop', x1: 74, y1: 85, x2: 84, y2: 85, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 3 },
    ],
    hero: { x: 18, y: 144 },
    exit: { x: 94, y: 144 },
    enemies: [
      { id: 'aqueduct_guard', x: 79, y: 83, kind: 'burglar' },
    ],
  },

  {
    id: 20,
    name: 'Twin Canals',
    floorLabel: 'Grandmaster • Wing 4',
    subtitle: 'Ignite floating oil canals on BOTH stories, then defeat the catacomb guard',
    theme: 'boiler',
    isGrandManor: true,
    gridW: 116,
    gridH: 176,
    hint: 'Floor 2: Pull Oil FIRST across the upper canal, then Spark it, then open the Trapdoor. Floor 1: Pull lower Oil FIRST, then Spark it, drop the Guard into HOT lava -> cool with Water, and drop Sand on the spikes!',
    parMoves: 8,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 18, w: 88, h: 140 },
    ],
    rects: [
      { x: 11, y: 16, w: 3, h: 145, element: 'wall' },
      { x: 102, y: 16, w: 3, h: 145, element: 'wall' },
      { x: 11, y: 158, w: 94, h: 4, element: 'wall' },
      { x: 11, y: 16, w: 94, h: 3, element: 'wall' },

      // ---- FLOOR 2 (y=80): Floating Oil Canal #1 + Canopy Wood ----
      { x: 32, y: 19, w: 3, h: 48, element: 'wall' },
      { x: 45, y: 19, w: 3, h: 39, element: 'wall' },
      { x: 37, y: 28, w: 5, h: 2, element: 'lava' },
      { x: 35, y: 44, w: 10, h: 9, element: 'oil' },
      { x: 52, y: 55, w: 16, h: 3, element: 'wall' },

      { x: 14, y: 80, w: 19, h: 10, element: 'wall' },
      { x: 33, y: 88, w: 32, h: 3, element: 'wall' },
      { x: 65, y: 80, w: 19, h: 10, element: 'wall' },
      { x: 96, y: 80, w: 6, h: 10, element: 'wall' },
      { x: 33, y: 85, w: 24, h: 3, element: 'water' },
      { x: 57, y: 78, w: 4, h: 10, element: 'wood' },

      // ---- FLOOR 1 (y=148): Oil Canal #2 (right->left) + Guard Hot-Drop + Spikes ----
      // Sand chute above left spikes (x=24..37)
      { x: 21, y: 92, w: 3, h: 32, element: 'wall' },
      { x: 36, y: 92, w: 3, h: 32, element: 'wall' },
      { x: 24, y: 108, w: 12, h: 12, element: 'sand', density: 0.94 },

      // Mid Guard Hot-Drop + Water (x=40..54)
      { x: 40, y: 91, w: 3, h: 33, element: 'wall' },
      { x: 54, y: 91, w: 3, h: 33, element: 'wall' },
      { x: 43, y: 93, w: 11, h: 11, element: 'water' },

      // Right Oil + Spark above Canal #2 (x=59..86)
      { x: 74, y: 91, w: 3, h: 33, element: 'wall' },
      { x: 87, y: 91, w: 3, h: 40, element: 'wall' },
      { x: 79, y: 96, w: 5, h: 2, element: 'lava' },
      { x: 77, y: 109, w: 10, h: 9, element: 'oil' },
      { x: 58, y: 128, w: 14, h: 3, element: 'wall' },

      // Floor 1 deck: Exit (left) | Spike Pit (23..37) | Island | Hot Lava Pit (41..55) | Canal #2 (58..87) | Landing (right)
      { x: 14, y: 148, w: 9, h: 10, element: 'wall' },
      { x: 37, y: 148, w: 4, h: 10, element: 'wall' },
      { x: 55, y: 148, w: 6, h: 10, element: 'wall' },
      { x: 61, y: 155, w: 26, h: 3, element: 'wall' },
      { x: 87, y: 148, w: 15, h: 10, element: 'wall' },

      { x: 23, y: 153, w: 14, h: 5, element: 'spikes' },
      { x: 41, y: 149, w: 14, h: 9, element: 'lava' },
      { x: 64, y: 151, w: 23, h: 4, element: 'water' },
      { x: 61, y: 146, w: 3, h: 9, element: 'wood' },
    ],
    pins: [
      // Floor 2
      { id: 'p_spark1', x1: 35, y1: 33, x2: 45, y2: 33, dirX: -1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 2 },
      { id: 'p_oil1', x1: 35, y1: 55, x2: 45, y2: 55, dirX: -1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 1 },
      { id: 'p_td', x1: 84, y1: 82, x2: 96, y2: 82, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 3 },
      // Floor 1
      { id: 'p_sand', x1: 24, y1: 122, x2: 36, y2: 122, dirX: -1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 8 },
      { id: 'p_w1', x1: 43, y1: 106, x2: 54, y2: 106, dirX: -1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 7 },
      { id: 'p_drop', x1: 43, y1: 122, x2: 54, y2: 122, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 6 },
      { id: 'p_spark2', x1: 77, y1: 100, x2: 87, y2: 100, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 5 },
      { id: 'p_oil2', x1: 77, y1: 120, x2: 87, y2: 120, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 4 },
    ],
    hero: { x: 20, y: 80 },
    waypoints: [
      { x: 90, y: 80, dropToY: 148 },
    ],
    exit: { x: 18, y: 148 },
    enemies: [
      { id: 'canal_guard', x: 48, y: 120, kind: 'burglar' },
    ],
  },

  {
    id: 21,
    name: 'The Flooded Foundry',
    floorLabel: 'Grandmaster • Wing 5',
    subtitle: 'Two pressurized flood valves, acid stone & two sentinels across 2 stories',
    theme: 'boiler',
    isGrandManor: true,
    gridW: 116,
    gridH: 176,
    canDrown: true,
    hint: 'Floor 2: Burn Wood with Lava -> pulse & RE-INSERT the Floor 2 flood valve -> dissolve Stone with Acid -> neutralize with right Water, then pull the shield gate. Floor 1: Drop Acid on Guard 1, neutralize with Water, drop Guard 2 into Lava, pulse & RE-INSERT Floor 1 flood valve, drop Sand on spikes, then open Trapdoor!',
    parMoves: 13,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 18, w: 88, h: 140 },
    ],
    rects: [
      { x: 11, y: 16, w: 3, h: 145, element: 'wall' },
      { x: 102, y: 16, w: 3, h: 145, element: 'wall' },
      { x: 11, y: 158, w: 94, h: 4, element: 'wall' },
      { x: 11, y: 16, w: 94, h: 3, element: 'wall' },

      // ---- FLOOR 2 (y=80): Pressurized Valve over Lava+Wood & Acid+Stone ----
      // Left chute (31..43): Pressurized Water Valve over Lava over Wood
      { x: 28, y: 19, w: 3, h: 49, element: 'wall' },
      { x: 43, y: 19, w: 3, h: 49, element: 'wall' },
      { x: 31, y: 38, w: 4, h: 3, element: 'wall' },
      { x: 39, y: 38, w: 4, h: 3, element: 'wall' },
      { x: 31, y: 27, w: 12, h: 10, element: 'water' },
      { x: 33, y: 52, w: 8, h: 4, element: 'lava' },

      // Right chute (54..68): Water over Acid over Stone
      { x: 51, y: 19, w: 3, h: 49, element: 'wall' },
      { x: 68, y: 19, w: 3, h: 49, element: 'wall' },
      { x: 54, y: 27, w: 14, h: 10, element: 'water' },
      { x: 56, y: 48, w: 10, h: 7, element: 'acid' },

      // Floor 2 deck (y=80) with Wood pit (31..43), Acid Stone pit (54..68), Trapdoor (84..96)
      { x: 14, y: 80, w: 17, h: 10, element: 'wall' },
      { x: 31, y: 87, w: 12, h: 3, element: 'wall' },
      { x: 43, y: 80, w: 11, h: 10, element: 'wall' },
      { x: 54, y: 87, w: 14, h: 3, element: 'wall' },
      { x: 68, y: 80, w: 16, h: 10, element: 'wall' },
      { x: 96, y: 80, w: 6, h: 10, element: 'wall' },
      { x: 35, y: 68, w: 5, h: 19, element: 'wood' },
      { x: 58, y: 74, w: 5, h: 13, element: 'boulder' },

      // ---- FLOOR 1 (y=148): Spikes + Acid/Guard 1 + Pressurized Valve/Guard 2 ----
      { x: 25, y: 92, w: 3, h: 32, element: 'wall' },
      { x: 38, y: 92, w: 3, h: 32, element: 'wall' },
      { x: 28, y: 107, w: 10, h: 13, element: 'sand', density: 0.94 },

      { x: 43, y: 91, w: 3, h: 34, element: 'wall' },
      { x: 57, y: 91, w: 3, h: 34, element: 'wall' },
      { x: 46, y: 93, w: 11, h: 10, element: 'water' },
      { x: 46, y: 112, w: 10, h: 6, element: 'acid' },

      // Pressurized Tank spanning top-right of Floor 1 (x=61..82) above Guard 2 Hot-Drop!
      { x: 60, y: 91, w: 3, h: 34, element: 'wall' },
      { x: 80, y: 91, w: 3, h: 34, element: 'wall' },
      { x: 63, y: 106, w: 6, h: 3, element: 'wall' },
      { x: 74, y: 106, w: 6, h: 3, element: 'wall' },
      { x: 63, y: 96, w: 17, h: 10, element: 'water' },

      // Floor 1 deck: Exit (left) | Spikes (27..39) | Island | Acid Guard 1 (44..58) | Island | Hot Lava Guard 2 (62..78) | Landing
      { x: 14, y: 148, w: 13, h: 10, element: 'wall' },
      { x: 39, y: 148, w: 5, h: 10, element: 'wall' },
      { x: 44, y: 155, w: 14, h: 3, element: 'wall' },
      { x: 58, y: 148, w: 4, h: 10, element: 'wall' },
      { x: 78, y: 148, w: 24, h: 10, element: 'wall' },

      { x: 27, y: 153, w: 12, h: 5, element: 'spikes' },
      { x: 62, y: 149, w: 16, h: 9, element: 'lava' },
    ],
    pins: [
      // Floor 2
      { id: 'p_v2', x1: 35, y1: 39, x2: 39, y2: 39, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 2 },
      { id: 'p_burn', x1: 31, y1: 58, x2: 43, y2: 58, dirX: -1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 1 },
      { id: 'p_w2', x1: 54, y1: 39, x2: 68, y2: 39, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 4 },
      { id: 'p_acid2', x1: 54, y1: 58, x2: 68, y2: 58, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 3 },
      { id: 'p_shield', x1: 28, y1: 68, x2: 28, y2: 79, dirX: 0, dirY: 1, pullDist: 12, style: 'steel', hintOrder: 5 },
      { id: 'p_td', x1: 84, y1: 82, x2: 96, y2: 82, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 11 },
      // Floor 1
      { id: 'p_sand', x1: 28, y1: 122, x2: 38, y2: 122, dirX: -1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 10 },
      { id: 'p_w1', x1: 46, y1: 105, x2: 57, y2: 105, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 7 },
      { id: 'p_acid1', x1: 46, y1: 120, x2: 57, y2: 120, dirX: -1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 6 },
      { id: 'p_v1', x1: 68, y1: 107, x2: 75, y2: 107, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 9 },
      { id: 'p_drop', x1: 63, y1: 121, x2: 80, y2: 121, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 8 },
    ],
    hero: { x: 20, y: 80 },
    waypoints: [
      { x: 90, y: 80, dropToY: 148 },
    ],
    exit: { x: 19, y: 148 },
    enemies: [
      { id: 'foundry_g1', x: 51, y: 154, kind: 'burglar' },
      { id: 'foundry_g2', x: 71, y: 119, kind: 'burglar' },
    ],
  },

  // =========================================================================
  // APEX CITADEL (22–26) — THREE-STORY GAUNTLETS & ALL-MECHANICS FINALE
  // =========================================================================

  {
    id: 22,
    name: 'Clockwork Labyrinth',
    floorLabel: 'Apex Citadel • Tier 1',
    subtitle: 'Acid, floating oil canal, twin guards & exit gate across 3 stories',
    theme: 'citadel',
    isGrandManor: true,
    gridW: 118,
    gridH: 188,
    hint: 'Floor 3: Dissolve Stone with Acid -> neutralize with Water. Floor 2: Pull Oil FIRST across the canal, then Spark it -> drop Guard 1 into HOT lava -> cool with Water. Floor 1: Drop Guard 2 into HOT lava -> cool with Water -> drop Sand on spikes -> open BOTH Trapdoors & Exit Gate!',
    parMoves: 12,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 16, w: 90, h: 156 },
    ],
    rects: [
      { x: 11, y: 14, w: 3, h: 161, element: 'wall' },
      { x: 104, y: 14, w: 3, h: 161, element: 'wall' },
      { x: 11, y: 172, w: 96, h: 4, element: 'wall' },
      { x: 11, y: 14, w: 96, h: 3, element: 'wall' },

      // ========= FLOOR 3 (y=64): Acid + Water -> Stone Boulder =========
      { x: 46, y: 17, w: 3, h: 34, element: 'wall' },
      { x: 62, y: 17, w: 3, h: 34, element: 'wall' },
      { x: 49, y: 19, w: 13, h: 11, element: 'water' },
      { x: 52, y: 39, w: 7, h: 5, element: 'acid' },

      { x: 14, y: 64, w: 34, h: 5, element: 'wall' },
      { x: 48, y: 68, w: 14, h: 3, element: 'wall' },
      { x: 62, y: 64, w: 26, h: 5, element: 'wall' },
      { x: 100, y: 64, w: 4, h: 5, element: 'wall' },
      { x: 52, y: 58, w: 5, h: 10, element: 'boulder' },

      // ========= FLOOR 2 (y=116): Oil Canal (right->left) + Guard 1 Hot-Drop (left-mid) =========
      // Guard 1 + Water chute (32..46)
      { x: 32, y: 71, w: 3, h: 28, element: 'wall' },
      { x: 46, y: 71, w: 3, h: 28, element: 'wall' },
      { x: 35, y: 73, w: 11, h: 9, element: 'water' },

      // Oil + Spark chute (68..76) spilling left onto compact Water Canal (55..75)
      { x: 65, y: 71, w: 3, h: 25, element: 'wall' },
      { x: 76, y: 71, w: 3, h: 31, element: 'wall' },
      { x: 70, y: 74, w: 4, h: 2, element: 'lava' },
      { x: 68, y: 81, w: 8, h: 11, element: 'oil' },
      { x: 50, y: 101, w: 12, h: 3, element: 'wall' },

      { x: 14, y: 116, w: 4, h: 6, element: 'wall' },
      { x: 30, y: 116, w: 4, h: 6, element: 'wall' },
      { x: 34, y: 120, w: 11, h: 3, element: 'wall' },
      { x: 34, y: 117, w: 11, h: 3, element: 'lava' },
      { x: 45, y: 116, w: 8, h: 6, element: 'wall' },
      { x: 53, y: 120, w: 23, h: 3, element: 'wall' },
      { x: 55, y: 117, w: 21, h: 3, element: 'water' },
      { x: 53, y: 114, w: 2, h: 6, element: 'wood' },
      { x: 55, y: 109, w: 13, h: 8, element: 'oil' },
      { x: 76, y: 116, w: 28, h: 6, element: 'wall' },

      // ========= FLOOR 1 (y=164): Spikes + Guard 2 Hot-Drop + Exit Gate =========
      { x: 36, y: 123, w: 3, h: 25, element: 'wall' },
      { x: 51, y: 123, w: 3, h: 25, element: 'wall' },
      { x: 39, y: 134, w: 12, h: 11, element: 'sand', density: 0.94 },

      { x: 61, y: 123, w: 3, h: 27, element: 'wall' },
      { x: 78, y: 123, w: 3, h: 27, element: 'wall' },
      { x: 64, y: 125, w: 14, h: 9, element: 'water' },

      { x: 14, y: 164, w: 24, h: 8, element: 'wall' },
      { x: 52, y: 164, w: 10, h: 8, element: 'wall' },
      { x: 77, y: 164, w: 27, h: 8, element: 'wall' },
      { x: 38, y: 168, w: 14, h: 4, element: 'spikes' },
      { x: 62, y: 165, w: 15, h: 7, element: 'lava' },
    ],
    pins: [
      // Floor 3
      { id: 'p_w3', x1: 49, y1: 32, x2: 62, y2: 32, dirX: 1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 2 },
      { id: 'p_acid', x1: 49, y1: 46, x2: 62, y2: 46, dirX: -1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 1 },
      { id: 'p_td1', x1: 88, y1: 65, x2: 100, y2: 65, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 10 },
      // Floor 2
      { id: 'p_w2', x1: 35, y1: 84, x2: 46, y2: 84, dirX: -1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 6 },
      { id: 'p_drop1', x1: 35, y1: 97, x2: 46, y2: 97, dirX: -1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 5 },
      { id: 'p_spark', x1: 68, y1: 79, x2: 76, y2: 79, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 4 },
      { id: 'p_oil', x1: 68, y1: 94, x2: 76, y2: 94, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 3 },
      { id: 'p_td2', x1: 18, y1: 117, x2: 30, y2: 117, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 11 },
      // Floor 1
      { id: 'p_sand', x1: 39, y1: 147, x2: 51, y2: 147, dirX: -1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 9 },
      { id: 'p_w1', x1: 64, y1: 136, x2: 78, y2: 136, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 8 },
      { id: 'p_drop2', x1: 64, y1: 149, x2: 78, y2: 149, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 7 },
      { id: 'p_gate', x1: 85, y1: 130, x2: 85, y2: 163, dirX: 0, dirY: 1, pullDist: 36, style: 'steel', hintOrder: 12 },
    ],
    hero: { x: 22, y: 64 },
    waypoints: [
      { x: 94, y: 64, dropToY: 116 },
      { x: 24, y: 116, dropToY: 164 },
    ],
    exit: { x: 96, y: 164 },
    enemies: [
      { id: 'labyrinth_g1', x: 40, y: 95, kind: 'burglar' },
      { id: 'labyrinth_g2', x: 71, y: 147, kind: 'burglar' },
    ],
  },

  {
    id: 23,
    name: 'Venom & Embers',
    floorLabel: 'Apex Citadel • Tier 2',
    subtitle: 'Decoy lava, pressurized floor valve, acid-sand hazard & 2 sentinels',
    theme: 'alchemist',
    isGrandManor: true,
    gridW: 118,
    gridH: 188,
    canDrown: true,
    hint: 'Leave the top-left Lava trap closed! Floor 3: Acid -> Water. Floor 2: Burn Wood with Lava, drop Guard 1 into Lava, then pulse & RE-INSERT the Water valve. Floor 1: Dissolve Stone with Acid -> neutralize with Water, drop Guard 2 into HOT Lava -> cool with Water, drop Sand on spikes, then open BOTH Trapdoors!',
    parMoves: 13,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 16, w: 90, h: 156 },
    ],
    rects: [
      { x: 11, y: 14, w: 3, h: 161, element: 'wall' },
      { x: 104, y: 14, w: 3, h: 161, element: 'wall' },
      { x: 11, y: 172, w: 96, h: 4, element: 'wall' },
      { x: 11, y: 14, w: 96, h: 3, element: 'wall' },

      // ========= FLOOR 3 (y=64): Decoy Lava above Hero + Acid/Water over Stone =========
      { x: 29, y: 17, w: 3, h: 28, element: 'wall' },
      { x: 16, y: 19, w: 12, h: 10, element: 'lava' },

      { x: 46, y: 17, w: 3, h: 34, element: 'wall' },
      { x: 62, y: 17, w: 3, h: 34, element: 'wall' },
      { x: 49, y: 19, w: 13, h: 11, element: 'water' },
      { x: 52, y: 39, w: 7, h: 5, element: 'acid' },

      { x: 14, y: 64, w: 34, h: 5, element: 'wall' },
      { x: 48, y: 68, w: 14, h: 3, element: 'wall' },
      { x: 62, y: 64, w: 26, h: 5, element: 'wall' },
      { x: 100, y: 64, w: 4, h: 5, element: 'wall' },
      { x: 52, y: 58, w: 5, h: 10, element: 'boulder' },

      // ========= FLOOR 2 (y=116): Pressurized Flood Valve over Wood+Lava & Guard 1 =========
      // Wood chute (34..46) + Guard 1 Hot-Drop (52..66) under shared pressurized Water tank
      { x: 34, y: 71, w: 3, h: 32, element: 'wall' },
      { x: 46, y: 71, w: 3, h: 32, element: 'wall' },
      { x: 37, y: 89, w: 8, h: 4, element: 'lava' },

      { x: 52, y: 71, w: 3, h: 28, element: 'wall' },
      { x: 66, y: 71, w: 3, h: 28, element: 'wall' },
      { x: 55, y: 72, w: 11, h: 10, element: 'water' },

      // Floor 2 deck
      { x: 14, y: 116, w: 4, h: 5, element: 'wall' },
      { x: 30, y: 116, w: 5, h: 5, element: 'wall' },
      { x: 35, y: 120, w: 11, h: 3, element: 'wall' },
      { x: 46, y: 116, w: 6, h: 5, element: 'wall' },
      { x: 52, y: 120, w: 14, h: 3, element: 'wall' },
      { x: 52, y: 117, w: 14, h: 3, element: 'lava' },
      { x: 66, y: 116, w: 38, h: 5, element: 'wall' },
      { x: 38, y: 104, w: 5, h: 16, element: 'wood' },

      // Water above Floor 2 Wood chute (compact so it stays inside Wood pit)
      { x: 37, y: 74, w: 9, h: 5, element: 'water' },

      // ========= FLOOR 1 (y=164): Acid Boulder + Sand Spikes + Guard 2 Hot-Drop =========
      { x: 32, y: 123, w: 3, h: 28, element: 'wall' },
      { x: 46, y: 123, w: 3, h: 28, element: 'wall' },
      { x: 35, y: 125, w: 10, h: 5, element: 'water' },
      { x: 37, y: 136, w: 6, h: 7, element: 'acid' },

      { x: 51, y: 123, w: 3, h: 25, element: 'wall' },
      { x: 65, y: 123, w: 3, h: 25, element: 'wall' },
      { x: 54, y: 133, w: 11, h: 12, element: 'sand', density: 0.94 },

      { x: 71, y: 123, w: 3, h: 27, element: 'wall' },
      { x: 87, y: 123, w: 3, h: 27, element: 'wall' },
      { x: 74, y: 125, w: 13, h: 9, element: 'water' },

      { x: 14, y: 164, w: 19, h: 8, element: 'wall' },
      { x: 33, y: 169, w: 12, h: 3, element: 'wall' },
      { x: 45, y: 164, w: 6, h: 8, element: 'wall' },
      { x: 65, y: 164, w: 6, h: 8, element: 'wall' },
      { x: 86, y: 164, w: 18, h: 8, element: 'wall' },

      { x: 37, y: 158, w: 5, h: 11, element: 'boulder' },
      { x: 51, y: 168, w: 14, h: 4, element: 'spikes' },
      { x: 71, y: 165, w: 15, h: 7, element: 'lava' },
    ],
    pins: [
      // Floor 3
      { id: 'p_trap', x1: 14, y1: 31, x2: 29, y2: 31, dirX: -1, dirY: 0, pullDist: 16, style: 'steel' },
      { id: 'p_w3', x1: 49, y1: 32, x2: 62, y2: 32, dirX: 1, dirY: 0, pullDist: 20, style: 'brass', hintOrder: 2 },
      { id: 'p_acid3', x1: 49, y1: 46, x2: 62, y2: 46, dirX: -1, dirY: 0, pullDist: 20, style: 'steel', hintOrder: 1 },
      { id: 'p_td1', x1: 88, y1: 65, x2: 100, y2: 65, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 12 },
      // Floor 2
      { id: 'p_w2a', x1: 37, y1: 82, x2: 46, y2: 82, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 4 },
      { id: 'p_burn2', x1: 37, y1: 95, x2: 46, y2: 95, dirX: -1, dirY: 0, pullDist: 16, style: 'steel', hintOrder: 3 },
      { id: 'p_w2b', x1: 55, y1: 84, x2: 66, y2: 84, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 6 },
      { id: 'p_drop1', x1: 55, y1: 97, x2: 66, y2: 97, dirX: 1, dirY: 0, pullDist: 16, style: 'steel', hintOrder: 5 },
      { id: 'p_td2', x1: 18, y1: 117, x2: 30, y2: 117, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 13 },
      // Floor 1
      { id: 'p_w1a', x1: 35, y1: 133, x2: 46, y2: 133, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 8 },
      { id: 'p_acid1', x1: 35, y1: 145, x2: 46, y2: 145, dirX: -1, dirY: 0, pullDist: 16, style: 'steel', hintOrder: 7 },
      { id: 'p_sand', x1: 54, y1: 147, x2: 65, y2: 147, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 11 },
      { id: 'p_w1b', x1: 74, y1: 136, x2: 87, y2: 136, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 10 },
      { id: 'p_drop2', x1: 74, y1: 149, x2: 87, y2: 149, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 9 },
    ],
    hero: { x: 20, y: 64 },
    waypoints: [
      { x: 94, y: 64, dropToY: 116 },
      { x: 24, y: 116, dropToY: 164 },
    ],
    exit: { x: 96, y: 164 },
    enemies: [
      { id: 'venom_g1', x: 60, y: 95, kind: 'burglar' },
      { id: 'venom_g2', x: 80, y: 147, kind: 'burglar' },
    ],
  },

  {
    id: 24,
    name: 'Skybridge Citadel',
    floorLabel: 'Apex Citadel • Tier 3',
    subtitle: 'Shared water bridge on Floor 3, floating oil canal on Floor 2 & dual guards below',
    theme: 'rooftop',
    isGrandManor: true,
    gridW: 118,
    gridH: 188,
    hint: 'Floor 3: Burn Wood with Lava & dissolve Stone with Acid, then open the Tank Valve and route top Water through Left Hatch -> RE-INSERT Left Hatch -> open Right Hatch! Floor 2: Pull Oil FIRST, then Spark it -> drop Guard 1 into Lava -> cool with Water. Floor 1: Sand on spikes -> Guard 2 hot-drop -> Water -> open the Trapdoors and the shield gate last!',
    parMoves: 16,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 16, w: 90, h: 156 },
    ],
    rects: [
      { x: 11, y: 14, w: 3, h: 161, element: 'wall' },
      { x: 104, y: 14, w: 3, h: 161, element: 'wall' },
      { x: 11, y: 172, w: 96, h: 4, element: 'wall' },
      { x: 11, y: 14, w: 96, h: 3, element: 'wall' },

      // ========= FLOOR 3 (y=64): Shared Water Bridge between Left Wood & Right Stone =========
      { x: 58, y: 17, w: 3, h: 18, element: 'wall' },
      { x: 28, y: 17, w: 3, h: 18, element: 'wall' },
      { x: 31, y: 32, w: 6, h: 3, element: 'wall' },
      { x: 49, y: 32, w: 9, h: 3, element: 'wall' },
      { x: 31, y: 24, w: 27, h: 8, element: 'water' },

      // Horizontal bridge channel at y=41 with Left Hatch (36..46) & Right Hatch (62..72)
      { x: 28, y: 41, w: 8, h: 3, element: 'wall' },
      { x: 46, y: 41, w: 16, h: 3, element: 'wall' },
      { x: 72, y: 41, w: 8, h: 3, element: 'wall' },

      // Left pit Lava -> Wood; Right pit Acid -> Stone (ends at y=51 so Hero corridor 52..62 is clear!)
      { x: 33, y: 44, w: 3, h: 8, element: 'wall' },
      { x: 46, y: 44, w: 3, h: 8, element: 'wall' },
      { x: 38, y: 46, w: 6, h: 3, element: 'lava' },

      { x: 59, y: 44, w: 3, h: 7, element: 'wall' },
      { x: 72, y: 44, w: 3, h: 7, element: 'wall' },
      { x: 64, y: 46, w: 6, h: 4, element: 'acid' },

      // Floor 3 deck
      { x: 14, y: 64, w: 22, h: 5, element: 'wall' },
      { x: 36, y: 67, w: 10, h: 3, element: 'wall' },
      { x: 46, y: 64, w: 16, h: 5, element: 'wall' },
      { x: 62, y: 67, w: 10, h: 3, element: 'wall' },
      { x: 72, y: 64, w: 16, h: 5, element: 'wall' },
      { x: 100, y: 64, w: 4, h: 5, element: 'wall' },
      { x: 39, y: 54, w: 4, h: 13, element: 'wood' },
      { x: 64, y: 58, w: 5, h: 9, element: 'boulder' },

      // ========= FLOOR 2 (y=116): Oil Canal + Guard 1 Hot-Drop =========
      { x: 32, y: 71, w: 3, h: 28, element: 'wall' },
      { x: 46, y: 71, w: 3, h: 28, element: 'wall' },
      { x: 35, y: 73, w: 11, h: 9, element: 'water' },

      { x: 65, y: 71, w: 3, h: 25, element: 'wall' },
      { x: 76, y: 71, w: 3, h: 31, element: 'wall' },
      { x: 70, y: 74, w: 4, h: 2, element: 'lava' },
      { x: 68, y: 81, w: 8, h: 11, element: 'oil' },
      { x: 50, y: 101, w: 12, h: 3, element: 'wall' },

      { x: 14, y: 116, w: 4, h: 6, element: 'wall' },
      { x: 30, y: 116, w: 4, h: 6, element: 'wall' },
      { x: 34, y: 120, w: 11, h: 3, element: 'wall' },
      { x: 34, y: 117, w: 11, h: 3, element: 'lava' },
      { x: 45, y: 116, w: 8, h: 6, element: 'wall' },
      { x: 53, y: 120, w: 23, h: 3, element: 'wall' },
      { x: 55, y: 117, w: 21, h: 3, element: 'water' },
      { x: 53, y: 114, w: 2, h: 6, element: 'wood' },
      { x: 55, y: 109, w: 13, h: 8, element: 'oil' },
      { x: 76, y: 116, w: 28, h: 6, element: 'wall' },

      // ========= FLOOR 1 (y=164): Sand Spikes + Guard 2 Hot-Drop + Exit Gate =========
      { x: 36, y: 123, w: 3, h: 25, element: 'wall' },
      { x: 51, y: 123, w: 3, h: 25, element: 'wall' },
      { x: 39, y: 134, w: 12, h: 11, element: 'sand', density: 0.94 },

      { x: 61, y: 123, w: 3, h: 27, element: 'wall' },
      { x: 78, y: 123, w: 3, h: 27, element: 'wall' },
      { x: 64, y: 125, w: 14, h: 9, element: 'water' },

      { x: 14, y: 164, w: 24, h: 8, element: 'wall' },
      { x: 52, y: 164, w: 10, h: 8, element: 'wall' },
      { x: 77, y: 164, w: 27, h: 8, element: 'wall' },
      { x: 38, y: 168, w: 14, h: 4, element: 'spikes' },
      { x: 62, y: 165, w: 15, h: 7, element: 'lava' },
    ],
    pins: [
      // Floor 3
      { id: 'p_tank', x1: 37, y1: 33, x2: 49, y2: 33, dirX: -1, dirY: 0, pullDist: 16, style: 'steel', hintOrder: 4 },
      { id: 'p_left', x1: 36, y1: 42, x2: 46, y2: 42, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 3 },
      { id: 'p_right', x1: 62, y1: 42, x2: 72, y2: 42, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 5 },
      { id: 'p_burn3', x1: 36, y1: 52, x2: 46, y2: 52, dirX: -1, dirY: 0, pullDist: 16, style: 'steel', hintOrder: 1 },
      { id: 'p_acid3', x1: 62, y1: 52, x2: 72, y2: 52, dirX: 1, dirY: 0, pullDist: 16, style: 'steel', hintOrder: 2 },
      { id: 'p_td1', x1: 88, y1: 65, x2: 100, y2: 65, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 13 },
      // Floor 2
      { id: 'p_w2', x1: 35, y1: 84, x2: 46, y2: 84, dirX: -1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 9 },
      { id: 'p_drop1', x1: 35, y1: 97, x2: 46, y2: 97, dirX: -1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 8 },
      { id: 'p_spark', x1: 68, y1: 79, x2: 76, y2: 79, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 7 },
      { id: 'p_oil', x1: 68, y1: 94, x2: 76, y2: 94, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 6 },
      { id: 'p_td2', x1: 18, y1: 117, x2: 30, y2: 117, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 14 },
      // Floor 1
      { id: 'p_sand', x1: 39, y1: 147, x2: 51, y2: 147, dirX: -1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 10 },
      { id: 'p_w1', x1: 64, y1: 136, x2: 78, y2: 136, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 12 },
      { id: 'p_drop2', x1: 64, y1: 149, x2: 78, y2: 149, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 11 },
      { id: 'p_gate', x1: 33, y1: 52, x2: 33, y2: 63, dirX: 0, dirY: 1, pullDist: 12, style: 'steel', hintOrder: 15 },
    ],
    hero: { x: 20, y: 64 },
    waypoints: [
      { x: 94, y: 64, dropToY: 116 },
      { x: 24, y: 116, dropToY: 164 },
    ],
    exit: { x: 96, y: 164 },
    enemies: [
      { id: 'sky_g1', x: 40, y: 95, kind: 'burglar' },
      { id: 'sky_g2', x: 71, y: 147, kind: 'burglar' },
    ],
  },

  {
    id: 25,
    name: 'The Royal Gauntlet',
    floorLabel: 'Apex Citadel • Tier 4',
    subtitle: '3 guards (one per floor!), oil canal, acid boulder & flood valve',
    theme: 'attic',
    isGrandManor: true,
    gridW: 120,
    gridH: 190,
    canDrown: true,
    hint: 'Floor 3: Burn Wood with Lava, drop Guard 1 into Lava, cool with Water, then pull the shield gate. Floor 2: Dissolve Stone + Guard 2 with Acid, neutralize with Water. Floor 1: Pull Oil FIRST then Spark it, drop Sand on spikes, drop Boss Guard 3 into Lava, pulse & RE-INSERT the Flood Valve, then open the Trapdoors and the shield gate last!',
    parMoves: 15,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 16, w: 92, h: 158 },
    ],
    rects: [
      { x: 11, y: 14, w: 3, h: 163, element: 'wall' },
      { x: 106, y: 14, w: 3, h: 163, element: 'wall' },
      { x: 11, y: 174, w: 98, h: 4, element: 'wall' },
      { x: 11, y: 14, w: 98, h: 3, element: 'wall' },

      // ========= FLOOR 3 (y=64): Wood+Lava (34..46) & Guard 1 Hot-Drop (54..68) =========
      { x: 34, y: 17, w: 3, h: 32, element: 'wall' },
      { x: 46, y: 17, w: 3, h: 32, element: 'wall' },
      { x: 37, y: 23, w: 8, h: 3, element: 'water' },
      { x: 38, y: 39, w: 7, h: 4, element: 'lava' },

      { x: 54, y: 17, w: 3, h: 32, element: 'wall' },
      { x: 68, y: 17, w: 3, h: 32, element: 'wall' },
      { x: 57, y: 19, w: 11, h: 8, element: 'water' },

      { x: 14, y: 64, w: 22, h: 5, element: 'wall' },
      { x: 36, y: 67, w: 10, h: 3, element: 'wall' },
      { x: 46, y: 64, w: 9, h: 5, element: 'wall' },
      { x: 55, y: 68, w: 12, h: 3, element: 'wall' },
      { x: 55, y: 65, w: 12, h: 3, element: 'lava' },
      { x: 67, y: 64, w: 23, h: 5, element: 'wall' },
      { x: 102, y: 64, w: 4, h: 5, element: 'wall' },
      { x: 39, y: 47, w: 4, h: 20, element: 'wood' },

      // ========= FLOOR 2 (y=116): Acid over Stone + Guard 2 =========
      { x: 48, y: 71, w: 3, h: 32, element: 'wall' },
      { x: 64, y: 71, w: 3, h: 32, element: 'wall' },
      { x: 51, y: 76, w: 12, h: 6, element: 'water' },
      { x: 52, y: 90, w: 10, h: 7, element: 'acid' },

      { x: 14, y: 116, w: 4, h: 5, element: 'wall' },
      { x: 30, y: 116, w: 18, h: 5, element: 'wall' },
      { x: 47, y: 120, w: 18, h: 3, element: 'wall' },
      { x: 64, y: 116, w: 42, h: 5, element: 'wall' },
      { x: 50, y: 110, w: 5, h: 10, element: 'boulder' },

      // ========= FLOOR 1 (y=166): Oil Canal + Sand Spikes + Boss Guard 3 Flood Valve =========
      // Oil + Spark (30..40) spilling right onto deep Water Canal (32..56, floor y=173)
      { x: 30, y: 123, w: 3, h: 31, element: 'wall' },
      { x: 41, y: 123, w: 3, h: 25, element: 'wall' },
      { x: 34, y: 125, w: 4, h: 2, element: 'lava' },
      { x: 33, y: 135, w: 8, h: 7, element: 'oil' },
      { x: 45, y: 150, w: 11, h: 3, element: 'wall' },

      // Sand chute over Spikes (56..68)
      { x: 56, y: 123, w: 3, h: 26, element: 'wall' },
      { x: 69, y: 123, w: 3, h: 26, element: 'wall' },
      { x: 59, y: 133, w: 10, h: 12, element: 'sand', density: 0.94 },

      // Pressurized Water Valve + Boss Guard 3 Hot-Drop (73..88)
      { x: 73, y: 123, w: 3, h: 28, element: 'wall' },
      { x: 89, y: 123, w: 3, h: 28, element: 'wall' },
      { x: 76, y: 136, w: 4, h: 3, element: 'wall' },
      { x: 84, y: 136, w: 5, h: 3, element: 'wall' },
      { x: 76, y: 124, w: 13, h: 12, element: 'water' },

      // Floor 1 deck: Landing (14..34) | Deep Canal (34..54) | Island | Spikes (58..70) | Island | Lava Pit (74..88) | Exit
      { x: 14, y: 166, w: 20, h: 8, element: 'wall' },
      { x: 34, y: 173, w: 20, h: 2, element: 'wall' },
      { x: 54, y: 166, w: 4, h: 8, element: 'wall' },
      { x: 70, y: 166, w: 4, h: 8, element: 'wall' },
      { x: 88, y: 166, w: 18, h: 8, element: 'wall' },

      { x: 34, y: 171, w: 18, h: 2, element: 'water' },
      { x: 52, y: 164, w: 2, h: 9, element: 'wood' },
      { x: 58, y: 170, w: 12, h: 4, element: 'spikes' },
      { x: 74, y: 169, w: 14, h: 5, element: 'lava' },
    ],
    pins: [
      // Floor 3
      { id: 'p_w3a', x1: 37, y1: 29, x2: 46, y2: 29, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 2 },
      { id: 'p_burn3', x1: 37, y1: 45, x2: 46, y2: 45, dirX: -1, dirY: 0, pullDist: 16, style: 'steel', hintOrder: 1 },
      { id: 'p_w3b', x1: 57, y1: 29, x2: 68, y2: 29, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 4 },
      { id: 'p_drop1', x1: 57, y1: 46, x2: 68, y2: 46, dirX: 1, dirY: 0, pullDist: 16, style: 'steel', hintOrder: 3 },
      { id: 'p_td1', x1: 90, y1: 65, x2: 102, y2: 65, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 12 },
      // Floor 2
      { id: 'p_w2', x1: 51, y1: 85, x2: 64, y2: 85, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 6 },
      { id: 'p_acid2', x1: 51, y1: 99, x2: 64, y2: 99, dirX: -1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 5 },
      { id: 'p_td2', x1: 18, y1: 117, x2: 30, y2: 117, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 13 },
      // Floor 1
      { id: 'p_spark', x1: 33, y1: 129, x2: 41, y2: 129, dirX: -1, dirY: 0, pullDist: 16, style: 'steel', hintOrder: 8 },
      { id: 'p_oil', x1: 33, y1: 144, x2: 41, y2: 144, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 7 },
      { id: 'p_sand', x1: 59, y1: 147, x2: 69, y2: 147, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 9 },
      { id: 'p_valve', x1: 79, y1: 137, x2: 85, y2: 137, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 11 },
      { id: 'p_drop3', x1: 76, y1: 150, x2: 89, y2: 150, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 10 },
      { id: 'p_gate', x1: 34, y1: 52, x2: 34, y2: 63, dirX: 0, dirY: 1, pullDist: 12, style: 'steel', hintOrder: 14 },
    ],
    hero: { x: 20, y: 64 },
    waypoints: [
      { x: 96, y: 64, dropToY: 116 },
      { x: 24, y: 116, dropToY: 166 },
    ],
    exit: { x: 100, y: 166 },
    enemies: [
      { id: 'royal_g1', x: 62, y: 44, kind: 'burglar' },
      { id: 'royal_g2', x: 59, y: 120, kind: 'burglar' },
      { id: 'royal_g3', x: 82, y: 148, kind: 'burglar' },
    ],
  },

  {
    id: 26,
    name: 'Apex Sovereign Escape',
    floorLabel: 'Apex Citadel • Final Boss',
    subtitle: 'All mechanics combined: decoy trap, oil canal, acid+stone, flood valve & 3 guards!',
    theme: 'citadel',
    isGrandManor: true,
    gridW: 120,
    gridH: 192,
    canDrown: true,
    hint: 'Never pull the top-left Lava trap! Floor 3: Oil FIRST -> Spark it, drop Guard 1 into Lava -> cool with Water. Floor 2: Acid dissolves Stone & Guard 2 -> neutralize with Water, drop Sand on spikes. Floor 1: Burn Wood with Lava, drop Boss Guard 3 into Lava, cool with Water, pulse & RE-INSERT the Flood Valve, then open the Trapdoors and the shield gate last!',
    parMoves: 16,
    winGoal: 'reach_exit',
    interiors: [
      { x: 14, y: 16, w: 92, h: 160 },
    ],
    rects: [
      { x: 11, y: 14, w: 3, h: 165, element: 'wall' },
      { x: 106, y: 14, w: 3, h: 165, element: 'wall' },
      { x: 11, y: 176, w: 98, h: 4, element: 'wall' },
      { x: 11, y: 14, w: 98, h: 3, element: 'wall' },

      // ========= FLOOR 3 (y=64): Decoy Lava + Oil Canal + Guard 1 Hot-Drop =========
      { x: 28, y: 17, w: 3, h: 28, element: 'wall' },
      { x: 16, y: 19, w: 11, h: 9, element: 'lava' },

      // Oil + Spark (46..54) spilling onto deep recessed Water Canal (38..55, floor y=72) right beside Wood (55..56)
      { x: 43, y: 17, w: 3, h: 24, element: 'wall' },
      { x: 54, y: 17, w: 3, h: 29, element: 'wall' },
      { x: 47, y: 19, w: 5, h: 2, element: 'lava' },
      { x: 46, y: 29, w: 8, h: 8, element: 'oil' },

      // Guard 1 Hot-Drop + Water (65..78)
      { x: 64, y: 17, w: 3, h: 30, element: 'wall' },
      { x: 78, y: 17, w: 3, h: 30, element: 'wall' },
      { x: 67, y: 19, w: 11, h: 8, element: 'water' },

      { x: 14, y: 64, w: 24, h: 8, element: 'wall' },
      { x: 38, y: 72, w: 19, h: 2, element: 'wall' },
      { x: 57, y: 64, w: 8, h: 8, element: 'wall' },
      { x: 65, y: 68, w: 12, h: 3, element: 'wall' },
      { x: 65, y: 65, w: 12, h: 3, element: 'lava' },
      { x: 77, y: 64, w: 13, h: 5, element: 'wall' },
      { x: 102, y: 64, w: 4, h: 5, element: 'wall' },

      { x: 38, y: 69, w: 17, h: 3, element: 'water' },
      { x: 55, y: 62, w: 2, h: 10, element: 'wood' },

      // ========= FLOOR 2 (y=116): Acid Stone + Guard 2 (66..82) + Sand Spikes (38..52) =========
      { x: 38, y: 71, w: 3, h: 26, element: 'wall' },
      { x: 52, y: 71, w: 3, h: 26, element: 'wall' },
      { x: 41, y: 81, w: 11, h: 12, element: 'sand', density: 0.94 },

      { x: 63, y: 71, w: 3, h: 32, element: 'wall' },
      { x: 80, y: 71, w: 3, h: 32, element: 'wall' },
      { x: 66, y: 73, w: 14, h: 10, element: 'water' },
      { x: 68, y: 90, w: 10, h: 7, element: 'acid' },

      { x: 14, y: 116, w: 4, h: 5, element: 'wall' },
      { x: 30, y: 116, w: 8, h: 5, element: 'wall' },
      { x: 37, y: 120, w: 16, h: 3, element: 'wall' },
      { x: 52, y: 116, w: 11, h: 5, element: 'wall' },
      { x: 62, y: 120, w: 19, h: 3, element: 'wall' },
      { x: 80, y: 116, w: 26, h: 5, element: 'wall' },

      { x: 38, y: 117, w: 14, h: 3, element: 'spikes' },
      { x: 66, y: 110, w: 5, h: 10, element: 'boulder' },

      // ========= FLOOR 1 (y=168): Wood+Lava (38..51) + Boss Guard 3 Flood Valve (66..83) + Exit Gate =========
      { x: 38, y: 124, w: 3, h: 28, element: 'wall' },
      { x: 51, y: 124, w: 3, h: 28, element: 'wall' },
      { x: 41, y: 129, w: 9, h: 4, element: 'water' },
      { x: 42, y: 142, w: 7, h: 4, element: 'lava' },

      { x: 66, y: 124, w: 3, h: 28, element: 'wall' },
      { x: 83, y: 124, w: 3, h: 28, element: 'wall' },
      { x: 69, y: 137, w: 4, h: 3, element: 'wall' },
      { x: 78, y: 137, w: 5, h: 3, element: 'wall' },
      { x: 69, y: 125, w: 14, h: 12, element: 'water' },

      { x: 14, y: 168, w: 25, h: 8, element: 'wall' },
      { x: 39, y: 172, w: 11, h: 4, element: 'wall' },
      { x: 50, y: 168, w: 17, h: 8, element: 'wall' },
      { x: 82, y: 168, w: 24, h: 8, element: 'wall' },

      { x: 42, y: 152, w: 5, h: 20, element: 'wood' },
      { x: 67, y: 169, w: 15, h: 7, element: 'lava' },
    ],
    pins: [
      // Floor 3
      { id: 'p_trap', x1: 14, y1: 30, x2: 28, y2: 30, dirX: -1, dirY: 0, pullDist: 15, style: 'steel' },
      { id: 'p_spark', x1: 46, y1: 23, x2: 54, y2: 23, dirX: -1, dirY: 0, pullDist: 16, style: 'steel', hintOrder: 2 },
      { id: 'p_oil', x1: 46, y1: 39, x2: 54, y2: 39, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 1 },
      { id: 'p_w3', x1: 67, y1: 29, x2: 78, y2: 29, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 4 },
      { id: 'p_drop1', x1: 67, y1: 45, x2: 78, y2: 45, dirX: 1, dirY: 0, pullDist: 16, style: 'steel', hintOrder: 3 },
      { id: 'p_td1', x1: 90, y1: 65, x2: 102, y2: 65, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 12 },
      // Floor 2
      { id: 'p_sand', x1: 41, y1: 95, x2: 52, y2: 95, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 7 },
      { id: 'p_w2', x1: 66, y1: 85, x2: 80, y2: 85, dirX: 1, dirY: 0, pullDist: 18, style: 'brass', hintOrder: 6 },
      { id: 'p_acid2', x1: 66, y1: 99, x2: 80, y2: 99, dirX: -1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 5 },
      { id: 'p_td2', x1: 18, y1: 117, x2: 30, y2: 117, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 13 },
      // Floor 1
      { id: 'p_w1', x1: 41, y1: 135, x2: 51, y2: 135, dirX: -1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 9 },
      { id: 'p_burn1', x1: 41, y1: 148, x2: 51, y2: 148, dirX: -1, dirY: 0, pullDist: 16, style: 'steel', hintOrder: 8 },
      { id: 'p_valve', x1: 72, y1: 138, x2: 79, y2: 138, dirX: 1, dirY: 0, pullDist: 16, style: 'brass', hintOrder: 11 },
      { id: 'p_drop3', x1: 69, y1: 150, x2: 83, y2: 150, dirX: 1, dirY: 0, pullDist: 18, style: 'steel', hintOrder: 10 },
      { id: 'p_gate', x1: 37, y1: 156, x2: 37, y2: 167, dirX: 0, dirY: 1, pullDist: 12, style: 'steel', hintOrder: 14 },
    ],
    hero: { x: 20, y: 64 },
    waypoints: [
      { x: 96, y: 64, dropToY: 116 },
      { x: 24, y: 116, dropToY: 168 },
    ],
    exit: { x: 99, y: 168 },
    enemies: [
      { id: 'apex_g1', x: 72, y: 43, kind: 'burglar' },
      { id: 'apex_g2', x: 75, y: 120, kind: 'burglar' },
      { id: 'apex_g3', x: 75, y: 148, kind: 'burglar' },
    ],
  },
];

export function getLevelById(id: number): LevelBlueprint {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}
