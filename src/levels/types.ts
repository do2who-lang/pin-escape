export type RoomThemeId =
  | 'cellar'
  | 'backyard'
  | 'kitchen'
  | 'parlor'
  | 'boiler'
  | 'conservatory'
  | 'attic'
  | 'rooftop'
  | 'alchemist'
  | 'citadel';

export type ElementKind =
  | 'empty'
  | 'wall'
  | 'sand'
  | 'gold'
  | 'water'
  | 'lava'
  | 'stone'
  | 'boulder'
  | 'wood'
  | 'fire'
  | 'plant'
  | 'spikes'
  | 'acid'
  | 'oil';

export interface RectDef {
  /** Grid coordinates on the level simulation grid (90 x 144 standard, up to 120 x 192) */
  x: number;
  y: number;
  w: number;
  h: number;
  element: ElementKind;
  density?: number;
}

export interface PinDef {
  id: string;
  /** Pin segment endpoints in level grid coordinates (standard 0..90 x 0..144, or larger wing grids) */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Unit pull direction (where the ring handle sits & which way it slides out) */
  dirX: number;
  dirY: number;
  /** Distance in grid cells the pin slides when pulled open */
  pullDist: number;
  style: 'brass' | 'steel';
  /** Optional hint label */
  hintOrder?: number;
}

export interface EnemyDef {
  id: string;
  x: number;
  y: number;
  kind: 'burglar' | 'imp';
  /** If resting on a pin, falls when pin clears */
  patrolMinX?: number;
  patrolMaxX?: number;
}

export interface LevelBlueprint {
  id: number;
  name: string;
  floorLabel: string;
  subtitle: string;
  theme: RoomThemeId;
  /** Optional explicit castle assignment for future campaign expansions */
  castleId?: string;
  hint: string;
  parMoves: number;
  /** Optional larger house grid dimensions (defaults to 90 x 144) */
  gridW?: number;
  gridH?: number;
  /** Optional wing badge shown on House Map */
  isGrandManor?: boolean;
  /** Outer cutaway house chamber rectangles (visual interior backing) */
  interiors: Array<{ x: number; y: number; w: number; h: number }>;
  /** Static walls & initial materials */
  rects: RectDef[];
  /** Re-insertable pins */
  pins: PinDef[];
  /** Hero spawn (feet position in grid coordinates) */
  hero: { x: number; y: number };
  /** Optional multi-story waypoints (e.g. walk to trapdoor on Floor 2, drop to Floor 1, then walk to Exit) */
  waypoints?: Array<{ x: number; y: number; dropToY?: number }>;
  /** Exit door position (bottom-center in grid coordinates) */
  exit: { x: number; y: number };
  /** Win condition: 'reach_exit' (default) or 'collect_gold' */
  winGoal: 'reach_exit' | 'collect_gold';
  /** Optional enemy/guardian */
  enemies?: EnemyDef[];
  /** Optional rising water danger threshold (cells of water touching hero head) */
  canDrown?: boolean;
}

export interface CustomAssetsConfig {
  /** Global fallback background PNG URI (file://, https://, or data:image/png;base64,...) */
  globalBackgroundUri: string | null;
  /** Per-room background PNG URI overrides keyed by level id */
  roomBackgroundUris: Record<number, string | null>;
  /** Custom hero PNG sprite (idle / default) */
  characterUri: string | null;
  /** Optional custom enemy/burglar PNG sprite */
  enemyUri: string | null;
  /** Character display scale multiplier (0.7 to 1.5) */
  characterScale: number;
  /** Background dimming overlay opacity (0 to 0.5) so puzzles stay crisp over bright PNGs */
  backgroundDim: number;
}
