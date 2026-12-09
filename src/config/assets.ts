import { RoomThemeId } from '../levels/types';

/**
 * Drop-in PNG Asset Configuration
 * --------------------------------
 * To use bundled local PNG artwork, drop your PNG files into:
 *   - assets/backgrounds/   (recommended portrait 9:16, e.g. 1080x1920)
 *   - assets/characters/    (transparent PNG, facing right, centered feet at bottom)
 *
 * Then replace `null` below with `require('../../assets/backgrounds/your-file.png')`
 * or `require('../../assets/characters/hero.png')`.
 *
 * You can ALSO pick any PNG at runtime inside the app's "Customize" screen!
 */

export const BUNDLED_BACKGROUNDS: Partial<Record<RoomThemeId | 'default', number | null>> = {
  default: null, // e.g. require('../../assets/backgrounds/house-bg.png'),
  cellar: null,
  backyard: null,
  kitchen: null,
  parlor: null,
  boiler: null,
  conservatory: null,
  attic: null,
  rooftop: null,
  alchemist: null,
  citadel: null,
};

export const BUNDLED_CHARACTERS: {
  hero: number | null;
  enemy: number | null;
} = {
  hero: null,  // e.g. require('../../assets/characters/hero.png'),
  enemy: null, // e.g. require('../../assets/characters/burglar.png'),
};

export type WallStyleId = 'stone' | 'masonry' | 'wood' | 'iron' | 'ornate';
export type InteriorStyleId =
  | 'dungeon'
  | 'cozy'
  | 'kitchen'
  | 'industrial'
  | 'conservatory'
  | 'alchemist'
  | 'citadel';

export interface RoomThemePalette {
  id: RoomThemeId;
  label: string;
  skyTop: string;
  skyMid: string;
  skyBot: string;
  hillBack: string;
  hillFront: string;
  ground: string;
  dirt: string;
  wallTop: string;
  wallMid: string;
  wallBot: string;
  interiorTop: string;
  interiorBot: string;
  brickLine: string;
  accentGlow: string;
  roofTop: string;
  roofMid: string;
  roofBot: string;
  roofTrim: string;
  cutawayTop: string;
  cutawayBot: string;
  wainscotColor: string;
  wallOutline: string;
  trimColor: string;
  wallStyle: WallStyleId;
  interiorStyle: InteriorStyleId;
  isNight?: boolean;
}

export const ROOM_THEMES: Record<RoomThemeId, RoomThemePalette> = {
  cellar: {
    id: 'cellar',
    label: 'Stone Cellar',
    skyTop: '#7b84b8',
    skyMid: '#b7bce0',
    skyBot: '#e5e7f5',
    hillBack: '#8c94bf',
    hillFront: '#6f78a6',
    ground: '#5d6b80',
    dirt: '#475266',
    wallTop: '#8aa4b0',
    wallMid: '#688491',
    wallBot: '#516c78',
    interiorTop: '#f5efe4',
    interiorBot: '#ebe1d0',
    brickLine: 'rgba(54, 77, 87, 0.08)',
    accentGlow: 'rgba(251, 146, 60, 0.16)',
    roofTop: '#8e88ad',
    roofMid: '#6f698f',
    roofBot: '#554f73',
    roofTrim: '#e2d9f3',
    cutawayTop: '#f5efe4',
    cutawayBot: '#ebe1d0',
    wainscotColor: '#d9ccb8',
    wallOutline: '#364d57',
    trimColor: '#c4b5fd',
    wallStyle: 'stone',
    interiorStyle: 'dungeon',
    isNight: false,
  },
  backyard: {
    id: 'backyard',
    label: 'Sunny Courtyard',
    skyTop: '#6ec6f5',
    skyMid: '#aee1fc',
    skyBot: '#e8f7ff',
    hillBack: '#8ce0a2',
    hillFront: '#5cc77d',
    ground: '#48b86a',
    dirt: '#9c7154',
    wallTop: '#76a7b6',
    wallMid: '#588c9c',
    wallBot: '#437382',
    interiorTop: '#f7f1e3',
    interiorBot: '#efe5d0',
    brickLine: 'rgba(46, 82, 94, 0.08)',
    accentGlow: 'rgba(254, 240, 138, 0.16)',
    roofTop: '#f28b6b',
    roofMid: '#d96848',
    roofBot: '#b34b30',
    roofTrim: '#fef3c7',
    cutawayTop: '#f7f1e3',
    cutawayBot: '#efe5d0',
    wainscotColor: '#9ec4c9',
    wallOutline: '#2e525e',
    trimColor: '#fde68a',
    wallStyle: 'masonry',
    interiorStyle: 'cozy',
  },
  kitchen: {
    id: 'kitchen',
    label: 'Castle Kitchen',
    skyTop: '#f4be96',
    skyMid: '#fbe0c4',
    skyBot: '#fff6eb',
    hillBack: '#e8bc99',
    hillFront: '#d49d74',
    ground: '#b87f5a',
    dirt: '#8a593b',
    wallTop: '#d99e7e',
    wallMid: '#be7d5b',
    wallBot: '#9e6243',
    interiorTop: '#fbf5e8',
    interiorBot: '#f2e6cf',
    brickLine: 'rgba(107, 62, 40, 0.08)',
    accentGlow: 'rgba(251, 191, 36, 0.16)',
    roofTop: '#eb976a',
    roofMid: '#cc7047',
    roofBot: '#a14f2d',
    roofTrim: '#fef3c7',
    cutawayTop: '#fbf5e8',
    cutawayBot: '#f2e6cf',
    wainscotColor: '#dfbe9f',
    wallOutline: '#6b3e28',
    trimColor: '#fbbf24',
    wallStyle: 'wood',
    interiorStyle: 'kitchen',
  },
  parlor: {
    id: 'parlor',
    label: 'Grand Parlor',
    skyTop: '#76b3e6',
    skyMid: '#b4d9f5',
    skyBot: '#e8f4fc',
    hillBack: '#7fd1a3',
    hillFront: '#58b583',
    ground: '#479e70',
    dirt: '#8a6249',
    wallTop: '#7f9ec2',
    wallMid: '#5d7ea6',
    wallBot: '#466387',
    interiorTop: '#f4f2ec',
    interiorBot: '#e8e4da',
    brickLine: 'rgba(47, 69, 97, 0.08)',
    accentGlow: 'rgba(250, 204, 21, 0.16)',
    roofTop: '#7993bd',
    roofMid: '#577099',
    roofBot: '#3d5275',
    roofTrim: '#fef08a',
    cutawayTop: '#f4f2ec',
    cutawayBot: '#e8e4da',
    wainscotColor: '#b7c7d9',
    wallOutline: '#2f4561',
    trimColor: '#facc15',
    wallStyle: 'ornate',
    interiorStyle: 'cozy',
  },
  boiler: {
    id: 'boiler',
    label: 'Foundry & Boiler',
    skyTop: '#b07d79',
    skyMid: '#d9aba2',
    skyBot: '#f4dad0',
    hillBack: '#9c7270',
    hillFront: '#7d5958',
    ground: '#6e5252',
    dirt: '#4f3a3a',
    wallTop: '#9c8583',
    wallMid: '#7c6463',
    wallBot: '#604b4b',
    interiorTop: '#f2ebe4',
    interiorBot: '#e5d9ce',
    brickLine: 'rgba(66, 50, 50, 0.08)',
    accentGlow: 'rgba(249, 115, 22, 0.16)',
    roofTop: '#a87067',
    roofMid: '#85514a',
    roofBot: '#633934',
    roofTrim: '#fed7aa',
    cutawayTop: '#f2ebe4',
    cutawayBot: '#e5d9ce',
    wainscotColor: '#c9b3a9',
    wallOutline: '#423232',
    trimColor: '#fb923c',
    wallStyle: 'iron',
    interiorStyle: 'industrial',
    isNight: false,
  },
  conservatory: {
    id: 'conservatory',
    label: 'Garden Sunroom',
    skyTop: '#6cc5d6',
    skyMid: '#ade5eb',
    skyBot: '#e6faf8',
    hillBack: '#7bd9ad',
    hillFront: '#4ec28e',
    ground: '#3ca879',
    dirt: '#7f5e45',
    wallTop: '#7db8aa',
    wallMid: '#5a998b',
    wallBot: '#437a6e',
    interiorTop: '#f1f8f5',
    interiorBot: '#e1f0ea',
    brickLine: 'rgba(44, 87, 77, 0.08)',
    accentGlow: 'rgba(52, 211, 153, 0.16)',
    roofTop: '#67c4a9',
    roofMid: '#439e86',
    roofBot: '#2e7865',
    roofTrim: '#d1fae5',
    cutawayTop: '#f1f8f5',
    cutawayBot: '#e1f0ea',
    wainscotColor: '#aed6c9',
    wallOutline: '#2c574d',
    trimColor: '#6ee7b7',
    wallStyle: 'stone',
    interiorStyle: 'conservatory',
  },
  attic: {
    id: 'attic',
    label: 'High Tower',
    skyTop: '#7a86bd',
    skyMid: '#b2bae0',
    skyBot: '#e4e8f8',
    hillBack: '#8992bf',
    hillFront: '#6a72a1',
    ground: '#5c668f',
    dirt: '#444c6e',
    wallTop: '#9b8fb8',
    wallMid: '#796c99',
    wallBot: '#5c507a',
    interiorTop: '#f3eff8',
    interiorBot: '#e6dff0',
    brickLine: 'rgba(63, 53, 87, 0.08)',
    accentGlow: 'rgba(253, 224, 71, 0.16)',
    roofTop: '#8889c2',
    roofMid: '#65669e',
    roofBot: '#494a7a',
    roofTrim: '#fef08a',
    cutawayTop: '#f3eff8',
    cutawayBot: '#e6dff0',
    wainscotColor: '#c7bddb',
    wallOutline: '#3f3557',
    trimColor: '#fde047',
    wallStyle: 'wood',
    interiorStyle: 'cozy',
    isNight: false,
  },
  rooftop: {
    id: 'rooftop',
    label: 'Sunset Rooftop',
    skyTop: '#957cb8',
    skyMid: '#e39a8f',
    skyBot: '#fde0bd',
    hillBack: '#a87d95',
    hillFront: '#825c78',
    ground: '#6e4e68',
    dirt: '#52384e',
    wallTop: '#c98e82',
    wallMid: '#ab6c60',
    wallBot: '#8a5248',
    interiorTop: '#faf0e8',
    interiorBot: '#f0dfd3',
    brickLine: 'rgba(94, 52, 45, 0.08)',
    accentGlow: 'rgba(251, 191, 36, 0.18)',
    roofTop: '#ef997c',
    roofMid: '#cf6f5d',
    roofBot: '#a14d43',
    roofTrim: '#fef08a',
    cutawayTop: '#faf0e8',
    cutawayBot: '#f0dfd3',
    wainscotColor: '#deb7ab',
    wallOutline: '#5e342d',
    trimColor: '#fbbf24',
    wallStyle: 'masonry',
    interiorStyle: 'cozy',
  },
  alchemist: {
    id: 'alchemist',
    label: "Alchemist's Lab",
    skyTop: '#4e949c',
    skyMid: '#8cc7cc',
    skyBot: '#d9f0f0',
    hillBack: '#5da6a6',
    hillFront: '#3e8587',
    ground: '#347375',
    dirt: '#245254',
    wallTop: '#649ea3',
    wallMid: '#467e85',
    wallBot: '#336269',
    interiorTop: '#edf7f5',
    interiorBot: '#dceee9',
    brickLine: 'rgba(34, 68, 74, 0.08)',
    accentGlow: 'rgba(74, 222, 128, 0.16)',
    roofTop: '#5bb0b0',
    roofMid: '#3b878c',
    roofBot: '#276166',
    roofTrim: '#a7f3d0',
    cutawayTop: '#edf7f5',
    cutawayBot: '#dceee9',
    wainscotColor: '#9bc7c4',
    wallOutline: '#22444a',
    trimColor: '#4ade80',
    wallStyle: 'stone',
    interiorStyle: 'alchemist',
    isNight: false,
  },
  citadel: {
    id: 'citadel',
    label: 'Apex Citadel',
    skyTop: '#665496',
    skyMid: '#a87db0',
    skyBot: '#ebc2cf',
    hillBack: '#7b629e',
    hillFront: '#5a437d',
    ground: '#4d3a6b',
    dirt: '#36274f',
    wallTop: '#927eb0',
    wallMid: '#705c8f',
    wallBot: '#554370',
    interiorTop: '#f3eef7',
    interiorBot: '#e6dced',
    brickLine: 'rgba(57, 43, 79, 0.08)',
    accentGlow: 'rgba(250, 204, 21, 0.18)',
    roofTop: '#9c78c7',
    roofMid: '#7251a1',
    roofBot: '#51367a',
    roofTrim: '#fde047',
    cutawayTop: '#f3eef7',
    cutawayBot: '#e6dced',
    wainscotColor: '#c7b5d6',
    wallOutline: '#392b4f',
    trimColor: '#facc15',
    wallStyle: 'ornate',
    interiorStyle: 'citadel',
    isNight: false,
  },
};
