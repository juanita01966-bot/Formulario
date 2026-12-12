import React, { useMemo, useState } from 'react';
import {
  Check,
  Crown,
  Eye,
  Palette,
  Scissors,
  Shuffle,
  Sparkles,
  User,
  Wand2,
} from 'lucide-react';

export type AvatarGenderId = 'female' | 'male';

export type AvatarFaceShapeId = 'oval' | 'square' | 'round' | 'heart' | 'long';

export type AvatarSkinToneId =
  | 'porcelana'
  | 'marfil_calido'
  | 'trigueno_claro'
  | 'dorado_latino'
  | 'canela'
  | 'bronce'
  | 'moreno_oscuro'
  | 'ebano';

export type AvatarHairStyleId =
  | 'executive_side'
  | 'modern_fade'
  | 'short_wavy'
  | 'curly_volume'
  | 'medium_layered'
  | 'long_straight'
  | 'glamour_waves'
  | 'sleek_bun'
  | 'modern_bob'
  | 'high_ponytail'
  | 'buzz'
  | 'bald';

export type AvatarHairColorId =
  | 'jet_black'
  | 'dark_brown'
  | 'chocolate'
  | 'honey_brown'
  | 'golden_blonde'
  | 'ash_blonde'
  | 'auburn'
  | 'burgundy'
  | 'silver';

export type AvatarEyeShapeId = 'almond' | 'wide' | 'sharp' | 'classic';

export type AvatarEyeColorId =
  | 'dark_brown'
  | 'hazel'
  | 'emerald'
  | 'ocean_blue'
  | 'steel_gray'
  | 'amber';

export type AvatarEyebrowStyleId = 'natural' | 'defined' | 'arched' | 'thick';

export type AvatarBeardStyleId =
  | 'none'
  | 'stubble'
  | 'short_trimmed'
  | 'full_executive'
  | 'goatee'
  | 'mustache';

export type AvatarExpressionId = 'warm_smile' | 'broad_smile' | 'confident' | 'serene';

export type AvatarOutfitId = 'suit' | 'blazer' | 'shirt' | 'turtleneck' | 'casual';

export type AvatarOutfitColorId =
  | 'obsidian'
  | 'navy'
  | 'royal_burgundy'
  | 'charcoal'
  | 'ivory'
  | 'forest';

export type AvatarGlassesId =
  | 'none'
  | 'executive_black'
  | 'gold_wire'
  | 'aviator'
  | 'modern_round';

export type AvatarAccessoryId =
  | 'none'
  | 'royal_pin'
  | 'pearl_earrings'
  | 'gold_necklace'
  | 'royal_crown';

export type AvatarBackdropId =
  | 'obsidian_gold'
  | 'royal_burgundy'
  | 'sapphire_studio'
  | 'emerald_velvet'
  | 'warm_champagne'
  | 'slate_graphite'
  | 'terracotta_sunset'
  | 'midnight_plum';

export interface AvatarConfig {
  gender: AvatarGenderId;
  faceShape: AvatarFaceShapeId;
  skinTone: AvatarSkinToneId;
  hairStyle: AvatarHairStyleId;
  hairColor: AvatarHairColorId;
  eyeShape: AvatarEyeShapeId;
  eyeColor: AvatarEyeColorId;
  eyebrowStyle: AvatarEyebrowStyleId;
  beardStyle: AvatarBeardStyleId;
  expression: AvatarExpressionId;
  outfit: AvatarOutfitId;
  outfitColor: AvatarOutfitColorId;
  glasses: AvatarGlassesId;
  accessory: AvatarAccessoryId;
  backdrop: AvatarBackdropId;
}

export interface AvatarPreset {
  id: string;
  name: string;
  tagline: string;
  config: AvatarConfig;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'directora-royal',
    name: 'Directora Royal',
    tagline: 'Editorial cálido',
    config: {
      gender: 'female',
      faceShape: 'oval',
      skinTone: 'dorado_latino',
      hairStyle: 'glamour_waves',
      hairColor: 'chocolate',
      eyeShape: 'almond',
      eyeColor: 'hazel',
      eyebrowStyle: 'arched',
      beardStyle: 'none',
      expression: 'warm_smile',
      outfit: 'blazer',
      outfitColor: 'royal_burgundy',
      glasses: 'none',
      accessory: 'pearl_earrings',
      backdrop: 'warm_champagne',
    },
  },
  {
    id: 'ejecutivo-imperial',
    name: 'Ejecutivo Imperial',
    tagline: 'Porte directivo',
    config: {
      gender: 'male',
      faceShape: 'square',
      skinTone: 'trigueno_claro',
      hairStyle: 'executive_side',
      hairColor: 'jet_black',
      eyeShape: 'classic',
      eyeColor: 'dark_brown',
      eyebrowStyle: 'defined',
      beardStyle: 'short_trimmed',
      expression: 'confident',
      outfit: 'suit',
      outfitColor: 'obsidian',
      glasses: 'none',
      accessory: 'royal_pin',
      backdrop: 'obsidian_gold',
    },
  },
  {
    id: 'embajadora-glamour',
    name: 'Embajadora Glamour',
    tagline: 'Distinción alta',
    config: {
      gender: 'female',
      faceShape: 'heart',
      skinTone: 'marfil_calido',
      hairStyle: 'sleek_bun',
      hairColor: 'golden_blonde',
      eyeShape: 'wide',
      eyeColor: 'ocean_blue',
      eyebrowStyle: 'defined',
      beardStyle: 'none',
      expression: 'broad_smile',
      outfit: 'blazer',
      outfitColor: 'ivory',
      glasses: 'none',
      accessory: 'gold_necklace',
      backdrop: 'sapphire_studio',
    },
  },
  {
    id: 'lider-visionario',
    name: 'Distribuidor Visionario',
    tagline: 'Elegancia moderna',
    config: {
      gender: 'male',
      faceShape: 'long',
      skinTone: 'bronce',
      hairStyle: 'modern_fade',
      hairColor: 'jet_black',
      eyeShape: 'sharp',
      eyeColor: 'dark_brown',
      eyebrowStyle: 'thick',
      beardStyle: 'full_executive',
      expression: 'warm_smile',
      outfit: 'turtleneck',
      outfitColor: 'charcoal',
      glasses: 'gold_wire',
      accessory: 'none',
      backdrop: 'emerald_velvet',
    },
  },
  {
    id: 'estilo-editorial',
    name: 'Estilo Editorial',
    tagline: 'Creativa sofisticada',
    config: {
      gender: 'female',
      faceShape: 'oval',
      skinTone: 'canela',
      hairStyle: 'modern_bob',
      hairColor: 'auburn',
      eyeShape: 'almond',
      eyeColor: 'emerald',
      eyebrowStyle: 'natural',
      beardStyle: 'none',
      expression: 'confident',
      outfit: 'turtleneck',
      outfitColor: 'obsidian',
      glasses: 'modern_round',
      accessory: 'pearl_earrings',
      backdrop: 'terracotta_sunset',
    },
  },
  {
    id: 'mentor-clasico',
    name: 'Mentor Clásico',
    tagline: 'Presencia serena',
    config: {
      gender: 'male',
      faceShape: 'oval',
      skinTone: 'porcelana',
      hairStyle: 'short_wavy',
      hairColor: 'silver',
      eyeShape: 'classic',
      eyeColor: 'steel_gray',
      eyebrowStyle: 'natural',
      beardStyle: 'goatee',
      expression: 'serene',
      outfit: 'suit',
      outfitColor: 'navy',
      glasses: 'executive_black',
      accessory: 'royal_pin',
      backdrop: 'slate_graphite',
    },
  },
  {
    id: 'reina-royal',
    name: 'Reina Royal',
    tagline: 'Corona suprema',
    config: {
      gender: 'female',
      faceShape: 'round',
      skinTone: 'moreno_oscuro',
      hairStyle: 'curly_volume',
      hairColor: 'dark_brown',
      eyeShape: 'wide',
      eyeColor: 'amber',
      eyebrowStyle: 'arched',
      beardStyle: 'none',
      expression: 'broad_smile',
      outfit: 'blazer',
      outfitColor: 'forest',
      glasses: 'none',
      accessory: 'royal_crown',
      backdrop: 'royal_burgundy',
    },
  },
  {
    id: 'carisma-moderno',
    name: 'Carisma Moderno',
    tagline: 'Fresco y audaz',
    config: {
      gender: 'male',
      faceShape: 'square',
      skinTone: 'ebano',
      hairStyle: 'buzz',
      hairColor: 'jet_black',
      eyeShape: 'sharp',
      eyeColor: 'hazel',
      eyebrowStyle: 'defined',
      beardStyle: 'stubble',
      expression: 'broad_smile',
      outfit: 'shirt',
      outfitColor: 'navy',
      glasses: 'aviator',
      accessory: 'none',
      backdrop: 'midnight_plum',
    },
  },
];

/* ============================================================================
   Allowlist Palette & Anatomy Specifications
   ============================================================================ */

interface SkinToneSpec {
  id: AvatarSkinToneId;
  label: string;
  highlight: string;
  base: string;
  shadow: string;
  deepShadow: string;
  blush: string;
  lip: string;
  lipLight: string;
  lipDark: string;
  femaleLip: string;
  femaleLipDark: string;
}

const SKIN_TONES: SkinToneSpec[] = [
  {
    id: 'porcelana',
    label: 'Porcelana',
    highlight: '#FFF1E5',
    base: '#F6D9C2',
    shadow: '#DBA888',
    deepShadow: '#B98162',
    blush: '#E88E84',
    lip: '#CE7D76',
    lipLight: '#E8A59E',
    lipDark: '#A55A55',
    femaleLip: '#C75E68',
    femaleLipDark: '#943B46',
  },
  {
    id: 'marfil_calido',
    label: 'Marfil Cálido',
    highlight: '#FCE8D5',
    base: '#EFC9A7',
    shadow: '#CE9B72',
    deepShadow: '#A6724D',
    blush: '#DF8775',
    lip: '#C4756A',
    lipLight: '#DF9B90',
    lipDark: '#9A5248',
    femaleLip: '#BC565F',
    femaleLipDark: '#8B353E',
  },
  {
    id: 'trigueno_claro',
    label: 'Trigueño Claro',
    highlight: '#F3D4B4',
    base: '#DFB086',
    shadow: '#BA8358',
    deepShadow: '#915F3A',
    blush: '#D17A64',
    lip: '#B86C5F',
    lipLight: '#D38F82',
    lipDark: '#8D493F',
    femaleLip: '#B55058',
    femaleLipDark: '#843139',
  },
  {
    id: 'dorado_latino',
    label: 'Dorado Latino',
    highlight: '#E9C198',
    base: '#CF9768',
    shadow: '#A76E42',
    deepShadow: '#7E4D29',
    blush: '#C46C55',
    lip: '#AA6154',
    lipLight: '#C58274',
    lipDark: '#7F3F34',
    femaleLip: '#AE4752',
    femaleLipDark: '#7C2B35',
  },
  {
    id: 'canela',
    label: 'Canela',
    highlight: '#D7A77E',
    base: '#B87C50',
    shadow: '#8E5731',
    deepShadow: '#683C1E',
    blush: '#B05D49',
    lip: '#9A5448',
    lipLight: '#B67367',
    lipDark: '#71362D',
    femaleLip: '#A2424E',
    femaleLipDark: '#722631',
  },
  {
    id: 'bronce',
    label: 'Bronce',
    highlight: '#BD8963',
    base: '#975E3B',
    shadow: '#704023',
    deepShadow: '#4F2A14',
    blush: '#984C3D',
    lip: '#84463C',
    lipLight: '#A26357',
    lipDark: '#5E2C24',
    femaleLip: '#953A48',
    femaleLipDark: '#66202C',
  },
  {
    id: 'moreno_oscuro',
    label: 'Moreno Oscuro',
    highlight: '#98694B',
    base: '#74462B',
    shadow: '#532E19',
    deepShadow: '#391D0E',
    blush: '#803D34',
    lip: '#6D3933',
    lipLight: '#8B544C',
    lipDark: '#4D231E',
    femaleLip: '#883444',
    femaleLipDark: '#5A1B28',
  },
  {
    id: 'ebano',
    label: 'Ébano',
    highlight: '#79523B',
    base: '#563320',
    shadow: '#3B2012',
    deepShadow: '#261208',
    blush: '#6A332C',
    lip: '#5C2F2B',
    lipLight: '#7A4943',
    lipDark: '#3E1C19',
    femaleLip: '#7E2E3E',
    femaleLipDark: '#511723',
  },
];

interface HairColorSpec {
  id: AvatarHairColorId;
  label: string;
  base: string;
  dark: string;
  shine: string;
  brow: string;
  lightSwatch?: boolean;
}

const HAIR_COLORS: HairColorSpec[] = [
  { id: 'jet_black', label: 'Negro Azabache', base: '#1B1A20', dark: '#0B0A0F', shine: '#49475A', brow: '#18161C' },
  { id: 'dark_brown', label: 'Castaño Oscuro', base: '#332018', dark: '#1B0F0A', shine: '#654435', brow: '#2B1A13' },
  { id: 'chocolate', label: 'Chocolate', base: '#4D2D1E', dark: '#2A160D', shine: '#84553D', brow: '#3D2216' },
  { id: 'honey_brown', label: 'Castaño Miel', base: '#7B502E', dark: '#4E3019', shine: '#B78452', brow: '#5D3A1F' },
  { id: 'golden_blonde', label: 'Rubio Dorado', base: '#C79647', dark: '#8A6222', shine: '#F2D28B', brow: '#8A662E', lightSwatch: true },
  { id: 'ash_blonde', label: 'Rubio Cenizo', base: '#B5A184', dark: '#7A6A53', shine: '#E2D4BD', brow: '#786955', lightSwatch: true },
  { id: 'auburn', label: 'Cobrizo', base: '#8E3A22', dark: '#591F0F', shine: '#CC6B48', brow: '#6B2A18' },
  { id: 'burgundy', label: 'Borgoña', base: '#621D2D', dark: '#390C18', shine: '#9F4258', brow: '#4C1523' },
  { id: 'silver', label: 'Plateado', base: '#9BA3AE', dark: '#636B77', shine: '#DCE2EB', brow: '#69717D', lightSwatch: true },
];

interface EyeColorSpec {
  id: AvatarEyeColorId;
  label: string;
  outer: string;
  mid: string;
  inner: string;
}

const EYE_COLORS: EyeColorSpec[] = [
  { id: 'dark_brown', label: 'Café Oscuro', outer: '#1C0E08', mid: '#4A2816', inner: '#7B4A2A' },
  { id: 'hazel', label: 'Avellana', outer: '#2E2210', mid: '#6E5528', inner: '#B69346' },
  { id: 'emerald', label: 'Verde Esmeralda', outer: '#0F3326', mid: '#267557', inner: '#68B894' },
  { id: 'ocean_blue', label: 'Azul Profundo', outer: '#10274A', mid: '#2B62A8', inner: '#72AEED' },
  { id: 'steel_gray', label: 'Gris Acero', outer: '#222B36', mid: '#56697E', inner: '#9EB1C4' },
  { id: 'amber', label: 'Ámbar Miel', outer: '#3D2108', mid: '#9B5A18', inner: '#DF9D42' },
];

interface OutfitColorSpec {
  id: AvatarOutfitColorId;
  label: string;
  base: string;
  light: string;
  dark: string;
  accent: string;
  shirt: string;
  shirtShade: string;
  lightSwatch?: boolean;
}

const OUTFIT_COLORS: OutfitColorSpec[] = [
  {
    id: 'obsidian',
    label: 'Negro Obsidiana',
    base: '#1D1E26',
    light: '#343644',
    dark: '#0E0F14',
    accent: '#C9963A',
    shirt: '#F8F4EC',
    shirtShade: '#DFD7CA',
  },
  {
    id: 'navy',
    label: 'Azul Marino',
    base: '#192A4A',
    light: '#2C4675',
    dark: '#0D172B',
    accent: '#D4A449',
    shirt: '#F6F8FC',
    shirtShade: '#D7DFEC',
  },
  {
    id: 'royal_burgundy',
    label: 'Borgoña Real',
    base: '#681529',
    light: '#91233D',
    dark: '#3D0916',
    accent: '#E3B962',
    shirt: '#FDF6EE',
    shirtShade: '#E6D6C7',
  },
  {
    id: 'charcoal',
    label: 'Gris Carbón',
    base: '#383B45',
    light: '#545866',
    dark: '#202229',
    accent: '#B78836',
    shirt: '#F5F4F1',
    shirtShade: '#D8D6D0',
  },
  {
    id: 'ivory',
    label: 'Blanco Marfil',
    base: '#EFE6D7',
    light: '#FCF8F0',
    dark: '#CBBCA5',
    accent: '#9E6E1E',
    shirt: '#322620',
    shirtShade: '#1D1511',
    lightSwatch: true,
  },
  {
    id: 'forest',
    label: 'Verde Bosque',
    base: '#174235',
    light: '#26614F',
    dark: '#0B241C',
    accent: '#D8AE56',
    shirt: '#FAF5EC',
    shirtShade: '#E0D6C6',
  },
];

interface BackdropSpec {
  id: AvatarBackdropId;
  label: string;
  top: string;
  mid: string;
  edge: string;
  glow: string;
  rim: string;
  ring: string;
  swatch: string;
}

const BACKDROPS: BackdropSpec[] = [
  {
    id: 'obsidian_gold',
    label: 'Obsidiana Oro',
    top: '#3B2D18',
    mid: '#191412',
    edge: '#09080B',
    glow: '#F2C96B',
    rim: '#F6D788',
    ring: '#E8BD55',
    swatch: 'linear-gradient(135deg, #09080B 0%, #3B2D18 55%, #E8BD55 100%)',
  },
  {
    id: 'royal_burgundy',
    label: 'Borgoña Real',
    top: '#8A1C33',
    mid: '#4C0C1A',
    edge: '#20040B',
    glow: '#F2B488',
    rim: '#F5CCA8',
    ring: '#E8C074',
    swatch: 'linear-gradient(135deg, #25050D 0%, #8A1C33 60%, #C9465E 100%)',
  },
  {
    id: 'sapphire_studio',
    label: 'Zafiro Estudio',
    top: '#244A88',
    mid: '#10244A',
    edge: '#071126',
    glow: '#90C2FF',
    rim: '#B8D8FF',
    ring: '#DFBE72',
    swatch: 'linear-gradient(135deg, #071126 0%, #244A88 60%, #4E82CE 100%)',
  },
  {
    id: 'emerald_velvet',
    label: 'Esmeralda',
    top: '#186350',
    mid: '#0C362B',
    edge: '#051A14',
    glow: '#7CE4C6',
    rim: '#AEEFD9',
    ring: '#DFBD70',
    swatch: 'linear-gradient(135deg, #051A14 0%, #186350 60%, #339B80 100%)',
  },
  {
    id: 'warm_champagne',
    label: 'Champagne',
    top: '#F7EBD8',
    mid: '#DEC7A4',
    edge: '#B8976B',
    glow: '#FFFDF8',
    rim: '#FFF7E8',
    ring: '#C68F2D',
    swatch: 'linear-gradient(135deg, #FFFDF8 0%, #E7D2B1 55%, #B89362 100%)',
  },
  {
    id: 'slate_graphite',
    label: 'Grafito',
    top: '#525866',
    mid: '#2C3039',
    edge: '#14161C',
    glow: '#D2DAE8',
    rim: '#E2E8F2',
    ring: '#D8B772',
    swatch: 'linear-gradient(135deg, #14161C 0%, #464C59 60%, #7C8496 100%)',
  },
  {
    id: 'terracotta_sunset',
    label: 'Terracota',
    top: '#B85A3A',
    mid: '#6E2D1B',
    edge: '#33120A',
    glow: '#FAD0A2',
    rim: '#FFE0BD',
    ring: '#E8BC68',
    swatch: 'linear-gradient(135deg, #33120A 0%, #9E4328 58%, #E29268 100%)',
  },
  {
    id: 'midnight_plum',
    label: 'Ciruela Noche',
    top: '#542A66',
    mid: '#2B1338',
    edge: '#12071A',
    glow: '#D3A4F2',
    rim: '#E6C7FA',
    ring: '#E2BD72',
    swatch: 'linear-gradient(135deg, #12071A 0%, #4D2460 60%, #864CA3 100%)',
  },
];

const FACE_SHAPES: { id: AvatarFaceShapeId; label: string }[] = [
  { id: 'oval', label: 'Ovalada' },
  { id: 'square', label: 'Cuadrada' },
  { id: 'round', label: 'Redonda' },
  { id: 'heart', label: 'Corazón' },
  { id: 'long', label: 'Alargada' },
];

const HAIR_STYLES: { id: AvatarHairStyleId; label: string }[] = [
  { id: 'executive_side', label: 'Ejecutivo Lateral' },
  { id: 'modern_fade', label: 'Fade Moderno' },
  { id: 'short_wavy', label: 'Ondulado Corto' },
  { id: 'curly_volume', label: 'Rizado Volumen' },
  { id: 'medium_layered', label: 'Media Melena' },
  { id: 'long_straight', label: 'Largo Lacio' },
  { id: 'glamour_waves', label: 'Ondas Glamour' },
  { id: 'sleek_bun', label: 'Recogido Elegante' },
  { id: 'modern_bob', label: 'Bob Moderno' },
  { id: 'high_ponytail', label: 'Coleta Alta' },
  { id: 'buzz', label: 'Rapado' },
  { id: 'bald', label: 'Calvo Natural' },
];

const EYE_SHAPES: { id: AvatarEyeShapeId; label: string }[] = [
  { id: 'almond', label: 'Almendrados' },
  { id: 'wide', label: 'Expresivos' },
  { id: 'sharp', label: 'Rasgados' },
  { id: 'classic', label: 'Clásicos' },
];

const EYEBROW_STYLES: { id: AvatarEyebrowStyleId; label: string }[] = [
  { id: 'natural', label: 'Natural' },
  { id: 'defined', label: 'Definidas' },
  { id: 'arched', label: 'Arqueadas' },
  { id: 'thick', label: 'Pobladas' },
];

const BEARD_STYLES: { id: AvatarBeardStyleId; label: string }[] = [
  { id: 'none', label: 'Sin barba' },
  { id: 'stubble', label: 'Sombra 3 días' },
  { id: 'short_trimmed', label: 'Corta perfilada' },
  { id: 'full_executive', label: 'Completa ejecutiva' },
  { id: 'goatee', label: 'Candado / Perilla' },
  { id: 'mustache', label: 'Bigote clásico' },
];

const EXPRESSIONS: { id: AvatarExpressionId; label: string }[] = [
  { id: 'warm_smile', label: 'Sonrisa cálida' },
  { id: 'broad_smile', label: 'Sonrisa abierta' },
  { id: 'confident', label: 'Confianza ejecutiva' },
  { id: 'serene', label: 'Sereno elegante' },
];

const OUTFITS: { id: AvatarOutfitId; label: string }[] = [
  { id: 'suit', label: 'Traje + Corbata' },
  { id: 'blazer', label: 'Blazer de Lujo' },
  { id: 'shirt', label: 'Camisa Formal' },
  { id: 'turtleneck', label: 'Cuello Tortuga' },
  { id: 'casual', label: 'Casual Premium' },
];

const GLASSES_OPTIONS: { id: AvatarGlassesId; label: string }[] = [
  { id: 'none', label: 'Sin gafas' },
  { id: 'executive_black', label: 'Ejecutivas Negras' },
  { id: 'gold_wire', label: 'Montura Dorada' },
  { id: 'aviator', label: 'Sol / Aviador' },
  { id: 'modern_round', label: 'Redondas Modernas' },
];

const ACCESSORIES: { id: AvatarAccessoryId; label: string }[] = [
  { id: 'none', label: 'Sin accesorio' },
  { id: 'royal_pin', label: 'Pin Dorado Royal' },
  { id: 'pearl_earrings', label: 'Aretes Perla' },
  { id: 'gold_necklace', label: 'Collar Sutil' },
  { id: 'royal_crown', label: 'Corona Royal' },
];

const SKIN_MAP = new Map(SKIN_TONES.map((s) => [s.id, s]));
const HAIR_COLOR_MAP = new Map(HAIR_COLORS.map((h) => [h.id, h]));
const EYE_COLOR_MAP = new Map(EYE_COLORS.map((e) => [e.id, e]));
const OUTFIT_COLOR_MAP = new Map(OUTFIT_COLORS.map((o) => [o.id, o]));
const BACKDROP_MAP = new Map(BACKDROPS.map((b) => [b.id, b]));

/* ============================================================================
   Anatomical Face Geometry (5 Sculpted Contours × Gender Modulation)
   ============================================================================ */

interface FaceGeometry {
  path: string;
  earX: number;
  cheekX: number;
  jawY: number;
  chinY: number;
  mouthY: number;
  rimPath: string;
}

function getFaceGeometry(shape: AvatarFaceShapeId, gender: AvatarGenderId): FaceGeometry {
  const isMale = gender === 'male';
  switch (shape) {
    case 'square': {
      const w = isMale ? 46 : 43;
      const jaw = isMale ? 41 : 37;
      const chinY = isMale ? 176 : 174;
      return {
        path: `M128 65 C${128 + w} 65 ${128 + w} 98 ${128 + w - 2} 124 C${128 + jaw + 2} 145 ${128 + jaw} 157 ${128 + jaw - 8} 165 C${128 + 20} ${chinY} ${128 + 11} ${chinY} 128 ${chinY} C${128 - 11} ${chinY} ${128 - 20} ${chinY} ${128 - jaw + 8} 165 C${128 - jaw} 157 ${128 - jaw - 2} 145 ${128 - w + 2} 124 C${128 - w} 98 ${128 - w} 65 128 65 Z`,
        earX: w + 1,
        cheekX: 30,
        jawY: 158,
        chinY,
        mouthY: 152,
        rimPath: `M${128 + w - 2} 104 C${128 + w - 2} 126 ${128 + jaw} 152 ${128 + jaw - 8} 164 C${128 + 20} ${chinY - 1} 138 ${chinY - 1} 132 ${chinY - 1}`,
      };
    }
    case 'round': {
      const w = isMale ? 48 : 46;
      const chinY = 173;
      return {
        path: `M128 66 C${128 + w} 66 ${128 + w + 2} 102 ${128 + w} 128 C${128 + w - 3} 154 ${128 + 26} ${chinY} 128 ${chinY} C${128 - 26} ${chinY} ${128 - w + 3} 154 ${128 - w} 128 C${128 - w - 2} 102 ${128 - w} 66 128 66 Z`,
        earX: w + 1,
        cheekX: 32,
        jawY: 155,
        chinY,
        mouthY: 151,
        rimPath: `M${128 + w} 106 C${128 + w} 132 ${128 + w - 5} 154 ${128 + 24} ${chinY - 2}`,
      };
    }
    case 'heart': {
      const w = isMale ? 46 : 45;
      const chinY = isMale ? 176 : 175;
      return {
        path: `M128 65 C${128 + w + 1} 65 ${128 + w + 2} 96 ${128 + w - 2} 120 C${128 + 38} 142 ${128 + 24} 162 ${128 + 10} ${chinY - 2} C${128 + 4} ${chinY + 1} ${128 - 4} ${chinY + 1} ${128 - 10} ${chinY - 2} C${128 - 24} 162 ${128 - 38} 142 ${128 - w + 2} 120 C${128 - w - 2} 96 ${128 - w - 1} 65 128 65 Z`,
        earX: w,
        cheekX: 30,
        jawY: 156,
        chinY,
        mouthY: 151,
        rimPath: `M${128 + w - 2} 102 C${128 + 40} 130 ${128 + 26} 158 ${128 + 8} ${chinY - 2}`,
      };
    }
    case 'long': {
      const w = isMale ? 42 : 40;
      const chinY = isMale ? 181 : 179;
      return {
        path: `M128 63 C${128 + w} 63 ${128 + w} 96 ${128 + w - 1} 126 C${128 + w - 4} 152 ${128 + 24} ${chinY} 128 ${chinY} C${128 - 24} ${chinY} ${128 - w + 4} 152 ${128 - w + 1} 126 C${128 - w} 96 ${128 - w} 63 128 63 Z`,
        earX: w + 1,
        cheekX: 27,
        jawY: 162,
        chinY,
        mouthY: 154,
        rimPath: `M${128 + w - 1} 102 C${128 + w - 2} 132 ${128 + w - 6} 156 ${128 + 20} ${chinY - 2}`,
      };
    }
    case 'oval':
    default: {
      const w = isMale ? 45 : 43;
      const jaw = isMale ? 36 : 32;
      const chinY = isMale ? 176 : 175;
      return {
        path: `M128 65 C${128 + w} 65 ${128 + w} 97 ${128 + w - 2} 123 C${128 + jaw + 4} 147 ${128 + jaw - 6} 166 ${128 + 14} ${chinY - 1} C${128 + 6} ${chinY + 1} ${128 - 6} ${chinY + 1} ${128 - 14} ${chinY - 1} C${128 - jaw + 6} 166 ${128 - jaw - 4} 147 ${128 - w + 2} 123 C${128 - w} 97 ${128 - w} 65 128 65 Z`,
        earX: w + 1,
        cheekX: 29,
        jawY: 157,
        chinY,
        mouthY: 152,
        rimPath: `M${128 + w - 2} 102 C${128 + w - 3} 128 ${128 + jaw - 2} 156 ${128 + 14} ${chinY - 2}`,
      };
    }
  }
}

/* ============================================================================
   SVG Portrait Layer Renderers (100% Allowlisted Deterministic Geometry)
   ============================================================================ */

function encodeSvgToBase64(svg: string): string {
  if (typeof window !== 'undefined' && typeof window.btoa === 'function') {
    const bytes = new TextEncoder().encode(svg);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }
  return btoa(unescape(encodeURIComponent(svg)));
}

function renderBackHair(style: AvatarHairStyleId, hair: HairColorSpec): string {
  switch (style) {
    case 'long_straight':
      return `<path d="M74 106 C65 148 63 202 68 248 L188 248 C193 202 191 148 182 106 C176 62 156 46 128 46 C100 46 80 62 74 106 Z" fill="url(#hairDarkGrad)"/><path d="M80 112 C73 152 72 204 78 248 L178 248 C184 204 183 152 176 112 Z" fill="url(#hairGrad)" opacity="0.88"/><path d="M82 138 C79 175 80 212 84 242" stroke="${hair.shine}" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.28"/><path d="M174 138 C177 175 176 212 172 242" stroke="${hair.shine}" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.24"/>`;
    case 'glamour_waves':
      return `<path d="M73 102 C60 128 67 156 58 186 C52 208 62 232 76 248 L180 248 C194 232 204 208 198 186 C189 156 196 128 183 102 C176 60 156 45 128 45 C100 45 80 60 73 102 Z" fill="url(#hairDarkGrad)"/><path d="M79 108 C69 134 75 162 67 190 C63 208 72 230 84 246 L172 246 C184 230 193 208 189 190 C181 162 187 134 177 108 Z" fill="url(#hairGrad)" opacity="0.9"/><path d="M72 152 C66 168 74 184 68 202 C65 214 72 226 78 234" stroke="${hair.shine}" stroke-width="3.6" stroke-linecap="round" fill="none" opacity="0.34"/><path d="M184 152 C190 168 182 184 188 202 C191 214 184 226 178 234" stroke="${hair.shine}" stroke-width="3.6" stroke-linecap="round" fill="none" opacity="0.28"/>`;
    case 'medium_layered':
      return `<path d="M74 106 C64 138 66 176 78 206 C86 218 98 220 108 214 L148 214 C158 220 170 218 178 206 C190 176 192 138 182 106 C176 64 156 48 128 48 C100 48 80 64 74 106 Z" fill="url(#hairDarkGrad)"/><path d="M80 112 C72 142 75 174 86 200 L170 200 C181 174 184 142 176 112 Z" fill="url(#hairGrad)" opacity="0.9"/><path d="M78 158 C78 178 84 192 92 202" stroke="${hair.shine}" stroke-width="2.8" stroke-linecap="round" fill="none" opacity="0.3"/><path d="M178 158 C178 178 172 192 164 202" stroke="${hair.shine}" stroke-width="2.8" stroke-linecap="round" fill="none" opacity="0.26"/>`;
    case 'modern_bob':
      return `<path d="M73 106 C66 136 69 162 84 176 C94 184 106 184 114 180 L142 180 C150 184 162 184 172 176 C187 162 190 136 183 106 C177 64 156 48 128 48 C100 48 79 64 73 106 Z" fill="url(#hairDarkGrad)"/><path d="M78 112 C72 138 76 160 90 172 L166 172 C180 160 184 138 178 112 Z" fill="url(#hairGrad)"/><path d="M78 142 C78 156 86 168 98 172" stroke="${hair.shine}" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.32"/><path d="M178 142 C178 156 170 168 158 172" stroke="${hair.shine}" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.26"/>`;
    case 'sleek_bun':
      return `<ellipse cx="128" cy="46" rx="26" ry="22" fill="url(#hairDarkGrad)"/><ellipse cx="128" cy="44" rx="22" ry="18" fill="url(#hairGrad)"/><path d="M111 38 C120 30 136 30 145 38" stroke="${hair.shine}" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.55"/><path d="M106 58 Q128 65 150 58" stroke="#E4BC63" stroke-width="3.2" stroke-linecap="round" fill="none"/>`;
    case 'high_ponytail':
      return `<path d="M128 42 C158 34 188 52 195 92 C202 128 192 172 182 204 C176 184 174 152 172 124 C170 96 154 76 128 70 Z" fill="url(#hairDarkGrad)"/><path d="M132 45 C158 40 182 58 188 94 C193 124 186 160 180 188 C176 158 175 120 164 94 C156 76 144 68 130 64 Z" fill="url(#hairGrad)"/><path d="M158 56 C174 72 184 102 184 140" stroke="${hair.shine}" stroke-width="3.4" stroke-linecap="round" fill="none" opacity="0.4"/><ellipse cx="128" cy="54" rx="18" ry="12" fill="${hair.dark}"/><path d="M114 58 Q128 64 144 58" stroke="#E4BC63" stroke-width="3" stroke-linecap="round" fill="none"/>`;
    case 'curly_volume':
      return `<g fill="url(#hairDarkGrad)"><circle cx="82" cy="84" r="24"/><circle cx="174" cy="84" r="24"/><circle cx="72" cy="114" r="22"/><circle cx="184" cy="114" r="22"/><circle cx="78" cy="144" r="19"/><circle cx="178" cy="144" r="19"/><circle cx="104" cy="60" r="24"/><circle cx="152" cy="60" r="24"/><circle cx="128" cy="54" r="25"/></g><g fill="url(#hairGrad)" opacity="0.92"><circle cx="85" cy="84" r="19"/><circle cx="171" cy="84" r="19"/><circle cx="76" cy="113" r="17"/><circle cx="180" cy="113" r="17"/><circle cx="106" cy="61" r="19"/><circle cx="150" cy="61" r="19"/><circle cx="128" cy="55" r="20"/></g>`;
    case 'short_wavy':
      return `<path d="M77 104 C74 70 96 48 128 48 C160 48 182 70 179 104 C178 120 174 132 170 138 L86 138 C82 132 78 120 77 104 Z" fill="url(#hairDarkGrad)"/>`;
    default:
      return '';
  }
}

function renderNeckAndShoulders(
  gender: AvatarGenderId,
  skin: SkinToneSpec,
  geom: FaceGeometry
): string {
  const isMale = gender === 'male';
  const neckW = isMale ? 20 : 15;
  const neckTop = 160;
  const shoulderY = isMale ? 196 : 198;

  const collarbone = isMale
    ? `<path d="M104 196 Q116 202 126 200" stroke="${skin.shadow}" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.38"/><path d="M152 196 Q140 202 130 200" stroke="${skin.shadow}" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.38"/>`
    : `<path d="M102 198 Q116 204 126 201" stroke="${skin.highlight}" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.5"/><path d="M154 198 Q140 204 130 201" stroke="${skin.highlight}" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.5"/><path d="M104 200 Q116 206 126 203" stroke="${skin.shadow}" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.36"/><path d="M152 200 Q140 206 130 203" stroke="${skin.shadow}" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.36"/>`;

  return `<path d="M${128 - neckW} ${neckTop} L${128 + neckW} ${neckTop} L${128 + neckW + 4} ${shoulderY} C${128 + neckW + 18} 204 ${128 + 38} 214 166 226 L90 226 C${128 - 38} 214 ${128 - neckW - 18} 204 ${128 - neckW - 4} ${shoulderY} Z" fill="url(#neckGrad)"/><path d="M${128 - neckW + 1} ${geom.chinY - 8} Q128 ${geom.chinY + 14} ${128 + neckW - 1} ${geom.chinY - 8} L${128 + neckW} ${geom.chinY + 8} Q128 ${geom.chinY + 22} ${128 - neckW} ${geom.chinY + 8} Z" fill="${skin.deepShadow}" opacity="0.44"/>${collarbone}`;
}

function renderOutfit(
  outfit: AvatarOutfitId,
  color: OutfitColorSpec,
  gender: AvatarGenderId
): string {
  const isMale = gender === 'male';
  const sx = isMale ? 34 : 42;
  const ex = 256 - sx;
  const shoulderCurve = `M${sx} 258 C${sx + 4} 212 ${sx + 34} 194 98 190 L158 190 C${ex - 34} 194 ${ex - 4} 212 ${ex} 258 Z`;

  switch (outfit) {
    case 'suit':
      return `<path d="${shoulderCurve}" fill="url(#outfitGrad)"/><path d="M104 190 L128 242 L152 190 Z" fill="${color.shirt}"/><path d="M106 190 L118 206 L128 202 L138 206 L150 190 Z" fill="${color.shirtShade}" opacity="0.65"/><path d="M123 200 L133 200 L136 244 L128 256 L120 244 Z" fill="${color.accent}"/><path d="M122 198 L134 198 L131 207 L125 207 Z" fill="${color.accent}" stroke="${color.dark}" stroke-width="0.6" opacity="0.95"/><path d="M103 190 L86 218 L104 224 L98 232 L123 256 L128 244 Z" fill="url(#outfitLightGrad)" stroke="${color.dark}" stroke-width="1" stroke-linejoin="round"/><path d="M153 190 L170 218 L152 224 L158 232 L133 256 L128 244 Z" fill="url(#outfitLightGrad)" stroke="${color.dark}" stroke-width="1" stroke-linejoin="round"/><path d="M161 232 L177 228 L175 235 L162 237 Z" fill="${color.shirt}" opacity="0.92"/><path d="M${sx + 16} 218 C${sx + 28} 206 ${sx + 44} 198 96 194" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.14"/>`;
    case 'blazer': {
      const innerPath = isMale
        ? `<path d="M104 190 C110 206 118 224 128 236 C138 224 146 206 152 190 Z" fill="${color.shirt}"/><path d="M108 192 C116 204 140 204 148 192" stroke="${color.shirtShade}" stroke-width="2" fill="none"/>`
        : `<path d="M106 198 C116 214 140 214 150 198 L142 250 L114 250 Z" fill="${color.shirt}"/><path d="M107 204 C118 216 138 216 149 204" stroke="${color.shirtShade}" stroke-width="1.6" fill="none"/>`;
      return `<path d="${shoulderCurve}" fill="url(#outfitGrad)"/>${innerPath}<path d="M102 190 L86 220 L103 226 L120 258 L128 246 L108 196 Z" fill="url(#outfitLightGrad)" stroke="${color.dark}" stroke-width="0.9" stroke-linejoin="round"/><path d="M154 190 L170 220 L153 226 L136 258 L128 246 L148 196 Z" fill="url(#outfitLightGrad)" stroke="${color.dark}" stroke-width="0.9" stroke-linejoin="round"/><path d="M${sx + 16} 218 C${sx + 28} 206 ${sx + 44} 198 96 194" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.15"/>`;
    }
    case 'shirt':
      return `<path d="${shoulderCurve}" fill="url(#outfitGrad)"/><path d="M106 189 L128 214 L150 189" fill="none" stroke="${color.dark}" stroke-width="1.4" opacity="0.45"/><path d="M104 189 L94 206 L124 214 L112 194 Z" fill="url(#outfitLightGrad)" stroke="${color.dark}" stroke-width="0.8"/><path d="M152 189 L162 206 L132 214 L144 194 Z" fill="url(#outfitLightGrad)" stroke="${color.dark}" stroke-width="0.8"/><line x1="128" y1="214" x2="128" y2="256" stroke="${color.dark}" stroke-width="1.4" opacity="0.38"/><circle cx="128" cy="224" r="2.2" fill="${color.shirt}" stroke="${color.dark}" stroke-width="0.6"/><circle cx="128" cy="240" r="2.2" fill="${color.shirt}" stroke="${color.dark}" stroke-width="0.6"/>`;
    case 'turtleneck':
      return `<path d="${shoulderCurve}" fill="url(#outfitGrad)"/><path d="M106 180 C108 175 148 175 150 180 L153 200 C140 206 116 206 103 200 Z" fill="url(#outfitLightGrad)" stroke="${color.dark}" stroke-width="0.9"/><path d="M107 187 Q128 192 149 187" stroke="${color.dark}" stroke-width="1.3" fill="none" opacity="0.35"/><path d="M105 194 Q128 199 151 194" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity="0.15"/><path d="M${sx + 20} 222 C${sx + 38} 206 94 202 104 200" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" fill="none" opacity="0.13"/>`;
    case 'casual':
    default:
      return `<path d="${shoulderCurve}" fill="url(#outfitGrad)"/><path d="M102 190 C110 212 146 212 154 190" fill="none" stroke="${color.light}" stroke-width="5.5" stroke-linecap="round"/><path d="M104 191 C112 209 144 209 152 191" fill="none" stroke="${color.dark}" stroke-width="1.4" opacity="0.45"/><path d="M${sx + 18} 224 C${sx + 34} 208 86 198 100 195" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.14"/>`;
  }
}

function renderEars(
  geom: FaceGeometry,
  skin: SkinToneSpec,
  accessory: AvatarAccessoryId
): string {
  const lx = 128 - geom.earX;
  const rx = 128 + geom.earX;
  const earring =
    accessory === 'pearl_earrings'
      ? `<circle cx="${lx - 1}" cy="136.5" r="2.2" fill="#E8C068"/><circle cx="${lx - 1}" cy="141.5" r="4.2" fill="url(#pearlGrad)" stroke="#C6A97B" stroke-width="0.6"/><circle cx="${lx - 2.3}" cy="140" r="1.2" fill="#FFFFFF" opacity="0.9"/><circle cx="${rx + 1}" cy="136.5" r="2.2" fill="#E8C068"/><circle cx="${rx + 1}" cy="141.5" r="4.2" fill="url(#pearlGrad)" stroke="#C6A97B" stroke-width="0.6"/><circle cx="${rx - 0.3}" cy="140" r="1.2" fill="#FFFFFF" opacity="0.9"/>`
      : '';

  return `<ellipse cx="${lx}" cy="125" rx="7.5" ry="12.5" fill="${skin.base}" stroke="${skin.shadow}" stroke-width="0.8"/><path d="M${lx - 2} 118 C${lx - 5} 123 ${lx - 4} 130 ${lx} 133" stroke="${skin.shadow}" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.65"/><ellipse cx="${rx}" cy="125" rx="7.5" ry="12.5" fill="${skin.shadow}" stroke="${skin.deepShadow}" stroke-width="0.7" opacity="0.92"/><ellipse cx="${rx - 0.8}" cy="125" rx="6.2" ry="11" fill="${skin.base}" opacity="0.78"/><path d="M${rx + 2} 118 C${rx + 5} 123 ${rx + 4} 130 ${rx} 133" stroke="${skin.deepShadow}" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.58"/>${earring}`;
}

function renderBeardInsideFace(
  beard: AvatarBeardStyleId,
  hair: HairColorSpec,
  geom: FaceGeometry
): string {
  if (beard === 'none' || beard === 'mustache') return '';

  if (beard === 'stubble') {
    return `<path d="M80 130 C88 144 102 148 112 146 C118 142 122 142 128 142 C134 142 138 142 144 146 C154 148 168 144 176 130 L180 185 L76 185 Z" fill="${hair.dark}" opacity="0.22"/><path d="M113 145 Q128 140 143 145 Q138 149 128 148 Q118 149 113 145 Z" fill="${hair.dark}" opacity="0.24"/>`;
  }

  if (beard === 'short_trimmed') {
    return `<path d="M81 128 C86 144 98 151 112 152 C117 159 122 162 128 162 C134 162 139 159 144 152 C158 151 170 144 175 128 L180 185 L76 185 Z" fill="url(#hairGrad)" opacity="0.88"/><path d="M88 146 C100 164 114 172 128 172 C142 172 156 164 168 146" stroke="${hair.shine}" stroke-width="2.2" fill="none" opacity="0.22"/>`;
  }

  if (beard === 'full_executive') {
    return `<path d="M80 124 C86 142 98 149 112 150 C118 158 122 160 128 160 C134 160 138 158 144 150 C158 149 170 142 176 124 L182 186 L74 186 Z" fill="url(#hairGrad)"/>`;
  }

  if (beard === 'goatee') {
    return `<path d="M113 152 C113 166 119 ${geom.chinY} 128 ${geom.chinY} C137 ${geom.chinY} 143 166 143 152 C139 159 134 162 128 162 C122 162 117 159 113 152 Z" fill="url(#hairGrad)" opacity="0.92"/>`;
  }

  return '';
}

function renderBeardOuter(
  beard: AvatarBeardStyleId,
  hair: HairColorSpec,
  geom: FaceGeometry
): string {
  if (beard === 'full_executive') {
    const cy = geom.chinY;
    return `<path d="M86 138 C86 164 102 ${cy + 10} 128 ${cy + 10} C154 ${cy + 10} 170 164 170 138 C164 152 154 157 143 156 C138 162 134 164 128 164 C122 164 118 162 113 156 C102 157 92 152 86 138 Z" fill="url(#hairGrad)"/><path d="M98 164 C110 ${cy + 5} 146 ${cy + 5} 158 164" stroke="${hair.shine}" stroke-width="2.4" stroke-linecap="round" fill="none" opacity="0.26"/><path d="M111 174 Q128 ${cy + 8} 145 174" stroke="${hair.dark}" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.35"/>`;
  }
  return '';
}

function renderMustache(
  beard: AvatarBeardStyleId,
  hair: HairColorSpec,
  mouthY: number
): string {
  const y = mouthY - 4;
  if (beard === 'mustache') {
    return `<path d="M128 ${y - 2} C121 ${y - 4} 112 ${y - 1} 107 ${y + 5} C113 ${y + 5} 121 ${y + 3} 128 ${y + 1} C135 ${y + 3} 143 ${y + 5} 149 ${y + 5} C144 ${y - 1} 135 ${y - 4} 128 ${y - 2} Z" fill="url(#hairGrad)"/><path d="M113 ${y + 1} Q120 ${y - 1} 126 ${y}" stroke="${hair.shine}" stroke-width="1.3" stroke-linecap="round" fill="none" opacity="0.35"/>`;
  }
  if (beard === 'short_trimmed' || beard === 'full_executive' || beard === 'goatee') {
    return `<path d="M128 ${y - 2} C121 ${y - 4} 113 ${y - 1} 110 ${y + 4} C115 ${y + 4} 122 ${y + 2} 128 ${y + 1} C134 ${y + 2} 141 ${y + 4} 146 ${y + 4} C143 ${y - 1} 135 ${y - 4} 128 ${y - 2} Z" fill="url(#hairGrad)"/><path d="M124 ${mouthY + 6} Q128 ${mouthY + 10} 132 ${mouthY + 6} Q128 ${mouthY + 7} 124 ${mouthY + 6} Z" fill="${hair.dark}" opacity="0.72"/>`;
  }
  return '';
}

function renderNose(skin: SkinToneSpec, gender: AvatarGenderId): string {
  const w = gender === 'male' ? 8.5 : 7;
  return `<path d="M128.5 114 C130 123 131.5 130 133 135 C131 138 128 139 125 138" fill="none" stroke="${skin.shadow}" stroke-width="2" stroke-linecap="round" opacity="0.52"/><path d="M127 115 C126.5 124 126.5 130 127.5 134" stroke="${skin.highlight}" stroke-width="2.4" stroke-linecap="round" fill="none" opacity="0.65"/><ellipse cx="128" cy="135.5" rx="3.4" ry="2.2" fill="${skin.highlight}" opacity="0.48"/><path d="M${128 - w} 135.5 C${128 - w + 1} 138.5 123 139.5 126 139.2 Q128 140.4 130 139.2 C133 139.5 ${128 + w - 1} 138.5 ${128 + w} 135.5" fill="none" stroke="${skin.deepShadow}" stroke-width="1.35" stroke-linecap="round" opacity="0.55"/><path d="M122.5 138.2 Q128 142 133.5 138.2" fill="${skin.shadow}" opacity="0.34"/><path d="M126.5 142.5 Q128 144.2 129.5 142.5" stroke="${skin.shadow}" stroke-width="1.1" stroke-linecap="round" fill="none" opacity="0.35"/>`;
}

function renderExpression(
  expression: AvatarExpressionId,
  skin: SkinToneSpec,
  gender: AvatarGenderId,
  mouthY: number
): string {
  const isFemale = gender === 'female';
  const lipMain = isFemale ? skin.femaleLip : skin.lip;
  const lipUpper = isFemale ? skin.femaleLipDark : skin.lipDark;
  const lipSheen = isFemale ? '#F7C2C6' : skin.lipLight;
  const y = mouthY;

  switch (expression) {
    case 'broad_smile':
      return `<path d="M111 ${y - 2} C117 ${y - 5} 123 ${y - 5} 128 ${y - 3.5} C133 ${y - 5} 139 ${y - 5} 145 ${y - 2} C139 ${y + 9} 117 ${y + 9} 111 ${y - 2} Z" fill="#5D2422"/><path d="M114 ${y - 1.5} Q128 ${y + 1.5} 142 ${y - 1.5} Q140 ${y + 4} 128 ${y + 4.5} Q116 ${y + 4} 114 ${y - 1.5} Z" fill="#FBF7F2"/><path d="M111 ${y - 2} C117 ${y - 6} 124 ${y - 6} 128 ${y - 4.2} C132 ${y - 6} 139 ${y - 6} 145 ${y - 2} C139 ${y - 0.5} 117 ${y - 0.5} 111 ${y - 2} Z" fill="${lipUpper}"/><path d="M113 ${y + 2} C119 ${y + 11} 137 ${y + 11} 143 ${y + 2} C137 ${y + 6.5} 119 ${y + 6.5} 113 ${y + 2} Z" fill="${lipMain}"/><ellipse cx="128" cy="${y + 7.2}" rx="5.5" ry="1.3" fill="${lipSheen}" opacity="0.58"/><path d="M107 ${y - 3} Q109 ${y + 1} 108 ${y + 4}" stroke="${skin.shadow}" stroke-width="1.1" stroke-linecap="round" fill="none" opacity="0.4"/><path d="M149 ${y - 3} Q147 ${y + 1} 148 ${y + 4}" stroke="${skin.shadow}" stroke-width="1.1" stroke-linecap="round" fill="none" opacity="0.4"/>`;
    case 'confident':
      return `<path d="M114 ${y + 1} C120 ${y - 2.5} 124 ${y - 3} 128 ${y - 1.8} C132 ${y - 3.2} 138 ${y - 3} 144 ${y - 3} C138 ${y + 0.8} 120 ${y + 2.5} 114 ${y + 1} Z" fill="${lipUpper}"/><path d="M115 ${y + 1.5} C122 ${y + 7.5} 136 ${y + 6.2} 143 ${y - 2.2} C136 ${y + 2.2} 122 ${y + 3.2} 115 ${y + 1.5} Z" fill="${lipMain}"/><path d="M113.5 ${y + 1.2} Q128 ${y + 3.5} 144.5 ${y - 3.2}" stroke="${skin.deepShadow}" stroke-width="1.25" stroke-linecap="round" fill="none" opacity="0.72"/><ellipse cx="128" cy="${y + 4.4}" rx="4.5" ry="1.1" fill="${lipSheen}" opacity="0.52"/><path d="M123 ${y + 10} Q128 ${y + 11.5} 133 ${y + 10}" stroke="${skin.shadow}" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.42"/>`;
    case 'serene':
      return `<path d="M114 ${y} C120 ${y - 3.2} 124 ${y - 3.8} 128 ${y - 2.2} C132 ${y - 3.8} 136 ${y - 3.2} 142 ${y} C136 ${y + 1.2} 120 ${y + 1.2} 114 ${y} Z" fill="${lipUpper}"/><path d="M115 ${y + 0.5} C121 ${y + 6.5} 135 ${y + 6.5} 141 ${y + 0.5} C135 ${y + 1.8} 121 ${y + 1.8} 115 ${y + 0.5} Z" fill="${lipMain}"/><path d="M114 ${y + 0.3} Q128 ${y + 2.2} 142 ${y + 0.3}" stroke="${skin.deepShadow}" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.72"/><ellipse cx="128" cy="${y + 3.8}" rx="4.5" ry="1.15" fill="${lipSheen}" opacity="0.55"/><path d="M123 ${y + 9.5} Q128 ${y + 11} 133 ${y + 9.5}" stroke="${skin.shadow}" stroke-width="1.15" stroke-linecap="round" fill="none" opacity="0.4"/>`;
    case 'warm_smile':
    default:
      return `<path d="M112 ${y - 1} C118 ${y - 4.8} 124 ${y - 5} 128 ${y - 3.2} C132 ${y - 5} 138 ${y - 4.8} 144 ${y - 1} C138 ${y + 2.2} 118 ${y + 2.2} 112 ${y - 1} Z" fill="${lipUpper}"/><path d="M115 ${y + 0.2} Q128 ${y + 3.2} 141 ${y + 0.2} Q136 ${y + 3.8} 128 ${y + 3.8} Q120 ${y + 3.8} 115 ${y + 0.2} Z" fill="#FAF5EE" opacity="0.88"/><path d="M113 ${y + 0.5} C120 ${y + 8.5} 136 ${y + 8.5} 143 ${y + 0.5} C136 ${y + 4.4} 120 ${y + 4.4} 113 ${y + 0.5} Z" fill="${lipMain}"/><path d="M112 ${y - 0.8} Q128 ${y + 3.8} 144 ${y - 0.8}" stroke="${skin.deepShadow}" stroke-width="1.15" stroke-linecap="round" fill="none" opacity="0.65"/><ellipse cx="128" cy="${y + 5.6}" rx="5" ry="1.2" fill="${lipSheen}" opacity="0.58"/><path d="M123 ${y + 11} Q128 ${y + 12.6} 133 ${y + 11}" stroke="${skin.shadow}" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.42"/>`;
  }
}

interface EyeMetrics {
  eyeH: number;
  eyeW: number;
  tilt: number;
  irisR: number;
}

function getEyeMetrics(eyeShape: AvatarEyeShapeId): EyeMetrics {
  switch (eyeShape) {
    case 'almond':
      return { eyeH: 5.0, eyeW: 11.2, tilt: 1.4, irisR: 5.1 };
    case 'wide':
      return { eyeH: 6.6, eyeW: 10.8, tilt: 0.4, irisR: 5.7 };
    case 'sharp':
      return { eyeH: 4.2, eyeW: 11.5, tilt: 2.1, irisR: 4.8 };
    case 'classic':
    default:
      return { eyeH: 5.4, eyeW: 10.6, tilt: 0.6, irisR: 5.2 };
  }
}

function getEyeScleraPath(cx: number, side: -1 | 1, m: EyeMetrics): string {
  const cy = 117.5;
  const outerX = cx + side * m.eyeW;
  const innerX = cx - side * (m.eyeW - 0.8);
  const outerY = cy - m.tilt;
  const innerY = cy + 0.8;
  const topY = cy - m.eyeH;
  const botY = cy + m.eyeH * 0.82;
  return `M${innerX} ${innerY} C${cx - side * 4} ${topY - 0.6} ${cx + side * 4.5} ${topY - 0.6} ${outerX} ${outerY} C${cx + side * 4.5} ${botY + 0.6} ${cx - side * 4} ${botY + 0.6} ${innerX} ${innerY} Z`;
}

function renderEyesAndBrows(
  eyeShape: AvatarEyeShapeId,
  eyebrowStyle: AvatarEyebrowStyleId,
  gender: AvatarGenderId,
  skin: SkinToneSpec,
  hair: HairColorSpec
): string {
  const isFemale = gender === 'female';
  const lx = 105.5;
  const rx = 150.5;
  const cy = 117.5;
  const m = getEyeMetrics(eyeShape);
  const { eyeH, eyeW, tilt, irisR } = m;

  const buildOneEye = (cx: number, side: -1 | 1, clipId: string) => {
    const outerX = cx + side * eyeW;
    const innerX = cx - side * (eyeW - 0.8);
    const outerY = cy - tilt;
    const innerY = cy + 0.8;
    const topY = cy - eyeH;
    const botY = cy + eyeH * 0.82;

    const scleraPath = getEyeScleraPath(cx, side, m);
    const creasePath = `M${innerX + side * 1.2} ${topY - 1.5} C${cx - side * 3} ${topY - 4.2} ${cx + side * 4} ${topY - 4.2} ${outerX - side * 0.5} ${outerY - 2.6}`;
    const upperLashPath = `M${innerX} ${innerY - 0.2} C${cx - side * 4} ${topY - 1.1} ${cx + side * 4.8} ${topY - 1.2} ${outerX + side * (isFemale ? 2.2 : 0.6)} ${outerY - (isFemale ? 1.2 : 0.2)}`;
    const lashFlick = isFemale
      ? `<path d="M${outerX - side * 1} ${outerY - 0.4} Q${outerX + side * 3.4} ${outerY - 1.8} ${outerX + side * 4} ${outerY - 3.2}" stroke="#161112" stroke-width="1.65" stroke-linecap="round" fill="none"/><path d="M${outerX - side * 2.5} ${outerY - 1.4} Q${outerX + side * 1.6} ${outerY - 3.4} ${outerX + side * 2.6} ${outerY - 4.4}" stroke="#161112" stroke-width="1.15" stroke-linecap="round" fill="none" opacity="0.8"/>`
      : '';

    return `<path d="${creasePath}" stroke="${skin.deepShadow}" stroke-width="1.25" stroke-linecap="round" fill="none" opacity="0.46"/><path d="M${innerX} ${botY + 2.2} Q${cx} ${botY + 3.8} ${outerX} ${outerY + 3.2}" stroke="${skin.shadow}" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.28"/><path d="${scleraPath}" fill="url(#scleraGrad)"/><g clip-path="url(#${clipId})"><circle cx="${cx}" cy="${cy - 0.2}" r="${irisR}" fill="url(#irisGrad)"/><circle cx="${cx}" cy="${cy - 0.2}" r="${irisR}" fill="none" stroke="#110E0E" stroke-width="0.9" opacity="0.55"/><circle cx="${cx}" cy="${cy - 0.2}" r="${irisR * 0.48}" fill="#0D0A0C"/><ellipse cx="${cx}" cy="${topY + 1.1}" rx="${eyeW}" ry="2.2" fill="#1C1414" opacity="0.22"/><circle cx="${cx - 1.8}" cy="${cy - 1.9}" r="1.65" fill="#FFFFFF" opacity="0.96"/><circle cx="${cx + 1.9}" cy="${cy + 1.5}" r="0.72" fill="#FFFFFF" opacity="0.72"/></g><path d="${upperLashPath}" stroke="#191314" stroke-width="${isFemale ? 2.3 : 1.9}" stroke-linecap="round" fill="none"/>${lashFlick}<path d="M${innerX + side * 1.5} ${botY - 0.2} Q${cx} ${botY + 1} ${outerX - side * 1} ${outerY + 1}" stroke="${skin.deepShadow}" stroke-width="0.9" stroke-linecap="round" fill="none" opacity="0.48"/>`;
  };

  // Sculpted anatomical eyebrows
  const browColor = hair.brow;
  const thickMul =
    eyebrowStyle === 'thick'
      ? isFemale
        ? 1.15
        : 1.38
      : eyebrowStyle === 'defined'
        ? isFemale
          ? 0.92
          : 1.05
        : eyebrowStyle === 'arched'
          ? isFemale
            ? 0.85
            : 0.98
          : isFemale
            ? 0.95
            : 1.12;
  const archLift = eyebrowStyle === 'arched' ? 3.8 : eyebrowStyle === 'defined' ? 2.4 : 1.5;

  const buildOneBrow = (side: -1 | 1) => {
    const innerX = 128 + side * 11;
    const peakX = 128 + side * 27;
    const tailX = 128 + side * 36.5;
    const baseY = 104.5;
    const h = 3.2 * thickMul;
    return `<path d="M${innerX} ${baseY + 0.5} C${128 + side * 18} ${baseY - archLift - h * 0.6} ${peakX} ${baseY - archLift - h * 0.55} ${tailX} ${baseY - archLift * 0.2 + 2.2} C${peakX - side * 1} ${baseY - archLift + h * 0.55} ${128 + side * 18} ${baseY - archLift * 0.4 + h * 0.72} ${innerX} ${baseY + h * 0.92} Z" fill="${browColor}" opacity="0.92"/>`;
  };

  return `${buildOneEye(lx, -1, 'eyeLClip')}${buildOneEye(rx, 1, 'eyeRClip')}${buildOneBrow(-1)}${buildOneBrow(1)}`;
}

function renderFrontHair(style: AvatarHairStyleId, hair: HairColorSpec): string {
  switch (style) {
    case 'bald':
      return `<ellipse cx="114" cy="80" rx="18" ry="8" transform="rotate(-14 114 80)" fill="#FFFFFF" opacity="0.22"/>`;
    case 'buzz':
      return `<path d="M84 106 C84 74 101 60 128 60 C155 60 172 74 172 106 C168 91 158 83 145 81 C134 79 122 79 111 81 C98 83 88 91 84 106 Z" fill="url(#hairGrad)" opacity="0.72"/><path d="M85 104 C90 88 104 82 128 82 C152 82 166 88 171 104" stroke="${hair.dark}" stroke-width="1.6" fill="none" opacity="0.22"/><ellipse cx="114" cy="73" rx="16" ry="5" transform="rotate(-10 114 73)" fill="${hair.shine}" opacity="0.24"/>`;
    case 'executive_side':
      return `<path d="M82 110 C82 88 94 78 128 79 C158 79 172 88 174 110 C168 96 154 87 128 86 C104 86 90 95 82 110 Z" fill="#000000" opacity="0.14"/><path d="M81 112 C78 76 96 52 132 50 C164 48 182 70 176 112 C173 95 166 84 152 80 C134 74 112 75 96 86 C88 92 84 101 81 112 Z" fill="url(#hairGrad)"/><path d="M92 66 C112 54 144 52 168 68 C156 64 134 62 114 68 C102 72 94 78 88 86 Z" fill="${hair.shine}" opacity="0.28"/><path d="M98 67 C118 57 146 57 166 71" stroke="${hair.shine}" stroke-width="3.2" stroke-linecap="round" fill="none" opacity="0.45"/><path d="M96 76 C94 82 91 90 86 96" stroke="${hair.dark}" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.4"/>`;
    case 'modern_fade':
      return `<path d="M83 108 C83 90 87 79 94 74 C100 54 118 46 140 48 C162 50 175 64 174 86 C174 96 173 102 172 108 C170 94 166 84 156 80 C140 74 116 74 100 82 C90 87 86 96 83 108 Z" fill="url(#hairGrad)"/><path d="M83 108 C83 96 86 88 92 84 L92 100 C88 102 85 105 83 108 Z" fill="${hair.dark}" opacity="0.45"/><path d="M173 108 C173 96 170 88 164 84 L164 100 C168 102 171 105 173 108 Z" fill="${hair.dark}" opacity="0.45"/><path d="M102 64 C118 52 144 52 162 64" stroke="${hair.shine}" stroke-width="3.6" stroke-linecap="round" fill="none" opacity="0.46"/><path d="M108 72 C124 64 144 64 158 72" stroke="${hair.shine}" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.32"/>`;
    case 'short_wavy':
      return `<path d="M78 114 C75 74 96 49 128 49 C160 49 181 74 178 114 C172 95 162 84 148 82 C136 80 124 85 112 87 C98 89 86 98 78 114 Z" fill="url(#hairGrad)"/><path d="M90 76 C106 60 132 56 156 68" stroke="${hair.shine}" stroke-width="3.6" stroke-linecap="round" fill="none" opacity="0.45"/><path d="M92 86 C108 74 126 76 144 74 C156 73 166 78 172 88" stroke="${hair.dark}" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.34"/>`;
    case 'curly_volume':
      return `<g fill="url(#hairGrad)"><circle cx="94" cy="74" r="14"/><circle cx="112" cy="66" r="15"/><circle cx="132" cy="64" r="15"/><circle cx="150" cy="68" r="14"/><circle cx="164" cy="78" r="13"/><circle cx="84" cy="92" r="11"/><circle cx="172" cy="92" r="11"/></g><path d="M98 66 Q112 56 126 62 M132 58 Q146 56 158 66" stroke="${hair.shine}" stroke-width="2.6" stroke-linecap="round" fill="none" opacity="0.45"/>`;
    case 'medium_layered':
      return `<path d="M76 118 C75 74 96 50 128 50 C160 50 181 74 180 118 C176 98 164 84 146 78 C134 74 124 76 112 80 C94 86 82 98 76 118 Z" fill="url(#hairGrad)"/><path d="M76 112 C74 138 78 162 88 180 C84 156 84 134 86 110 Z" fill="url(#hairGrad)"/><path d="M180 112 C182 138 178 162 168 180 C172 156 172 134 170 110 Z" fill="url(#hairGrad)"/><path d="M126 52 L124 78" stroke="${hair.dark}" stroke-width="1.8" opacity="0.48"/><path d="M90 80 C102 64 114 58 124 58" stroke="${hair.shine}" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.42"/><path d="M134 60 C148 62 160 70 168 82" stroke="${hair.shine}" stroke-width="2.8" stroke-linecap="round" fill="none" opacity="0.36"/>`;
    case 'long_straight':
      return `<path d="M75 118 C75 72 96 49 128 49 C160 49 181 72 181 118 C174 94 158 80 132 76 C128 75 124 75 120 76 C96 80 82 94 75 118 Z" fill="url(#hairGrad)"/><path d="M75 114 C72 152 74 198 82 238 C84 202 83 158 86 112 Z" fill="url(#hairGrad)"/><path d="M181 114 C184 152 182 198 174 238 C172 202 173 158 170 112 Z" fill="url(#hairGrad)"/><path d="M128 50 L128 76" stroke="${hair.dark}" stroke-width="1.8" opacity="0.5"/><path d="M90 78 C102 62 114 56 125 56" stroke="${hair.shine}" stroke-width="3.2" stroke-linecap="round" fill="none" opacity="0.45"/><path d="M132 56 C144 58 156 66 166 78" stroke="${hair.shine}" stroke-width="2.8" stroke-linecap="round" fill="none" opacity="0.38"/>`;
    case 'glamour_waves':
      return `<path d="M74 118 C74 70 96 47 130 48 C162 49 182 72 182 118 C174 96 162 82 144 77 C126 72 108 82 92 94 C83 101 78 109 74 118 Z" fill="url(#hairGrad)"/><path d="M74 112 C68 142 78 168 74 198 C72 212 78 228 84 238 C86 216 82 190 86 164 C88 146 84 128 86 112 Z" fill="url(#hairGrad)"/><path d="M182 112 C188 142 178 168 182 198 C184 212 178 228 172 238 C170 216 174 190 170 164 C168 146 172 128 170 112 Z" fill="url(#hairGrad)"/><path d="M92 78 C108 58 138 54 166 72" stroke="${hair.shine}" stroke-width="3.8" stroke-linecap="round" fill="none" opacity="0.48"/><path d="M88 90 C104 74 126 68 148 72" stroke="${hair.shine}" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.34"/>`;
    case 'sleek_bun':
      return `<path d="M81 110 C80 74 99 54 128 54 C157 54 176 74 175 110 C168 90 152 80 128 80 C104 80 88 90 81 110 Z" fill="url(#hairGrad)"/><path d="M95 72 C114 60 142 60 161 72" stroke="${hair.shine}" stroke-width="3.4" stroke-linecap="round" fill="none" opacity="0.48"/><path d="M85 104 C82 118 82 130 85 138" stroke="${hair.base}" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.72"/><path d="M171 104 C174 118 174 130 171 138" stroke="${hair.base}" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.72"/>`;
    case 'modern_bob':
      return `<path d="M74 116 C74 72 96 49 128 49 C160 49 182 72 182 116 C174 92 158 80 134 77 C114 75 96 86 84 100 C79 106 76 111 74 116 Z" fill="url(#hairGrad)"/><path d="M74 112 C71 138 76 160 92 172 C86 154 84 134 86 112 Z" fill="url(#hairGrad)"/><path d="M182 112 C185 138 180 160 164 172 C170 154 172 134 170 112 Z" fill="url(#hairGrad)"/><path d="M90 78 C108 60 138 56 164 72" stroke="${hair.shine}" stroke-width="3.6" stroke-linecap="round" fill="none" opacity="0.48"/>`;
    case 'high_ponytail':
      return `<path d="M80 112 C79 74 98 53 128 53 C158 53 177 74 176 112 C169 90 152 80 128 79 C104 80 87 90 80 112 Z" fill="url(#hairGrad)"/><path d="M94 72 C112 59 144 59 162 72" stroke="${hair.shine}" stroke-width="3.4" stroke-linecap="round" fill="none" opacity="0.48"/><path d="M84 102 C82 116 83 128 87 136" stroke="${hair.base}" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.68"/>`;
    default:
      return '';
  }
}

function renderGlasses(glasses: AvatarGlassesId): string {
  if (glasses === 'none') return '';

  switch (glasses) {
    case 'executive_black':
      return `<g><rect x="86" y="106.5" width="38" height="23" rx="6.5" fill="url(#lensClearGrad)" stroke="#18171C" stroke-width="3.1"/><rect x="132" y="106.5" width="38" height="23" rx="6.5" fill="url(#lensClearGrad)" stroke="#18171C" stroke-width="3.1"/><path d="M124 115.5 Q128 112.5 132 115.5" stroke="#18171C" stroke-width="2.8" fill="none"/><line x1="80" y1="114" x2="86" y2="114" stroke="#18171C" stroke-width="2.6"/><line x1="170" y1="114" x2="176" y2="114" stroke="#18171C" stroke-width="2.6"/><path d="M91 124 L102 110" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.34"/><path d="M137 124 L148 110" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.34"/></g>`;
    case 'gold_wire':
      return `<g><rect x="87" y="106.5" width="36.5" height="23.5" rx="9" fill="url(#lensClearGrad)" stroke="#D9AF52" stroke-width="2.1"/><rect x="132.5" y="106.5" width="36.5" height="23.5" rx="9" fill="url(#lensClearGrad)" stroke="#D9AF52" stroke-width="2.1"/><path d="M123.5 115.5 Q128 112.5 132.5 115.5" stroke="#D9AF52" stroke-width="2" fill="none"/><line x1="81" y1="114.5" x2="87" y2="114.5" stroke="#D9AF52" stroke-width="1.9"/><line x1="169" y1="114.5" x2="175" y2="114.5" stroke="#D9AF52" stroke-width="1.9"/><path d="M92 124 L103 110" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.38"/><path d="M138 124 L149 110" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.38"/></g>`;
    case 'aviator':
      return `<g><path d="M86 109 C86 105.5 116 105.5 123.5 111.5 C124.5 122 116.5 132.5 103 132.5 C90 132.5 85 121 86 109 Z" fill="url(#aviatorLensGrad)" stroke="#DCBA66" stroke-width="2.1"/><path d="M170 109 C170 105.5 140 105.5 132.5 111.5 C131.5 122 139.5 132.5 153 132.5 C166 132.5 171 121 170 109 Z" fill="url(#aviatorLensGrad)" stroke="#DCBA66" stroke-width="2.1"/><line x1="119" y1="108" x2="137" y2="108" stroke="#DCBA66" stroke-width="1.9"/><path d="M123.5 113 Q128 110.8 132.5 113" stroke="#DCBA66" stroke-width="1.7" fill="none"/><line x1="80" y1="111.5" x2="86" y2="111.5" stroke="#DCBA66" stroke-width="1.9"/><line x1="170" y1="111.5" x2="176" y2="111.5" stroke="#DCBA66" stroke-width="1.9"/><path d="M91 124 L106 109" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" opacity="0.28"/><path d="M138 124 L153 109" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" opacity="0.28"/></g>`;
    case 'modern_round':
      return `<g><circle cx="105.5" cy="118" r="16.5" fill="url(#lensClearGrad)" stroke="#3D2B24" stroke-width="2.5"/><circle cx="150.5" cy="118" r="16.5" fill="url(#lensClearGrad)" stroke="#3D2B24" stroke-width="2.5"/><path d="M122 117 Q128 113.5 134 117" stroke="#3D2B24" stroke-width="2.2" fill="none"/><line x1="81" y1="116" x2="89" y2="116" stroke="#3D2B24" stroke-width="2.2"/><line x1="167" y1="116" x2="175" y2="116" stroke="#3D2B24" stroke-width="2.2"/><path d="M95 125 L106 111" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.36"/><path d="M140 125 L151 111" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.36"/></g>`;
    default:
      return '';
  }
}

function renderChestAccessory(accessory: AvatarAccessoryId): string {
  if (accessory === 'gold_necklace') {
    return `<g><path d="M106 192 C112 208 144 208 150 192" fill="none" stroke="url(#goldGrad)" stroke-width="2.2" stroke-linecap="round"/><path d="M128 204 L131.5 210 L128 214.5 L124.5 210 Z" fill="url(#goldGrad)" stroke="#8B6116" stroke-width="0.7"/><circle cx="128" cy="209.5" r="1.4" fill="#FFFDF4"/></g>`;
  }
  if (accessory === 'royal_pin') {
    return `<g transform="translate(154 218)"><circle cx="0" cy="0" r="6.2" fill="url(#goldGrad)" stroke="#7F5512" stroke-width="1"/><path d="M-3.5 2 L-2.8 -2.4 L0 0 L2.8 -2.4 L3.5 2 Z" fill="#FFF6DC"/><circle cx="0" cy="-2.8" r="0.9" fill="#9E1B2E"/></g>`;
  }
  return '';
}

function renderCrown(accessory: AvatarAccessoryId): string {
  if (accessory !== 'royal_crown') return '';
  return `<g><path d="M96 63 L102 39 L116 51 L128 31 L140 51 L154 39 L160 63 Z" fill="url(#goldGrad)" stroke="#8A5E14" stroke-width="1.8" stroke-linejoin="round"/><path d="M104 42 L116 52 L128 34 L132 58 L100 58 Z" fill="#FFF4CC" opacity="0.24"/><rect x="95" y="60" width="66" height="8" rx="3.5" fill="url(#goldGrad)" stroke="#855810" stroke-width="1.4"/><circle cx="128" cy="30" r="3.4" fill="#FFF7DE" stroke="#9A6B16" stroke-width="1.1"/><circle cx="102" cy="38" r="2.5" fill="#FFF7DE" stroke="#9A6B16" stroke-width="1"/><circle cx="154" cy="38" r="2.5" fill="#FFF7DE" stroke="#9A6B16" stroke-width="1"/><circle cx="128" cy="64" r="2.4" fill="#A81830"/><circle cx="111" cy="64" r="1.6" fill="#FFF7DE"/><circle cx="145" cy="64" r="1.6" fill="#FFF7DE"/></g>`;
}

/**
 * Generates a compact, deterministic, XSS-free `data:image/svg+xml;base64,...` studio portrait.
 * All geometry and palette tokens come strictly from internal allowlists (zero raw user strings).
 */
export function buildAvatarSvgDataUrl(config: AvatarConfig): string {
  const skin = SKIN_MAP.get(config.skinTone) ?? SKIN_TONES[3];
  const hair = HAIR_COLOR_MAP.get(config.hairColor) ?? HAIR_COLORS[0];
  const eye = EYE_COLOR_MAP.get(config.eyeColor) ?? EYE_COLORS[0];
  const outfitColor = OUTFIT_COLOR_MAP.get(config.outfitColor) ?? OUTFIT_COLORS[0];
  const bg = BACKDROP_MAP.get(config.backdrop) ?? BACKDROPS[0];
  const gender: AvatarGenderId = config.gender === 'male' ? 'male' : 'female';
  const geom = getFaceGeometry(config.faceShape, gender);

  const eyeMetrics = getEyeMetrics(config.eyeShape);
  const eyeLClipPath = getEyeScleraPath(105.5, -1, eyeMetrics);
  const eyeRClipPath = getEyeScleraPath(150.5, 1, eyeMetrics);

  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">',
    '<defs>',
    `<radialGradient id="bgGrad" cx="44%" cy="28%" r="76%"><stop offset="0%" stop-color="${bg.top}"/><stop offset="56%" stop-color="${bg.mid}"/><stop offset="100%" stop-color="${bg.edge}"/></radialGradient>`,
    `<radialGradient id="keyGlow" cx="50%" cy="40%" r="48%"><stop offset="0%" stop-color="${bg.glow}" stop-opacity="0.34"/><stop offset="100%" stop-color="${bg.glow}" stop-opacity="0"/></radialGradient>`,
    `<radialGradient id="skinFaceGrad" cx="40%" cy="34%" r="68%"><stop offset="0%" stop-color="${skin.highlight}"/><stop offset="54%" stop-color="${skin.base}"/><stop offset="100%" stop-color="${skin.shadow}"/></radialGradient>`,
    `<linearGradient id="neckGrad" x1="0%" y1="0%" x2="100%" y2="20%"><stop offset="0%" stop-color="${skin.base}"/><stop offset="48%" stop-color="${skin.highlight}"/><stop offset="100%" stop-color="${skin.shadow}"/></linearGradient>`,
    `<radialGradient id="blushGrad" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${skin.blush}" stop-opacity="${gender === 'female' ? '0.42' : '0.24'}"/><stop offset="100%" stop-color="${skin.blush}" stop-opacity="0"/></radialGradient>`,
    `<linearGradient id="hairGrad" x1="18%" y1="0%" x2="86%" y2="100%"><stop offset="0%" stop-color="${hair.shine}"/><stop offset="24%" stop-color="${hair.base}"/><stop offset="72%" stop-color="${hair.base}"/><stop offset="100%" stop-color="${hair.dark}"/></linearGradient>`,
    `<linearGradient id="hairDarkGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${hair.base}"/><stop offset="100%" stop-color="${hair.dark}"/></linearGradient>`,
    `<linearGradient id="scleraGrad" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#DDD6CF"/><stop offset="32%" stop-color="#FAF8F5"/><stop offset="100%" stop-color="#EFEAE4"/></linearGradient>`,
    `<radialGradient id="irisGrad" cx="45%" cy="42%" r="56%"><stop offset="0%" stop-color="${eye.inner}"/><stop offset="56%" stop-color="${eye.mid}"/><stop offset="100%" stop-color="${eye.outer}"/></radialGradient>`,
    `<linearGradient id="outfitGrad" x1="15%" y1="0%" x2="90%" y2="100%"><stop offset="0%" stop-color="${outfitColor.light}"/><stop offset="45%" stop-color="${outfitColor.base}"/><stop offset="100%" stop-color="${outfitColor.dark}"/></linearGradient>`,
    `<linearGradient id="outfitLightGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${outfitColor.light}"/><stop offset="100%" stop-color="${outfitColor.base}"/></linearGradient>`,
    '<linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FFF2BF"/><stop offset="45%" stop-color="#E7BA54"/><stop offset="100%" stop-color="#9A6B16"/></linearGradient>',
    '<radialGradient id="pearlGrad" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="65%" stop-color="#F2EAE0"/><stop offset="100%" stop-color="#CFC2B2"/></radialGradient>',
    '<linearGradient id="lensClearGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.24"/><stop offset="55%" stop-color="#D8E6F8" stop-opacity="0.08"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.18"/></linearGradient>',
    '<linearGradient id="aviatorLensGrad" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#171920" stop-opacity="0.88"/><stop offset="65%" stop-color="#292422" stop-opacity="0.72"/><stop offset="100%" stop-color="#4A3A28" stop-opacity="0.58"/></linearGradient>',
    '<clipPath id="avClip"><circle cx="128" cy="128" r="125"/></clipPath>',
    `<clipPath id="faceClip"><path d="${geom.path}"/></clipPath>`,
    `<clipPath id="eyeLClip"><path d="${eyeLClipPath}"/></clipPath>`,
    `<clipPath id="eyeRClip"><path d="${eyeRClipPath}"/></clipPath>`,
    '</defs>',
    '<g clip-path="url(#avClip)">',
    '<rect width="256" height="256" fill="url(#bgGrad)"/>',
    '<circle cx="128" cy="108" r="102" fill="url(#keyGlow)"/>',
    renderBackHair(config.hairStyle, hair),
    renderNeckAndShoulders(gender, skin, geom),
    renderOutfit(config.outfit, outfitColor, gender),
    renderChestAccessory(config.accessory),
    renderEars(geom, skin, config.accessory),
    `<path d="${geom.path}" fill="url(#skinFaceGrad)"/>`,
    '<g clip-path="url(#faceClip)">',
    `<ellipse cx="${128 - geom.cheekX}" cy="133" rx="14" ry="9" fill="url(#blushGrad)"/>`,
    `<ellipse cx="${128 + geom.cheekX}" cy="133" rx="14" ry="9" fill="url(#blushGrad)"/>`,
    `<ellipse cx="112" cy="91" rx="15" ry="7" fill="${skin.highlight}" opacity="0.34"/>`,
    `<ellipse cx="${128 - geom.cheekX + 4}" cy="126" rx="8" ry="4" fill="${skin.highlight}" opacity="0.32"/>`,
    `<path d="${geom.rimPath}" stroke="${bg.rim}" stroke-width="3.2" stroke-linecap="round" fill="none" opacity="0.28"/>`,
    renderBeardInsideFace(config.beardStyle, hair, geom),
    '</g>',
    renderBeardOuter(config.beardStyle, hair, geom),
    renderNose(skin, gender),
    renderExpression(config.expression, skin, gender, geom.mouthY),
    renderMustache(config.beardStyle, hair, geom.mouthY),
    renderEyesAndBrows(config.eyeShape, config.eyebrowStyle, gender, skin, hair),
    renderFrontHair(config.hairStyle, hair),
    renderGlasses(config.glasses),
    renderCrown(config.accessory),
    '</g>',
    `<circle cx="128" cy="128" r="124" fill="none" stroke="${bg.ring}" stroke-width="3.2" stroke-opacity="0.62"/>`,
    '</svg>',
  ].join('');

  return `data:image/svg+xml;base64,${encodeSvgToBase64(svg)}`;
}

/* ============================================================================
   Smart Randomizer (Generates Coherent Realistic Studio Portraits)
   ============================================================================ */

function pickRandom<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

function buildRandomAvatarConfig(preferredGender?: AvatarGenderId): AvatarConfig {
  const gender: AvatarGenderId = preferredGender ?? (Math.random() < 0.5 ? 'female' : 'male');
  const femaleHairs: AvatarHairStyleId[] = [
    'glamour_waves',
    'long_straight',
    'medium_layered',
    'modern_bob',
    'sleek_bun',
    'high_ponytail',
    'curly_volume',
    'short_wavy',
  ];
  const maleHairs: AvatarHairStyleId[] = [
    'executive_side',
    'modern_fade',
    'short_wavy',
    'curly_volume',
    'buzz',
    'bald',
    'medium_layered',
  ];
  const maleBeards: AvatarBeardStyleId[] = [
    'none',
    'stubble',
    'short_trimmed',
    'full_executive',
    'goatee',
    'mustache',
  ];
  const femaleAccessories: AvatarAccessoryId[] = [
    'none',
    'pearl_earrings',
    'gold_necklace',
    'royal_pin',
    'royal_crown',
  ];
  const maleAccessories: AvatarAccessoryId[] = ['none', 'none', 'royal_pin', 'royal_crown'];

  return {
    gender,
    faceShape: pickRandom(FACE_SHAPES).id,
    skinTone: pickRandom(SKIN_TONES).id,
    hairStyle: pickRandom(gender === 'female' ? femaleHairs : maleHairs),
    hairColor: pickRandom(HAIR_COLORS).id,
    eyeShape: pickRandom(EYE_SHAPES).id,
    eyeColor: pickRandom(EYE_COLORS).id,
    eyebrowStyle: pickRandom(EYEBROW_STYLES).id,
    beardStyle: gender === 'female' ? 'none' : pickRandom(maleBeards),
    expression: pickRandom(EXPRESSIONS).id,
    outfit: pickRandom(OUTFITS).id,
    outfitColor: pickRandom(OUTFIT_COLORS).id,
    glasses: Math.random() < 0.65 ? 'none' : pickRandom(GLASSES_OPTIONS.slice(1)).id,
    accessory: pickRandom(gender === 'female' ? femaleAccessories : maleAccessories),
    backdrop: pickRandom(BACKDROPS).id,
  };
}

/* ============================================================================
   Studio UI Component
   ============================================================================ */

type StudioTabId = 'presets' | 'face' | 'hair' | 'eyes_beard' | 'style';

const STUDIO_TABS: { id: StudioTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'presets', label: 'Estilos', icon: Sparkles },
  { id: 'face', label: 'Rostro', icon: User },
  { id: 'hair', label: 'Cabello', icon: Scissors },
  { id: 'eyes_beard', label: 'Ojos y Barba', icon: Eye },
  { id: 'style', label: 'Estilo', icon: Palette },
];

export interface AvatarStudioBuilderProps {
  onApply: (avatarDataUrl: string) => void | Promise<void>;
  initialPresetIndex?: number;
  applyLabel?: string;
  submitLabel?: string;
  applying?: boolean;
  saving?: boolean;
  compact?: boolean;
}

export const AvatarStudioBuilder: React.FC<AvatarStudioBuilderProps> = ({
  onApply,
  initialPresetIndex = 0,
  applyLabel,
  submitLabel,
  applying = false,
  saving = false,
  compact = false,
}) => {
  const safeInitialIndex =
    initialPresetIndex >= 0 && initialPresetIndex < AVATAR_PRESETS.length
      ? initialPresetIndex
      : 0;

  const [config, setConfig] = useState<AvatarConfig>(() => ({
    ...AVATAR_PRESETS[safeInitialIndex].config,
  }));
  const [activePresetId, setActivePresetId] = useState<string | null>(
    AVATAR_PRESETS[safeInitialIndex].id
  );
  const [activeTab, setActiveTab] = useState<StudioTabId>('presets');
  const [submitting, setSubmitting] = useState(false);

  const previewUrl = useMemo(() => buildAvatarSvgDataUrl(config), [config]);

  const presetPreviews = useMemo(
    () =>
      AVATAR_PRESETS.map((preset) => ({
        preset,
        url: buildAvatarSvgDataUrl(preset.config),
      })),
    []
  );

  const updateTrait = <K extends keyof AvatarConfig>(key: K, value: AvatarConfig[K]) => {
    setActivePresetId(null);
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleGenderSwitch = (nextGender: AvatarGenderId) => {
    if (config.gender === nextGender) return;
    setActivePresetId(null);
    setConfig((prev) => ({
      ...prev,
      gender: nextGender,
      beardStyle: nextGender === 'female' ? 'none' : prev.beardStyle,
      hairStyle:
        nextGender === 'female' && (prev.hairStyle === 'bald' || prev.hairStyle === 'buzz')
          ? 'glamour_waves'
          : nextGender === 'male' &&
              (prev.hairStyle === 'glamour_waves' ||
                prev.hairStyle === 'sleek_bun' ||
                prev.hairStyle === 'high_ponytail')
            ? 'executive_side'
            : prev.hairStyle,
    }));
  };

  const handleSelectPreset = (preset: AvatarPreset) => {
    setActivePresetId(preset.id);
    setConfig({ ...preset.config });
  };

  const handleShuffle = () => {
    setActivePresetId(null);
    setConfig(buildRandomAvatarConfig());
  };

  const effectiveLabel = submitLabel ?? applyLabel ?? 'Usar este avatar';
  const isBusy = Boolean(applying || saving || submitting);

  const handleApplyClick = async () => {
    if (isBusy) return;
    setSubmitting(true);
    try {
      await onApply(previewUrl);
    } finally {
      setSubmitting(false);
    }
  };

  const activeSkinLabel = SKIN_MAP.get(config.skinTone)?.label ?? '';
  const activeHairColorLabel = HAIR_COLOR_MAP.get(config.hairColor)?.label ?? '';
  const activeEyeColorLabel = EYE_COLOR_MAP.get(config.eyeColor)?.label ?? '';
  const activeOutfitColorLabel = OUTFIT_COLOR_MAP.get(config.outfitColor)?.label ?? '';
  const activeBackdropLabel = BACKDROP_MAP.get(config.backdrop)?.label ?? '';

  const chipClass = (selected: boolean) =>
    `min-h-[34px] rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-50 ${
      selected
        ? 'border-[#C88A2B] bg-[#FFF8E7] text-[#5A3B08] ring-1 ring-[#C88A2B]/40 shadow-xs'
        : 'border-[#E6D5BF] bg-white/80 text-[#4E382B] hover:border-[#C88A2B]/55'
    }`;

  return (
    <div className={`${compact ? 'space-y-3.5' : 'space-y-4'} min-w-0 max-w-full`}>
      {/* Live Studio Portrait Preview + Quick Controls */}
      <div className="dsb-glass-subtle flex flex-col sm:flex-row items-center gap-3.5 sm:gap-5 rounded-2xl border border-[#E6D5BF] p-3 sm:p-4">
        <div
          data-preserve-surface="true"
          className="relative shrink-0 rounded-full p-1.5 bg-gradient-to-tr from-[#8C5E12] via-[#F4CA73] to-[#C88A2B] shadow-[0_16px_36px_-10px_rgba(184,134,30,0.52)]"
        >
          <img
            src={previewUrl}
            alt="Vista previa del retrato personalizado"
            className={`${
              compact ? 'h-24 w-24 sm:h-28 sm:w-28' : 'h-28 w-28 sm:h-36 sm:w-36'
            } rounded-full object-cover block`}
          />
        </div>

        <div className="flex-1 w-full min-w-0 text-center sm:text-left space-y-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#9A6B16]">
              <Crown className="h-3 w-3 shrink-0" />
              Estudio de Retrato Royal
            </span>
            <p className="text-xs text-[#6B5040] mt-0.5 leading-snug">
              Personaliza rostro, cabello, ojos, barba, vestimenta y fondo de estudio con acabado editorial.
            </p>
          </div>

          {/* Quick Gender Toggle + Shuffle */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <div className="inline-flex items-center rounded-xl border border-[#E6D5BF] bg-white/80 p-0.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleGenderSwitch('female')}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                  config.gender === 'female'
                    ? 'bg-[#FFF8E7] text-[#5A3B08] border border-[#C88A2B]/60 shadow-2xs'
                    : 'text-[#6B5040] hover:text-[#22150E]'
                }`}
              >
                Femenino
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleGenderSwitch('male')}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                  config.gender === 'male'
                    ? 'bg-[#FFF8E7] text-[#5A3B08] border border-[#C88A2B]/60 shadow-2xs'
                    : 'text-[#6B5040] hover:text-[#22150E]'
                }`}
              >
                Masculino
              </button>
            </div>

            <button
              type="button"
              disabled={isBusy}
              onClick={handleShuffle}
              className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-xl border border-[#E6D5BF] bg-white/80 px-3 py-1.5 text-[11px] font-bold text-[#4E382B] hover:border-[#C88A2B]/60 transition-all cursor-pointer disabled:opacity-50"
            >
              <Shuffle className="h-3.5 w-3.5 text-[#9A6B16] shrink-0" />
              Aleatorio
            </button>
          </div>

          {/* Primary Apply CTA (Desktop / Tablet inline; Mobile uses sticky bottom bar below) */}
          <div className="hidden sm:block">
            <button
              type="button"
              disabled={isBusy}
              onClick={handleApplyClick}
              data-preserve-surface="true"
              className="inline-flex min-h-[42px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#A6731A] via-[#E8BD55] to-[#B88324] px-5 py-2 text-xs font-extrabold text-[#1A0E08] shadow-[0_10px_24px_-8px_rgba(184,134,30,0.58)] hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              <Wand2 className="h-3.5 w-3.5 shrink-0" />
              {isBusy ? 'Aplicando avatar...' : effectiveLabel}
            </button>
          </div>
        </div>
      </div>

      {/* Category Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Categorías de personalización de avatar"
        className="dsb-glass-subtle flex sm:grid sm:grid-cols-5 gap-1 overflow-x-auto overscroll-x-contain rounded-2xl border border-[#E6D5BF] p-1 max-w-full [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {STUDIO_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              disabled={isBusy}
              onClick={() => setActiveTab(tab.id)}
              className={`flex shrink-0 sm:shrink sm:min-w-0 min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl px-2.5 sm:px-2 py-2 text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'border border-[#C88A2B] bg-[#FFF8E7] text-[#5A3B08] shadow-xs'
                  : 'border border-transparent text-[#6B5040] hover:text-[#22150E]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:truncate leading-tight">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Category Panel */}
      <div className="dsb-glass-subtle rounded-2xl border border-[#E6D5BF] p-3 sm:p-4 space-y-3.5 sm:space-y-4 min-w-0">
        {activeTab === 'presets' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B5040]">
                8 Retratos de Estudio (4 Femeninos · 4 Masculinos)
              </span>
              <span className="text-[10.5px] font-medium text-[#7B5D4A] hidden sm:inline">
                Elige una base y ajústala a tu gusto
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
              {presetPreviews.map(({ preset, url }) => {
                const isSelected = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleSelectPreset(preset)}
                    className={`group flex min-w-0 flex-col items-center gap-1.5 sm:gap-2 rounded-2xl border p-2 sm:p-2.5 text-center transition-all cursor-pointer disabled:opacity-60 ${
                      isSelected
                        ? 'border-[#C88A2B] bg-[#FFF8E7] ring-2 ring-[#C88A2B]/35 shadow-sm'
                        : 'border-[#E6D5BF] bg-white/80 hover:border-[#C88A2B]/60'
                    }`}
                  >
                    <div className="relative">
                      <img
                        src={url}
                        alt={preset.name}
                        className="h-14 w-14 sm:h-16 sm:w-16 rounded-full object-cover shadow-xs group-hover:scale-105 transition-transform"
                      />
                      {isSelected && (
                        <span
                          data-preserve-surface="true"
                          className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#C88A2B] text-[#1A0E08] shadow-xs"
                        >
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 w-full">
                      <span className="block text-[11px] font-bold leading-tight text-[#2C1B12] truncate">
                        {preset.name}
                      </span>
                      <span className="block text-[10px] text-[#7B5D4A] truncate mt-0.5">
                        {preset.tagline}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'face' && (
          <div className="space-y-4">
            {/* Género & Forma de cara */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
                  Género y facciones
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleGenderSwitch('female')}
                    className={chipClass(config.gender === 'female')}
                  >
                    Femenino
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleGenderSwitch('male')}
                    className={chipClass(config.gender === 'male')}
                  >
                    Masculino
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
                  Forma de cara
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {FACE_SHAPES.map((shape) => (
                    <button
                      key={shape.id}
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateTrait('faceShape', shape.id)}
                      className={chipClass(config.faceShape === shape.id)}
                    >
                      {shape.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Tono de piel */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040]">
                  Tono de piel
                </span>
                <span className="text-[11px] font-semibold text-[#9A6B16]">{activeSkinLabel}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {SKIN_TONES.map((tone) => {
                  const selected = config.skinTone === tone.id;
                  const darkSkin =
                    tone.id === 'bronce' || tone.id === 'moreno_oscuro' || tone.id === 'ebano';
                  return (
                    <button
                      key={tone.id}
                      type="button"
                      disabled={isBusy}
                      title={tone.label}
                      aria-label={`Tono de piel ${tone.label}`}
                      onClick={() => updateTrait('skinTone', tone.id)}
                      data-preserve-surface="true"
                      className={`relative flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform cursor-pointer ${
                        selected
                          ? 'border-[#C88A2B] scale-110 shadow-[0_0_0_3px_rgba(200,138,43,0.34)]'
                          : 'border-black/15 hover:scale-105'
                      }`}
                      style={{
                        background: `radial-gradient(circle at 35% 30%, ${tone.highlight} 0%, ${tone.base} 55%, ${tone.shadow} 100%)`,
                      }}
                    >
                      {selected && (
                        <Check className={`h-4 w-4 ${darkSkin ? 'text-white' : 'text-[#1A0E08]'}`} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Expresión */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
                Expresión facial
              </span>
              <div className="flex flex-wrap gap-1.5">
                {EXPRESSIONS.map((expr) => (
                  <button
                    key={expr.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => updateTrait('expression', expr.id)}
                    className={chipClass(config.expression === expr.id)}
                  >
                    {expr.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'hair' && (
          <div className="space-y-4">
            {/* 12 Peinados */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
                Estilo de cabello (12 peinados)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {HAIR_STYLES.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => updateTrait('hairStyle', style.id)}
                    className={`${chipClass(config.hairStyle === style.id)} min-w-0 text-center truncate`}
                  >
                    {style.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 9 Colores de cabello */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040]">
                  Color de cabello y cejas
                </span>
                <span className="text-[11px] font-semibold text-[#9A6B16]">
                  {activeHairColorLabel}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {HAIR_COLORS.map((color) => {
                  const selected = config.hairColor === color.id;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      disabled={isBusy}
                      title={color.label}
                      aria-label={`Color de cabello ${color.label}`}
                      onClick={() => updateTrait('hairColor', color.id)}
                      data-preserve-surface="true"
                      className={`relative flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform cursor-pointer ${
                        selected
                          ? 'border-[#C88A2B] scale-110 shadow-[0_0_0_3px_rgba(200,138,43,0.34)]'
                          : 'border-black/20 hover:scale-105'
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${color.shine} 0%, ${color.base} 58%, ${color.dark} 100%)`,
                      }}
                    >
                      {selected && (
                        <Check
                          className={`h-4 w-4 ${color.lightSwatch ? 'text-[#1A0E08]' : 'text-white'}`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'eyes_beard' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Forma de ojos */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
                  Forma de ojos
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {EYE_SHAPES.map((shape) => (
                    <button
                      key={shape.id}
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateTrait('eyeShape', shape.id)}
                      className={chipClass(config.eyeShape === shape.id)}
                    >
                      {shape.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Estilo de cejas */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
                  Cejas
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {EYEBROW_STYLES.map((brow) => (
                    <button
                      key={brow.id}
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateTrait('eyebrowStyle', brow.id)}
                      className={chipClass(config.eyebrowStyle === brow.id)}
                    >
                      {brow.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Color de ojos (6 iris) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040]">
                  Color de iris
                </span>
                <span className="text-[11px] font-semibold text-[#9A6B16]">
                  {activeEyeColorLabel}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {EYE_COLORS.map((eye) => {
                  const selected = config.eyeColor === eye.id;
                  return (
                    <button
                      key={eye.id}
                      type="button"
                      disabled={isBusy}
                      title={eye.label}
                      aria-label={`Color de ojos ${eye.label}`}
                      onClick={() => updateTrait('eyeColor', eye.id)}
                      data-preserve-surface="true"
                      className={`relative flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform cursor-pointer ${
                        selected
                          ? 'border-[#C88A2B] scale-110 shadow-[0_0_0_3px_rgba(200,138,43,0.34)]'
                          : 'border-black/20 hover:scale-105'
                      }`}
                      style={{
                        background: `radial-gradient(circle at 46% 44%, #0D0A0C 0%, #0D0A0C 24%, ${eye.inner} 36%, ${eye.mid} 68%, ${eye.outer} 100%)`,
                      }}
                    >
                      {selected ? (
                        <Check className="h-4 w-4 text-white drop-shadow-xs" />
                      ) : (
                        <span className="h-1.5 w-1.5 rounded-full bg-white/90 -translate-x-1 -translate-y-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Barba y vello facial */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
                Barba y vello facial
              </span>
              <div className="flex flex-wrap gap-1.5">
                {BEARD_STYLES.map((beard) => (
                  <button
                    key={beard.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => updateTrait('beardStyle', beard.id)}
                    className={chipClass(config.beardStyle === beard.id)}
                  >
                    {beard.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'style' && (
          <div className="space-y-4">
            {/* Vestimenta */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
                Vestimenta
              </span>
              <div className="flex flex-wrap gap-1.5">
                {OUTFITS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => updateTrait('outfit', item.id)}
                    className={chipClass(config.outfit === item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Color de prenda */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040]">
                  Color de prenda
                </span>
                <span className="text-[11px] font-semibold text-[#9A6B16]">
                  {activeOutfitColorLabel}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {OUTFIT_COLORS.map((col) => {
                  const selected = config.outfitColor === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      disabled={isBusy}
                      title={col.label}
                      aria-label={`Color de prenda ${col.label}`}
                      onClick={() => updateTrait('outfitColor', col.id)}
                      data-preserve-surface="true"
                      className={`relative flex h-8 w-8 items-center justify-center rounded-full border-2 transition-transform cursor-pointer ${
                        selected
                          ? 'border-[#C88A2B] scale-110 shadow-[0_0_0_3px_rgba(200,138,43,0.34)]'
                          : 'border-black/20 hover:scale-105'
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${col.light} 0%, ${col.base} 58%, ${col.dark} 100%)`,
                      }}
                    >
                      {selected && (
                        <Check
                          className={`h-3.5 w-3.5 ${col.lightSwatch ? 'text-[#1A0E08]' : 'text-white'}`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Gafas y Accesorios */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
                  Gafas
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {GLASSES_OPTIONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateTrait('glasses', item.id)}
                      className={chipClass(config.glasses === item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
                  Accesorio Royal
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {ACCESSORIES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateTrait('accessory', item.id)}
                      className={chipClass(config.accessory === item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Fondo de Estudio (8) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040]">
                  Fondo de estudio
                </span>
                <span className="text-[11px] font-semibold text-[#9A6B16]">
                  {activeBackdropLabel}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {BACKDROPS.map((bg) => {
                  const selected = config.backdrop === bg.id;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateTrait('backdrop', bg.id)}
                      className={`flex min-w-0 min-h-[34px] items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#C88A2B] bg-[#FFF8E7] text-[#5A3B08] ring-1 ring-[#C88A2B]/40'
                          : 'border-[#E6D5BF] bg-white/80 text-[#4E382B] hover:border-[#C88A2B]/55'
                      }`}
                    >
                      <span
                        data-preserve-surface="true"
                        className="h-4 w-4 shrink-0 rounded-full border border-black/15 shadow-inner"
                        style={{ background: bg.swatch }}
                      />
                      <span className="text-[10.5px] font-semibold truncate">{bg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sticky Mobile Apply CTA Bar */}
      <div className="sticky bottom-0 z-10 sm:hidden pt-1">
        <div className="dsb-glass-strong flex items-center gap-2.5 rounded-2xl border border-[#C88A2B]/40 p-2 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.35)]">
          <img
            src={previewUrl}
            alt="Miniatura del avatar"
            className="h-10 w-10 shrink-0 rounded-full object-cover border border-[#C88A2B]/60"
          />
          <button
            type="button"
            disabled={isBusy}
            onClick={handleApplyClick}
            data-preserve-surface="true"
            className="inline-flex min-h-[44px] flex-1 min-w-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#A6731A] via-[#E8BD55] to-[#B88324] px-4 py-2 text-xs font-extrabold text-[#1A0E08] shadow-[0_8px_20px_-6px_rgba(184,134,30,0.58)] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
          >
            <Wand2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{isBusy ? 'Aplicando avatar...' : effectiveLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
