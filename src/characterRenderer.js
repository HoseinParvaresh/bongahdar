const INK = '#2b211a';

const SKIN_TONES = [
  { id: 'fair', base: '#f5cfa8', shadow: '#dda97c', blush: '#e9967a', lip: '#b96959' },
  { id: 'warm', base: '#eab98a', shadow: '#cf9363', blush: '#de8367', lip: '#a95b4c' },
  { id: 'olive', base: '#dca474', shadow: '#bc7f50', blush: '#cc7459', lip: '#9a5143' },
  { id: 'tan', base: '#c98e5e', shadow: '#a56c40', blush: '#b96248', lip: '#884336' }
];

const HAIR_COLORS = [
  { id: 'black', fill: '#221d1a', hi: '#463d38' },
  { id: 'darkBrown', fill: '#3f281c', hi: '#6a4632' },
  { id: 'chestnut', fill: '#5d3422', hi: '#8c5339' },
  { id: 'saltPepper', fill: '#57534e', hi: '#a8a29e' },
  { id: 'silver', fill: '#9ca3af', hi: '#e5e7eb' }
];

const OUTFIT_COLORS = {
  suit: [
    { main: '#253247', dark: '#17202e', accent: '#881337', shirt: '#f8fafc' },
    { main: '#2f3e46', dark: '#1c262b', accent: '#b45309', shirt: '#fef9c3' },
    { main: '#3b2f4a', dark: '#241c2e', accent: '#0f766e', shirt: '#f8fafc' }
  ],
  leather: [
    { main: '#7f242c', dark: '#54151b', accent: '#f59e0b', shirt: '#fef3c7' },
    { main: '#292524', dark: '#171413', accent: '#e5e7eb', shirt: '#e0f2fe' },
    { main: '#713f12', dark: '#452509', accent: '#fde047', shirt: '#fffbeb' }
  ],
  vest: [
    { main: '#1e5f63', dark: '#123e41', accent: '#f59e0b', shirt: '#fdf6e7' },
    { main: '#6b3e26', dark: '#472818', accent: '#fbbf24', shirt: '#fef3c7' },
    { main: '#374151', dark: '#1f2937', accent: '#d97706', shirt: '#f8fafc' }
  ],
  hoodie: [
    { main: '#1d4ed8', dark: '#1e3a8a', accent: '#facc15', shirt: '#f8fafc' },
    { main: '#0f766e', dark: '#115e59', accent: '#fde68a', shirt: '#f0fdfa' },
    { main: '#b91c1c', dark: '#7f1d1d', accent: '#fef3c7', shirt: '#ffffff' },
    { main: '#4d7c0f', dark: '#365314', accent: '#fef08a', shirt: '#f7fee7' }
  ],
  manteau: [
    { main: '#0f766e', dark: '#115e59', accent: '#f59e0b', shirt: '#fef3c7' },
    { main: '#7c2d12', dark: '#431407', accent: '#fde68a', shirt: '#fff7ed' },
    { main: '#312e81', dark: '#1e1b4b', accent: '#fbbf24', shirt: '#eef2ff' },
    { main: '#334155', dark: '#1e293b', accent: '#f43f5e', shirt: '#f8fafc' }
  ],
  cardigan: [
    { main: '#831843', dark: '#500724', accent: '#fde68a', shirt: '#fff1f2' },
    { main: '#1e40af', dark: '#172554', accent: '#bfdbfe', shirt: '#eff6ff' },
    { main: '#78350f', dark: '#451a03', accent: '#fde68a', shirt: '#fefce8' }
  ]
};

const SCARF_COLORS = [
  { main: '#0f766e', dark: '#0a4f4a', pattern: '#99f6e4' },
  { main: '#9f1239', dark: '#6b0a25', pattern: '#fecdd3' },
  { main: '#1e3a8a', dark: '#122457', pattern: '#bfdbfe' },
  { main: '#b45309', dark: '#78350f', pattern: '#fde68a' },
  { main: '#581c87', dark: '#3b0764', pattern: '#e9d5ff' },
  { main: '#065f46', dark: '#043d2d', pattern: '#a7f3d0' },
  { main: '#be185d', dark: '#831843', pattern: '#fbcfe8' }
];

const HAT_COLORS = [
  { main: '#1f2937', dark: '#111827', band: '#d97706' },
  { main: '#7c2d12', dark: '#431407', band: '#fde68a' },
  { main: '#1e3a8a', dark: '#172554', band: '#facc15' },
  { main: '#3f6212', dark: '#1a2e05', band: '#fef08a' },
  { main: '#57534e', dark: '#292524', band: '#b45309' }
];

const pickFrom = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function generateCharacterAppearance(archetypeId, forcedGender = null) {
  let gender = forcedGender;
  if (!gender) {
    const femaleChance = archetypeId === 'dealer' ? 0.28 : 0.48;
    gender = Math.random() < femaleChance ? 'female' : 'male';
  }

  const skin = pickFrom(SKIN_TONES);
  const faceShape = pickFrom(['oval', 'strong', 'soft']);

  let hairColor;
  if (archetypeId === 'elder') {
    hairColor = pickFrom([HAIR_COLORS[3], HAIR_COLORS[4]]);
  } else if (archetypeId === 'vip') {
    hairColor = pickFrom([HAIR_COLORS[0], HAIR_COLORS[1], HAIR_COLORS[3]]);
  } else {
    hairColor = pickFrom([HAIR_COLORS[0], HAIR_COLORS[1], HAIR_COLORS[2]]);
  }

  let outfitType;
  if (gender === 'female') {
    outfitType = archetypeId === 'elder'
      ? pickFrom(['cardigan', 'manteau'])
      : archetypeId === 'vip'
        ? 'manteau'
        : pickFrom(['manteau', 'cardigan', 'hoodie']);
  } else {
    if (archetypeId === 'vip') outfitType = 'suit';
    else if (archetypeId === 'dealer') outfitType = pickFrom(['leather', 'suit']);
    else if (archetypeId === 'elder') outfitType = pickFrom(['vest', 'suit']);
    else if (archetypeId === 'youth') outfitType = pickFrom(['hoodie', 'leather']);
    else outfitType = pickFrom(['vest', 'hoodie']);
  }
  const outfitColor = pickFrom(OUTFIT_COLORS[outfitType]);

  let hairStyle = 'swept';
  let hat = 'none';
  let scarfStyle = 'none';
  let scarfColor = pickFrom(SCARF_COLORS);
  let hatColor = pickFrom(HAT_COLORS);
  let facialHair = 'none';

  if (gender === 'female') {
    hairStyle = pickFrom(['sideWave', 'bangs', 'centerPart']);
    scarfStyle = pickFrom(['shawlLoose', 'scarfClassic', 'shawlSilk']);
    if (archetypeId === 'youth' && Math.random() < 0.35) {
      hat = 'beret';
    }
  } else {
    hairStyle = archetypeId === 'elder'
      ? pickFrom(['elderPart', 'shortFade'])
      : pickFrom(['swept', 'shortFade', 'curly', 'elderPart']);

    if (archetypeId === 'dealer' && Math.random() < 0.38) hat = pickFrom(['fedora', 'flatCap']);
    else if (archetypeId === 'youth' && Math.random() < 0.42) hat = pickFrom(['baseballCap', 'beanie']);
    else if (archetypeId === 'elder' && Math.random() < 0.35) hat = 'flatCap';
    else if (archetypeId === 'urgent' && Math.random() < 0.25) hat = pickFrom(['beanie', 'baseballCap']);

    if (archetypeId === 'elder') facialHair = pickFrom(['mustache', 'shortBeard', 'fullBeard']);
    else if (archetypeId === 'dealer') facialHair = pickFrom(['shortBeard', 'goatee', 'mustache']);
    else if (archetypeId === 'vip') facialHair = pickFrom(['shortBeard', 'none', 'mustache']);
    else facialHair = pickFrom(['none', 'none', 'shortBeard', 'goatee', 'mustache']);
  }

  let glasses = 'none';
  if (archetypeId === 'dealer') {
    glasses = pickFrom(['aviator', 'tinted', 'none']);
  } else if (archetypeId === 'elder') {
    glasses = pickFrom(['classicRect', 'roundGold', 'none']);
  } else if (archetypeId === 'vip') {
    glasses = gender === 'female'
      ? pickFrom(['catEye', 'tinted', 'none'])
      : pickFrom(['roundGold', 'aviator', 'none']);
  } else if (Math.random() < 0.34) {
    glasses = gender === 'female'
      ? pickFrom(['catEye', 'roundGold', 'classicRect'])
      : pickFrom(['classicRect', 'aviator', 'roundGold']);
  }

  const accessory = gender === 'female'
    ? (Math.random() < 0.65 ? pickFrom(['earringGold', 'earringPearl']) : 'none')
    : (archetypeId === 'dealer' || (archetypeId === 'vip' && Math.random() < 0.45) ? 'chain' : 'none');

  const voicePitchOffset = Math.round((Math.random() * 24 - 12));

  return {
    gender,
    skin,
    faceShape,
    hairColor,
    outfitType,
    outfitColor,
    hairStyle,
    hat,
    hatColor,
    scarfStyle,
    scarfColor,
    facialHair,
    glasses,
    accessory,
    voicePitchOffset
  };
}

function renderOutfit(a) {
  const { main, dark, accent, shirt } = a.outfitColor;
  const shoulders = `
    <path d="M36 258 C38 202 62 184 94 176 L146 176 C178 184 202 202 204 258 Z"
      fill="${main}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round" />
    <path d="M52 258 C56 226 68 206 84 196 L72 258 Z" fill="${dark}" opacity="0.38" />
    <path d="M188 258 C184 226 172 206 156 196 L168 258 Z" fill="${dark}" opacity="0.38" />
  `;

  if (a.outfitType === 'suit' || a.outfitType === 'manteau') {
    return `
      ${shoulders}
      <path d="M96 176 L120 232 L144 176 Z" fill="${shirt}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" />
      <path d="M94 176 L78 214 L102 222 L120 236 L106 178 Z" fill="${dark}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round" />
      <path d="M146 176 L162 214 L138 222 L120 236 L134 178 Z" fill="${dark}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round" />
      ${a.outfitType === 'suit'
        ? `<polygon points="151,218 168,214 166,225 151,226" fill="${accent}" stroke="${INK}" stroke-width="2" />`
        : `<circle cx="120" cy="242" r="3.5" fill="${accent}" stroke="${INK}" stroke-width="1.8" />`}
      <circle cx="120" cy="202" r="2.2" fill="${INK}" opacity="0.55" />
      <circle cx="120" cy="216" r="2.2" fill="${INK}" opacity="0.55" />
    `;
  }

  if (a.outfitType === 'leather') {
    return `
      ${shoulders}
      <path d="M98 176 L120 226 L142 176 Z" fill="${shirt}" stroke="${INK}" stroke-width="2.5" />
      <path d="M94 176 L72 206 L96 220 L114 218 Z" fill="${dark}" stroke="${INK}" stroke-width="3" stroke-linejoin="round" />
      <path d="M146 176 L168 206 L144 220 L126 218 Z" fill="${dark}" stroke="${INK}" stroke-width="3" stroke-linejoin="round" />
      <line x1="150" y1="224" x2="176" y2="232" stroke="${accent}" stroke-width="2.6" stroke-linecap="round" />
      <circle cx="80" cy="204" r="2.5" fill="${accent}" />
      <circle cx="160" cy="204" r="2.5" fill="${accent}" />
      ${a.accessory === 'chain' ? `<path d="M104 188 Q120 202 136 188" fill="none" stroke="#facc15" stroke-width="3.2" stroke-linecap="round" />` : ''}
    `;
  }

  if (a.outfitType === 'vest' || a.outfitType === 'cardigan') {
    return `
      ${shoulders}
      <path d="M96 176 L120 216 L144 176 Z" fill="${shirt}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" />
      <path d="M96 176 L120 216 L144 176" fill="none" stroke="${accent}" stroke-width="3.2" opacity="0.85" />
      <line x1="120" y1="216" x2="120" y2="256" stroke="${INK}" stroke-width="2.4" opacity="0.45" />
      <circle cx="120" cy="230" r="3" fill="${accent}" stroke="${INK}" stroke-width="1.6" />
      <circle cx="120" cy="246" r="3" fill="${accent}" stroke="${INK}" stroke-width="1.6" />
    `;
  }

  return `
    ${shoulders}
    <path d="M95 176 Q120 198 145 176 L154 190 Q120 212 86 190 Z" fill="${dark}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round" />
    <line x1="108" y1="196" x2="106" y2="228" stroke="${accent}" stroke-width="3" stroke-linecap="round" />
    <line x1="132" y1="196" x2="134" y2="228" stroke="${accent}" stroke-width="3" stroke-linecap="round" />
  `;
}

function renderBackScarfOrHair(a) {
  if (a.gender === 'female') {
    const { main, dark } = a.scarfColor;
    return `
      <path d="M56 108 C50 156 52 192 64 218 C82 204 158 204 176 218 C188 192 190 156 184 108 C180 54 154 34 120 34 C86 34 60 54 56 108 Z"
        fill="${main}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round" />
      <path d="M62 126 C60 164 66 190 74 206 L86 198 C80 176 76 150 76 122 Z" fill="${dark}" opacity="0.35" />
      <path d="M178 126 C180 164 174 190 166 206 L154 198 C160 176 164 150 164 122 Z" fill="${dark}" opacity="0.35" />
    `;
  }
  return '';
}

function renderHeadAndFace(a) {
  const { base, shadow, blush } = a.skin;
  const jawPath = a.faceShape === 'strong'
    ? 'M78 88 C78 52 162 52 162 88 L160 132 C158 158 140 174 120 174 C100 174 82 158 80 132 Z'
    : a.faceShape === 'soft'
      ? 'M77 92 C77 52 163 52 163 92 C163 142 146 173 120 173 C94 173 77 142 77 92 Z'
      : 'M79 90 C79 52 161 52 161 90 C161 138 144 175 120 175 C96 175 79 138 79 90 Z';

  const earrings = a.gender === 'female' && a.accessory !== 'none'
    ? (a.accessory === 'earringPearl'
      ? `<circle cx="74" cy="133" r="4.2" fill="#f8fafc" stroke="${INK}" stroke-width="1.8" /><circle cx="166" cy="133" r="4.2" fill="#f8fafc" stroke="${INK}" stroke-width="1.8" />`
      : `<circle cx="74" cy="134" r="4.8" fill="none" stroke="#f59e0b" stroke-width="2.6" /><circle cx="166" cy="134" r="4.8" fill="none" stroke="#f59e0b" stroke-width="2.6" />`)
    : '';

  return `
    <!-- Neck -->
    <path d="M104 158 L104 184 Q120 194 136 184 L136 158 Z" fill="${base}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" />
    <path d="M104 164 Q120 178 136 164 L136 174 Q120 184 104 174 Z" fill="${shadow}" opacity="0.65" />

    <!-- Ears -->
    <ellipse cx="77" cy="118" rx="8.5" ry="12" fill="${base}" stroke="${INK}" stroke-width="3.1" />
    <ellipse cx="163" cy="118" rx="8.5" ry="12" fill="${base}" stroke="${INK}" stroke-width="3.1" />
    ${earrings}

    <!-- Head -->
    <path d="${jawPath}" fill="${base}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round" />
    <!-- Cheek warmth -->
    <ellipse cx="94" cy="129" rx="10" ry="5.5" fill="${blush}" opacity="${a.gender === 'female' ? '0.32' : '0.16'}" />
    <ellipse cx="146" cy="129" rx="10" ry="5.5" fill="${blush}" opacity="${a.gender === 'female' ? '0.32' : '0.16'}" />
    <!-- Nose -->
    <path d="M120 108 L116 127 Q120 132 125 127" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M116 128 Q120 132 124 128" fill="none" stroke="${shadow}" stroke-width="2" opacity="0.8" />
  `;
}

function renderFacialHair(a) {
  if (a.gender !== 'male' || a.facialHair === 'none') return '';
  const { fill, hi } = a.hairColor;

  if (a.facialHair === 'mustache') {
    return `
      <path d="M101 142 Q112 133 120 138 Q128 133 139 142 Q129 146 120 142 Q111 146 101 142 Z"
        fill="${fill}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" />
    `;
  }
  if (a.facialHair === 'goatee') {
    return `
      <path d="M103 141 Q120 134 137 141 Q136 164 120 172 Q104 164 103 141 Z"
        fill="${fill}" stroke="${INK}" stroke-width="2.2" opacity="0.92" />
      <ellipse cx="120" cy="149" rx="10" ry="6.5" fill="${a.skin.base}" />
    `;
  }
  if (a.facialHair === 'fullBeard') {
    return `
      <path d="M81 124 C81 158 96 180 120 182 C144 180 159 158 159 124 C153 135 144 140 135 139 Q120 132 105 139 C96 140 87 135 81 124 Z"
        fill="${fill}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round" />
      <path d="M98 160 Q120 172 142 160" fill="none" stroke="${hi}" stroke-width="2" opacity="0.4" stroke-linecap="round" />
      <ellipse cx="120" cy="150" rx="11" ry="6.5" fill="${a.skin.base}" />
    `;
  }
  // shortBeard
  return `
    <path d="M82 132 C84 158 100 175 120 176 C140 175 156 158 158 132 C152 142 142 145 134 142 Q120 135 106 142 C98 145 88 142 82 132 Z"
      fill="${fill}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" opacity="0.92" />
    <ellipse cx="120" cy="150" rx="11" ry="6.2" fill="${a.skin.base}" />
  `;
}

function renderMoodExpression(a, mood) {
  const browColor = a.hairColor.fill;
  const lashes = a.gender === 'female'
    ? `<path d="M92 106 L88 102 M148 106 L152 102" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" />`
    : '';
  const lipColor = a.gender === 'female' ? a.skin.lip : INK;

  if (mood === 'happy') {
    return `
      <!-- Happy Brows -->
      <path d="M90 95 Q102 88 113 94" fill="none" stroke="${browColor}" stroke-width="3.6" stroke-linecap="round" />
      <path d="M127 94 Q138 88 150 95" fill="none" stroke="${browColor}" stroke-width="3.6" stroke-linecap="round" />
      <!-- Bright Eyes -->
      <ellipse cx="102" cy="109" rx="7.5" ry="6.5" fill="#ffffff" stroke="${INK}" stroke-width="2.4" />
      <ellipse cx="138" cy="109" rx="7.5" ry="6.5" fill="#ffffff" stroke="${INK}" stroke-width="2.4" />
      <circle cx="103" cy="109" r="3.6" fill="${INK}" />
      <circle cx="139" cy="109" r="3.6" fill="${INK}" />
      <circle cx="104.5" cy="107.2" r="1.3" fill="#ffffff" />
      <circle cx="140.5" cy="107.2" r="1.3" fill="#ffffff" />
      ${lashes}
      <!-- Warm Smile -->
      <path d="M107 146 Q120 158 133 146 Z" fill="#ffffff" stroke="${lipColor}" stroke-width="2.6" stroke-linejoin="round" />
    `;
  }

  if (mood === 'angry') {
    return `
      <!-- Furrowed Brows -->
      <path d="M90 94 L114 102" fill="none" stroke="${browColor}" stroke-width="4.2" stroke-linecap="round" />
      <path d="M150 94 L126 102" fill="none" stroke="${browColor}" stroke-width="4.2" stroke-linecap="round" />
      <!-- Narrowed Eyes -->
      <path d="M94 109 Q102 104 110 109 Q102 115 94 109 Z" fill="#ffffff" stroke="${INK}" stroke-width="2.4" />
      <path d="M130 109 Q138 104 146 109 Q138 115 130 109 Z" fill="#ffffff" stroke="${INK}" stroke-width="2.4" />
      <circle cx="102" cy="109.5" r="3.1" fill="${INK}" />
      <circle cx="138" cy="109.5" r="3.1" fill="${INK}" />
      ${lashes}
      <!-- Stern Frown -->
      <path d="M108 153 Q120 144 132 153" fill="none" stroke="${lipColor}" stroke-width="3.1" stroke-linecap="round" />
      <!-- Comic Anger Mark -->
      <path d="M150 76 L154 81 L159 77 M152 84 L156 80 L160 85" fill="none" stroke="#dc2626" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
    `;
  }

  if (mood === 'shocked') {
    return `
      <!-- High Shocked Brows -->
      <path d="M91 90 Q102 80 113 89" fill="none" stroke="${browColor}" stroke-width="3.6" stroke-linecap="round" />
      <path d="M127 89 Q138 80 149 90" fill="none" stroke="${browColor}" stroke-width="3.6" stroke-linecap="round" />
      <!-- Wide Eyes -->
      <circle cx="102" cy="109" r="8.5" fill="#ffffff" stroke="${INK}" stroke-width="2.6" />
      <circle cx="138" cy="109" r="8.5" fill="#ffffff" stroke="${INK}" stroke-width="2.6" />
      <circle cx="102" cy="109" r="2.6" fill="${INK}" />
      <circle cx="138" cy="109" r="2.6" fill="${INK}" />
      ${lashes}
      <!-- Open Shocked Mouth -->
      <ellipse cx="120" cy="151" rx="8.5" ry="7.5" fill="#7f1d1d" stroke="${INK}" stroke-width="2.6" />
      <path d="M114 147 Q120 145 126 147" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" />
      <!-- Sweat Drop -->
      <path d="M156 84 C156 84 162 93 162 97 A6 6 0 0 1 150 97 C150 93 156 84 156 84 Z"
        fill="#38bdf8" stroke="${INK}" stroke-width="2" />
    `;
  }

  // neutral
  return `
    <path d="M91 97 Q102 93 113 97" fill="none" stroke="${browColor}" stroke-width="3.6" stroke-linecap="round" />
    <path d="M127 97 Q138 93 149 97" fill="none" stroke="${browColor}" stroke-width="3.6" stroke-linecap="round" />
    <ellipse cx="102" cy="109" rx="7.2" ry="6" fill="#ffffff" stroke="${INK}" stroke-width="2.4" />
    <ellipse cx="138" cy="109" rx="7.2" ry="6" fill="#ffffff" stroke="${INK}" stroke-width="2.4" />
    <circle cx="103" cy="109" r="3.4" fill="${INK}" />
    <circle cx="139" cy="109" r="3.4" fill="${INK}" />
    <circle cx="104.5" cy="107.4" r="1.2" fill="#ffffff" />
    <circle cx="140.5" cy="107.4" r="1.2" fill="#ffffff" />
    ${lashes}
    <path d="M109 149 Q120 153 131 148" fill="none" stroke="${lipColor}" stroke-width="2.8" stroke-linecap="round" />
  `;
}

function renderGlasses(a) {
  if (a.glasses === 'none') return '';

  if (a.glasses === 'aviator') {
    return `
      <g>
        <path d="M84 103 Q102 99 116 105 C116 118 106 123 96 122 C86 121 83 113 84 103 Z"
          fill="#3b2618" fill-opacity="0.72" stroke="#d97706" stroke-width="2.8" />
        <path d="M156 103 Q138 99 124 105 C124 118 134 123 144 122 C154 121 157 113 156 103 Z"
          fill="#3b2618" fill-opacity="0.72" stroke="#d97706" stroke-width="2.8" />
        <line x1="115" y1="104" x2="125" y2="104" stroke="#d97706" stroke-width="2.6" />
        <line x1="88" y1="108" x2="96" y2="106" stroke="#ffffff" stroke-width="2" opacity="0.55" stroke-linecap="round" />
        <line x1="130" y1="108" x2="138" y2="106" stroke="#ffffff" stroke-width="2" opacity="0.55" stroke-linecap="round" />
      </g>
    `;
  }

  if (a.glasses === 'tinted') {
    return `
      <g>
        <rect x="84" y="100" width="32" height="19" rx="5" fill="#1e293b" fill-opacity="0.82" stroke="${INK}" stroke-width="2.8" />
        <rect x="124" y="100" width="32" height="19" rx="5" fill="#1e293b" fill-opacity="0.82" stroke="${INK}" stroke-width="2.8" />
        <line x1="116" y1="107" x2="124" y2="107" stroke="${INK}" stroke-width="3" />
        <line x1="89" y1="105" x2="97" y2="105" stroke="#93c5fd" stroke-width="2" opacity="0.55" stroke-linecap="round" />
        <line x1="129" y1="105" x2="137" y2="105" stroke="#93c5fd" stroke-width="2" opacity="0.55" stroke-linecap="round" />
      </g>
    `;
  }

  if (a.glasses === 'catEye') {
    return `
      <g>
        <path d="M83 101 L115 104 C115 117 104 121 94 119 C85 117 83 110 83 101 Z"
          fill="#ffffff" fill-opacity="0.22" stroke="#9f1239" stroke-width="3" stroke-linejoin="round" />
        <path d="M157 101 L125 104 C125 117 136 121 146 119 C155 117 157 110 157 101 Z"
          fill="#ffffff" fill-opacity="0.22" stroke="#9f1239" stroke-width="3" stroke-linejoin="round" />
        <line x1="115" y1="107" x2="125" y2="107" stroke="#9f1239" stroke-width="2.6" />
      </g>
    `;
  }

  if (a.glasses === 'roundGold') {
    return `
      <g>
        <circle cx="102" cy="109" r="12.5" fill="#ffffff" fill-opacity="0.18" stroke="#b45309" stroke-width="2.8" />
        <circle cx="138" cy="109" r="12.5" fill="#ffffff" fill-opacity="0.18" stroke="#b45309" stroke-width="2.8" />
        <line x1="114.5" y1="109" x2="125.5" y2="109" stroke="#b45309" stroke-width="2.6" />
      </g>
    `;
  }

  // classicRect
  return `
    <g>
      <rect x="86" y="100" width="30" height="18" rx="4" fill="#ffffff" fill-opacity="0.18" stroke="#44291a" stroke-width="2.9" />
      <rect x="124" y="100" width="30" height="18" rx="4" fill="#ffffff" fill-opacity="0.18" stroke="#44291a" stroke-width="2.9" />
      <line x1="116" y1="108" x2="124" y2="108" stroke="#44291a" stroke-width="2.9" />
      <line x1="78" y1="107" x2="86" y2="107" stroke="#44291a" stroke-width="2.4" />
      <line x1="154" y1="107" x2="162" y2="107" stroke="#44291a" stroke-width="2.4" />
    </g>
  `;
}

function renderHairAndHeadgear(a) {
  const { fill, hi } = a.hairColor;

  if (a.gender === 'female') {
    const { main, dark, pattern } = a.scarfColor;
    const frontHair = a.hairStyle === 'bangs'
      ? `<path d="M84 88 C94 64 146 64 156 88 C144 82 128 80 120 84 C110 80 96 82 84 88 Z" fill="${fill}" stroke="${INK}" stroke-width="2.5" />`
      : a.hairStyle === 'centerPart'
        ? `<path d="M82 94 C86 64 114 60 120 76 C126 60 154 64 158 94 C146 82 132 76 120 82 C108 76 94 82 82 94 Z" fill="${fill}" stroke="${INK}" stroke-width="2.5" />`
        : `<path d="M82 94 C88 64 146 60 158 90 C142 78 110 74 82 94 Z" fill="${fill}" stroke="${INK}" stroke-width="2.5" />`;

    const shawlDrape = a.scarfStyle === 'scarfClassic'
      ? `
        <path d="M62 114 C64 56 88 38 120 38 C152 38 176 56 178 114 C172 80 152 62 120 62 C88 62 68 80 62 114 Z"
          fill="${main}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round" />
        <path d="M74 156 C86 184 106 196 120 198 C134 196 154 184 166 156 L160 194 C144 214 96 214 80 194 Z"
          fill="${main}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" />
        <path d="M96 188 Q120 200 144 188" fill="none" stroke="${pattern}" stroke-width="2.4" stroke-dasharray="4 4" />
      `
      : `
        <path d="M58 118 C60 54 88 36 120 36 C152 36 180 54 182 118 C174 82 154 64 120 64 C86 64 66 82 58 118 Z"
          fill="${main}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round" />
        <path d="M64 156 C76 192 94 216 112 224 L84 236 C66 218 58 188 64 156 Z"
          fill="${main}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" />
        <path d="M176 156 C168 184 156 204 140 214 L158 226 C176 210 182 184 176 156 Z"
          fill="${dark}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" />
        <path d="M84 52 Q120 42 156 52" fill="none" stroke="${pattern}" stroke-width="2.5" opacity="0.6" stroke-linecap="round" />
      `;

    const beret = a.hat === 'beret'
      ? `<path d="M68 64 C72 34 154 28 176 58 C154 66 94 68 68 64 Z" fill="${a.hatColor.main}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" />`
      : '';

    return `${frontHair}${shawlDrape}${beret}`;
  }

  // Male hair
  let hairSvg = '';
  if (a.hairStyle === 'curly') {
    hairSvg = `
      <path d="M74 106 C66 82 78 52 104 46 C116 38 144 40 156 56 C172 64 172 90 164 106 C158 84 144 74 120 74 C96 74 82 84 74 106 Z"
        fill="${fill}" stroke="${INK}" stroke-width="3.3" stroke-linejoin="round" />
      <path d="M94 58 Q112 50 132 58" fill="none" stroke="${hi}" stroke-width="2.8" stroke-linecap="round" opacity="0.65" />
    `;
  } else if (a.hairStyle === 'shortFade') {
    hairSvg = `
      <path d="M78 102 C76 62 96 48 120 48 C144 48 164 62 162 102 C156 80 144 72 120 72 C96 72 84 80 78 102 Z"
        fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" />
    `;
  } else if (a.hairStyle === 'elderPart') {
    hairSvg = `
      <path d="M77 104 C74 64 96 46 122 46 C148 46 166 64 163 104 C156 84 146 76 132 76 C118 76 106 82 96 78 C86 80 82 90 77 104 Z"
        fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" />
      <path d="M98 58 Q126 52 148 64" fill="none" stroke="${hi}" stroke-width="3" stroke-linecap="round" opacity="0.7" />
    `;
  } else {
    // swept
    hairSvg = `
      <path d="M76 106 C70 64 92 40 124 42 C152 44 170 62 164 106 C158 82 146 72 124 72 C108 72 98 84 88 80 C82 86 80 96 76 106 Z"
        fill="${fill}" stroke="${INK}" stroke-width="3.3" stroke-linejoin="round" />
      <path d="M96 58 Q124 48 150 62" fill="none" stroke="${hi}" stroke-width="3" stroke-linecap="round" opacity="0.6" />
    `;
  }

  let hatSvg = '';
  const hc = a.hatColor;
  if (a.hat === 'baseballCap') {
    hatSvg = `
      <path d="M74 74 C76 42 164 42 166 74 Z" fill="${hc.main}" stroke="${INK}" stroke-width="3.3" stroke-linejoin="round" />
      <path d="M70 74 Q120 64 186 78 Q154 84 70 74 Z" fill="${hc.dark}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" />
      <circle cx="120" cy="46" r="4" fill="${hc.band}" stroke="${INK}" stroke-width="2" />
    `;
  } else if (a.hat === 'flatCap') {
    hatSvg = `
      <path d="M70 76 C74 48 164 44 172 72 C152 80 92 80 70 76 Z" fill="${hc.main}" stroke="${INK}" stroke-width="3.3" stroke-linejoin="round" />
      <path d="M76 76 Q120 70 166 76" fill="none" stroke="${hc.band}" stroke-width="3" />
    `;
  } else if (a.hat === 'fedora') {
    hatSvg = `
      <path d="M84 68 L94 36 Q120 44 146 36 L156 68 Z" fill="${hc.main}" stroke="${INK}" stroke-width="3.3" stroke-linejoin="round" />
      <path d="M86 60 L154 60 L156 68 L84 68 Z" fill="${hc.band}" stroke="${INK}" stroke-width="2.4" />
      <ellipse cx="120" cy="70" rx="58" ry="10" fill="${hc.dark}" stroke="${INK}" stroke-width="3.2" />
    `;
  } else if (a.hat === 'beanie') {
    hatSvg = `
      <path d="M76 78 C76 40 164 40 164 78 Z" fill="${hc.main}" stroke="${INK}" stroke-width="3.3" />
      <rect x="74" y="66" width="92" height="15" rx="6" fill="${hc.dark}" stroke="${INK}" stroke-width="3" />
      <line x1="94" y1="68" x2="94" y2="79" stroke="${hc.band}" stroke-width="2" opacity="0.6" />
      <line x1="120" y1="68" x2="120" y2="79" stroke="${hc.band}" stroke-width="2" opacity="0.6" />
      <line x1="146" y1="68" x2="146" y2="79" stroke="${hc.band}" stroke-width="2" opacity="0.6" />
    `;
  }

  return `${hairSvg}${hatSvg}`;
}

export function renderCharacterSVG(appearance, mood = 'neutral', extraClass = '') {
  if (!appearance) return '';
  return `
    <svg class="char-svg ${extraClass}" viewBox="0 0 240 260" role="img" aria-label="تصویر مشتری">
      ${renderBackScarfOrHair(appearance)}
      ${renderOutfit(appearance)}
      ${renderHeadAndFace(appearance)}
      ${renderFacialHair(appearance)}
      ${renderMoodExpression(appearance, mood)}
      ${renderGlasses(appearance)}
      ${renderHairAndHeadgear(appearance)}
    </svg>
  `;
}
