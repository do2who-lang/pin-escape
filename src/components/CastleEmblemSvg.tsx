import React from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import { CastleSilhouette } from '../config/campaign';

export type CastleVisualState = 'conquered' | 'active' | 'unlocked' | 'locked';

interface CastleEmblemSvgProps {
  silhouette: CastleSilhouette;
  state: CastleVisualState;
  accent: string;
  isFinalBoss?: boolean;
  size?: number;
}

export function CastleEmblemSvg({
  silhouette,
  state,
  accent,
  isFinalBoss,
  size = 56,
}: CastleEmblemSvgProps) {
  const locked = state === 'locked';
  const conquered = state === 'conquered';
  const active = state === 'active';

  const ink = locked ? '#7c6b54' : '#3d2817';
  const stoneLight = locked ? '#d3c4a7' : isFinalBoss ? '#57424c' : '#e7dbc2';
  const stoneDark = locked ? '#bca989' : isFinalBoss ? '#372830' : '#c6b18b';
  const roofColor = locked
    ? '#9e8d73'
    : isFinalBoss
      ? '#be123c'
      : active
        ? accent
        : conquered
          ? '#2f855a'
          : '#8b452e';
  const windowGlow = locked ? '#94836a' : isFinalBoss ? '#fb7185' : '#fbbf24';
  const flagColor = conquered ? '#16a34a' : active ? '#dc2626' : '#d97706';

  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <G opacity={locked ? 0.68 : 1}>
        {/* Ground shadow */}
        <Ellipse cx="32" cy="57" rx="22" ry="4.5" fill="rgba(75, 50, 22, 0.2)" />

        {silhouette === 'outpost' && (
          <G>
            {/* Left & Right Battlements */}
            <Rect x="10" y="24" width="12" height="30" rx="1.5" fill={stoneDark} stroke={ink} strokeWidth="2" />
            <Rect x="42" y="24" width="12" height="30" rx="1.5" fill={stoneDark} stroke={ink} strokeWidth="2" />
            {/* Crenellations */}
            <Path
              d="M9 24 V19 H14 V22 H18 V19 H23 V24 Z M41 24 V19 H46 V22 H50 V19 H55 V24 Z"
              fill={stoneLight}
              stroke={ink}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Center Keep */}
            <Rect x="20" y="18" width="24" height="36" fill={stoneLight} stroke={ink} strokeWidth="2" />
            <Polygon points="18,18 32,7 46,18" fill={roofColor} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
            {/* Arched wooden gate */}
            <Path
              d="M26 54 V42 A6 6 0 0 1 38 42 V54 Z"
              fill={locked ? '#8a7a63' : '#78350f'}
              stroke={ink}
              strokeWidth="2"
            />
            <Line x1="32" y1="36" x2="32" y2="54" stroke={ink} strokeWidth="1.4" />
            {/* Arrow slits */}
            <Rect x="14.5" y="31" width="3" height="7" rx="1" fill={windowGlow} stroke={ink} strokeWidth="1.2" />
            <Rect x="46.5" y="31" width="3" height="7" rx="1" fill={windowGlow} stroke={ink} strokeWidth="1.2" />
            <Circle cx="32" cy="24" r="3" fill={windowGlow} stroke={ink} strokeWidth="1.4" />
          </G>
        )}

        {silhouette === 'bastion' && (
          <G>
            {/* Side Alchemist Turret */}
            <Rect x="10" y="28" width="11" height="26" fill={stoneDark} stroke={ink} strokeWidth="2" />
            <Polygon points="9,28 15.5,17 22,28" fill={roofColor} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
            {/* Right Tower */}
            <Rect x="44" y="26" width="10" height="28" fill={stoneDark} stroke={ink} strokeWidth="2" />
            <Path d="M43 26 V21 H47 V24 H51 V21 H55 V26 Z" fill={stoneLight} stroke={ink} strokeWidth="1.8" />
            {/* Domed Main Hall */}
            <Rect x="19" y="24" width="27" height="30" fill={stoneLight} stroke={ink} strokeWidth="2" />
            <Path d="M19 24 C19 10, 46 10, 46 24 Z" fill={roofColor} stroke={ink} strokeWidth="2" />
            {/* Glowing alembic windows */}
            <Circle cx="32.5" cy="31" r="4.5" fill={locked ? '#8f816a' : '#34d399'} stroke={ink} strokeWidth="1.6" />
            <Path d="M27 54 V43 A5.5 5.5 0 0 1 38 43 V54 Z" fill={locked ? '#8a7a63' : '#5c3419'} stroke={ink} strokeWidth="2" />
            <Rect x="13.5" y="35" width="4" height="6" rx="2" fill={locked ? '#8f816a' : '#6ee7b7'} stroke={ink} strokeWidth="1.2" />
          </G>
        )}

        {silhouette === 'clocktower' && (
          <G>
            {/* Flanking wings */}
            <Rect x="10" y="33" width="13" height="21" fill={stoneDark} stroke={ink} strokeWidth="2" />
            <Rect x="41" y="33" width="13" height="21" fill={stoneDark} stroke={ink} strokeWidth="2" />
            <Polygon points="9,33 16.5,24 24,33" fill={roofColor} stroke={ink} strokeWidth="1.8" />
            <Polygon points="40,33 47.5,24 55,33" fill={roofColor} stroke={ink} strokeWidth="1.8" />
            {/* Tall central Clocktower */}
            <Rect x="21" y="16" width="22" height="38" fill={stoneLight} stroke={ink} strokeWidth="2" />
            <Polygon points="19,16 32,4 45,16" fill={roofColor} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
            {/* Clock dial */}
            <Circle cx="32" cy="27" r="6.5" fill={locked ? '#c4b496' : '#fef3c7'} stroke={ink} strokeWidth="1.8" />
            <Line x1="32" y1="27" x2="32" y2="23" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
            <Line x1="32" y1="27" x2="35.5" y2="28.5" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
            {/* Door */}
            <Path d="M27 54 V43 A5 5 0 0 1 37 43 V54 Z" fill={locked ? '#8a7a63' : '#6b3a1f'} stroke={ink} strokeWidth="2" />
          </G>
        )}

        {silhouette === 'foundry' && (
          <G>
            {/* Twin Smokestacks */}
            <Rect x="14" y="10" width="7" height="20" fill={stoneDark} stroke={ink} strokeWidth="1.8" />
            <Rect x="43" y="10" width="7" height="20" fill={stoneDark} stroke={ink} strokeWidth="1.8" />
            <Rect x="12.5" y="9" width="10" height="3.5" fill={ink} />
            <Rect x="41.5" y="9" width="10" height="3.5" fill={ink} />
            {/* Heavy Fortress Body */}
            <Rect x="11" y="25" width="42" height="29" rx="2" fill={stoneLight} stroke={ink} strokeWidth="2" />
            {/* Iron band */}
            <Rect x="11" y="34" width="42" height="4" fill={locked ? '#8b7b65' : '#475569'} stroke={ink} strokeWidth="1.4" />
            {/* Stepped battlements */}
            <Path d="M10 25 V19 H18 V22 H26 V18 H38 V22 H46 V19 H54 V25 Z" fill={roofColor} stroke={ink} strokeWidth="1.8" />
            {/* Glowing furnace arch */}
            <Path
              d="M25 54 V44 A7 7 0 0 1 39 44 V54 Z"
              fill={locked ? '#8a7a63' : '#f97316'}
              stroke={ink}
              strokeWidth="2"
            />
            <Path d="M28.5 54 V47 A3.5 3.5 0 0 1 35.5 47 V54 Z" fill={locked ? '#a3937c' : '#fef08a'} />
          </G>
        )}

        {silhouette === 'citadel' && (
          <G>
            {/* Side spires */}
            <Rect x="10" y="24" width="10" height="30" fill={stoneDark} stroke={ink} strokeWidth="2" />
            <Polygon points="9,24 15,12 21,24" fill={roofColor} stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
            <Rect x="44" y="24" width="10" height="30" fill={stoneDark} stroke={ink} strokeWidth="2" />
            <Polygon points="43,24 49,12 55,24" fill={roofColor} stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
            {/* Grand Crown Keep */}
            <Rect x="19" y="18" width="26" height="36" fill={stoneLight} stroke={ink} strokeWidth="2" />
            <Polygon points="17,18 32,3 47,18" fill={roofColor} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
            {/* Crown spikes */}
            <Polygon points="24,18 26,12 29,18" fill="#fbbf24" stroke={ink} strokeWidth="1.2" />
            <Polygon points="35,18 38,12 40,18" fill="#fbbf24" stroke={ink} strokeWidth="1.2" />
            {/* Crimson rose window & gate */}
            <Circle cx="32" cy="28" r="4.5" fill={windowGlow} stroke={ink} strokeWidth="1.6" />
            <Path d="M25 54 V41 A7 7 0 0 1 39 41 V54 Z" fill={locked ? '#6b5e4d' : '#1e1b2e'} stroke={ink} strokeWidth="2" />
            <Line x1="29" y1="36" x2="29" y2="54" stroke={ink} strokeWidth="1.3" />
            <Line x1="35" y1="36" x2="35" y2="54" stroke={ink} strokeWidth="1.3" />
          </G>
        )}

        {/* Victory / Active Pennant Flag atop roof */}
        {!locked && (
          <G>
            <Line x1="32" y1="5" x2="32" y2="0" stroke={ink} strokeWidth="1.8" />
            <Polygon points="32,0 44,3.2 32,6.5" fill={flagColor} stroke={ink} strokeWidth="1.2" strokeLinejoin="round" />
          </G>
        )}
      </G>
    </Svg>
  );
}

/**
 * Hand-illustrated red thumbtack / push-pin matching the map reference.
 */
export function PushPinSvg({ size = 38 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 1.18} viewBox="0 0 40 48">
      <Defs>
        <SvgLinearGradient id="pinHead" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#fb7185" />
          <Stop offset="0.45" stopColor="#dc2626" />
          <Stop offset="1" stopColor="#7f1d1d" />
        </SvgLinearGradient>
      </Defs>
      {/* Ground pin shadow */}
      <Ellipse cx="21" cy="43.5" rx="8" ry="2.6" fill="rgba(55, 35, 15, 0.34)" />
      {/* Steel needle */}
      <Polygon points="18.2,28 21.8,28 20.2,43.5 19.6,43.5" fill="#94a3b8" stroke="#334155" strokeWidth="1" />
      {/* Pin collar */}
      <Ellipse cx="20" cy="25.5" rx="10.5" ry="4.5" fill="#b91c1c" stroke="#450a0a" strokeWidth="1.6" />
      {/* Stem */}
      <Rect x="15.5" y="13" width="9" height="12" rx="3" fill="url(#pinHead)" stroke="#450a0a" strokeWidth="1.6" />
      {/* Top cap */}
      <Ellipse cx="20" cy="11.5" rx="9.5" ry="5.2" fill="url(#pinHead)" stroke="#450a0a" strokeWidth="1.6" />
      {/* Gloss highlight */}
      <Ellipse cx="16.5" cy="10" rx="3.5" ry="1.6" fill="rgba(255,255,255,0.6)" />
    </Svg>
  );
}
