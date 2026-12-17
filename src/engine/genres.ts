import { CampaignState, GenreId, GenrePack, ItemRarity, ItemRarityMeta } from '../types/game';
import { GENRES_PART_1 } from './genresPart1';
import { GENRES_PART_2 } from './genresPart2';

export const GENRE_PACKS: GenrePack[] = [...GENRES_PART_1, ...GENRES_PART_2];

export const RARITY_META: Record<ItemRarity, ItemRarityMeta> = {
  common: { rarity: 'common', color: '#9CA3AF', label: 'Common' },
  uncommon: { rarity: 'uncommon', color: '#4ADE80', label: 'Uncommon' },
  rare: { rarity: 'rare', color: '#38BDF8', label: 'Rare' },
  epic: { rarity: 'epic', color: '#C084FC', label: 'Epic' },
  mythic: { rarity: 'mythic', color: '#FBBF24', label: 'Mythic' },
};

export function getGenrePack(id: GenreId): GenrePack {
  return GENRE_PACKS.find((g) => g.id === id) ?? GENRE_PACKS[0];
}

export function getEffectiveGenrePack(campaign: CampaignState): GenrePack {
  const base = getGenrePack(campaign.genreId);
  if (campaign.genreId !== 'custom' || !campaign.customGenreConfig) {
    return base;
  }
  const cfg = campaign.customGenreConfig;
  return {
    ...base,
    name: cfg.name || base.name,
    subtitle: cfg.subtitle || base.subtitle,
    currencyName: cfg.currencyName || base.currencyName,
    openingHook: cfg.worldPremise || base.openingHook,
    theme: {
      ...base.theme,
      accent: cfg.accentColor || base.theme.accent,
      accentSoft: `${cfg.accentColor || base.theme.accent}28`,
    },
    resources: base.resources.map((r) =>
      r.key === 'signature'
        ? {
            ...r,
            label: cfg.signatureResourceName || r.label,
            shortLabel: (cfg.signatureResourceName || r.shortLabel).slice(0, 4).toUpperCase(),
            color: cfg.accentColor || r.color,
          }
        : r
    ),
  };
}
