// 10 distinct high-craft snake skins (all unlocked by default for immediate testing!)
export const SKINS = [
  {
    id: 'neon',
    name: 'Neon Pulse',
    desc: 'Electric cyan & magenta glow',
    colors: ['#00f5d4', '#00bbf9', '#9b5de5', '#f15bb5'],
    emissive: 0x00e5ff,
    emissiveIntensity: 0.45,
    metalness: 0.2,
    roughness: 0.22,
    eyeColor: 0xffffff,
    cost: 0
  },
  {
    id: 'fire',
    name: 'Inferno',
    desc: 'Molten magma & solar flare',
    colors: ['#ffbe0b', '#fb5607', '#ff006e', '#9b2226'],
    emissive: 0xff4500,
    emissiveIntensity: 0.5,
    metalness: 0.15,
    roughness: 0.28,
    eyeColor: 0xfff3b0,
    cost: 0
  },
  {
    id: 'ice',
    name: 'Frostbite',
    desc: 'Glacial crystal & arctic mist',
    colors: ['#e0fbfc', '#98c1d9', '#38bdf8', '#0284c7'],
    emissive: 0x38bdf8,
    emissiveIntensity: 0.42,
    metalness: 0.45,
    roughness: 0.12,
    eyeColor: 0xe0f2fe,
    cost: 0
  },
  {
    id: 'rainbow',
    name: 'Prismatic',
    desc: 'Full-spectrum animated wave',
    colors: ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'],
    emissive: 0xffffff,
    emissiveIntensity: 0.22,
    metalness: 0.2,
    roughness: 0.2,
    eyeColor: 0xffffff,
    animated: 'rainbow',
    cost: 0
  },
  {
    id: 'galaxy',
    name: 'Galaxy',
    desc: 'Deep cosmic nebula stardust',
    colors: ['#3c096c', '#7b2cbf', '#c77dff', '#4cc9f0'],
    emissive: 0x9d4edd,
    emissiveIntensity: 0.48,
    metalness: 0.35,
    roughness: 0.18,
    eyeColor: 0x90e0ef,
    cost: 0
  },
  {
    id: 'golden',
    name: 'Sovereign Gold',
    desc: 'Radiant 24k royal serpent',
    colors: ['#fff3b0', '#ffd166', '#f4a261', '#d97706'],
    emissive: 0xf59e0b,
    emissiveIntensity: 0.38,
    metalness: 0.82,
    roughness: 0.16,
    eyeColor: 0xfff8dc,
    cost: 0
  },
  {
    id: 'electric',
    name: 'High Voltage',
    desc: 'Crackling storm-surge plasma',
    colors: ['#ffff3f', '#00f5ff', '#0077b6', '#ffffff'],
    emissive: 0x00f5ff,
    emissiveIntensity: 0.58,
    metalness: 0.3,
    roughness: 0.15,
    eyeColor: 0xffff3f,
    cost: 0
  },
  {
    id: 'shadow',
    name: 'Shadow Stalker',
    desc: 'Obsidian stealth with crimson core',
    colors: ['#1e1b29', '#312e47', '#ef233c', '#12101a'],
    emissive: 0xef233c,
    emissiveIntensity: 0.45,
    metalness: 0.55,
    roughness: 0.25,
    eyeColor: 0xff2a54,
    cost: 0
  },
  {
    id: 'crystal',
    name: 'Emerald Crystal',
    desc: 'Faceted translucent jade prism',
    colors: ['#a7f3d0', '#34d399', '#10b981', '#047857'],
    emissive: 0x10b981,
    emissiveIntensity: 0.42,
    metalness: 0.55,
    roughness: 0.08,
    eyeColor: 0xd1fae5,
    cost: 0
  },
  {
    id: 'cyber',
    name: 'Cyber Synth',
    desc: 'Retro-futuristic synthwave grid',
    colors: ['#ff2a85', '#7928ca', '#00dfd8', '#0a0e1a'],
    emissive: 0xff2a85,
    emissiveIntensity: 0.52,
    metalness: 0.48,
    roughness: 0.18,
    eyeColor: 0x00dfd8,
    cost: 0
  }
];

export function getSkinById(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}
