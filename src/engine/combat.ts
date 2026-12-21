import {
  ActiveCombat,
  CampaignState,
  CombatEnemy,
  DiscoveryEventBadge,
  GenrePack,
  PlayerCharacter,
} from '../types/game';
import { clamp, makeId, pickRandom, randInt } from '../utils/id';
import { getEffectiveStat, statToModifier } from './dice';
import { addItemToInventory } from './crafting';
import { applyDndXpAndLevelUp } from './progression';
import { CYBERMUD_START_VNUM, getCyberMudRoom } from './cyberMudWorld';
import { DBZ_MUD_START_VNUM, getMudRoom } from './dbzMudWorld';
import { getLuminariRoom, LUMINARI_START_VNUM } from './luminariMudWorld';
import {
  getCyberpunkCombatBonus,
  getDbzCombatBonus,
  getSuperheroCombatBonus,
  getZoidsCasCombatBonus,
  onCombatDefeatModuleHook,
  onCombatVictoryModuleHook,
} from './genreModules';

export function getWeaponDamage(character: PlayerCharacter): number {
  const weapon = character.inventory.find((i) => i.equipped && i.slot === 'weapon');
  return 4 + (weapon?.damageBonus ?? 0);
}

export function getArmorRating(character: PlayerCharacter): number {
  let armor = 0;
  for (const item of character.inventory) {
    if (item.equipped && item.armorBonus) armor += item.armorBonus;
  }
  return armor;
}

function matchMobByQuery<T extends { name: string; roomLine: string }>(
  mobs: T[],
  query?: string
): T | null {
  if (mobs.length === 0) return null;
  if (!query) return mobs[0];
  const q = query.toLowerCase();
  const syn = q
    .replace(/\binstructor\b/g, 'teacher master')
    .replace(/\bsensei\b/g, 'teacher master')
    .replace(/\btrainer\b/g, 'teacher master');
  const words = syn.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !['fight', 'attack', 'spar', 'kill', 'challenge', 'the', 'with'].includes(w));
  if (words.length > 0) {
    const scored = mobs
      .map((m) => {
        const nameLow = m.name.toLowerCase();
        const lineLow = m.roomLine.toLowerCase();
        const score = words.reduce(
          (s, w) => s + (nameLow.includes(w) ? 3 : lineLow.includes(w) ? 1 : 0),
          0
        );
        return { m, score };
      })
      .sort((a, b) => b.score - a.score);
    if (scored[0].score > 0) return scored[0].m;
  }
  return mobs[0];
}

export function spawnCombatEncounter(
  campaign: CampaignState,
  genre: GenrePack,
  locationId: string,
  preferredTargetText?: string
): ActiveCombat {
  const loc = campaign.locations.find((l) => l.id === locationId) ?? campaign.locations[0];

  // 1-FOR-1 MUD EXACT-MOB ENCOUNTERS (NEVER pick a random Saibamen/mob when real MUD mobs are in the room!)
  if (campaign.genreId === 'dbz_mud' && campaign.dbzState) {
    const room = getMudRoom(campaign.dbzState.currentVnum ?? DBZ_MUD_START_VNUM);
    const nonShop = room.mobs.filter((m) => !m.isShopkeeper);
    const picked = matchMobByQuery(nonShop.length ? nonShop : room.mobs, preferredTargetText);
    if (picked) {
      const plFactor = Math.max(1, Math.log10(Math.max(10, picked.pl)));
      const maxHp = Math.round(24 + plFactor * 16 + (campaign.character.level - 1) * 8);
      const atk = Math.round(5 + plFactor * 2.5 + (campaign.character.level - 1) * 1.5);
      const enemy: CombatEnemy = {
        id: makeId('foe'),
        templateId: `dbz_mob_${picked.vnum}`,
        name: `${picked.name} (PL ${picked.pl.toLocaleString()})`,
        hp: maxHp,
        maxHp,
        attack: atk,
        defense: Math.round(2 + plFactor),
        intent: 'Martial Arts Combo',
        abilities: ['Martial Arts Combo', 'Ki Blast', 'Guard Break'],
        xpReward: Math.round(35 + plFactor * 18),
        currencyReward: Math.round(60 + plFactor * 45),
        lootTable: ['Senzu Bean', 'Weighted Wristbands'],
      };
      return {
        id: makeId('cmb'),
        round: 1,
        enemies: [enemy],
        playerDefending: false,
        log: [`Combat erupts in ${room.name} (#${room.vnum})! You square off against **${enemy.name}** (${enemy.hp} HP)!`],
        locationId,
      };
    }
  }

  if (campaign.genreId === 'dark_fantasy' && campaign.fantasyState) {
    const room = getLuminariRoom(campaign.fantasyState.currentVnum ?? LUMINARI_START_VNUM);
    const nonShop = room.mobs.filter((m) => !m.isShopkeeper);
    const picked = matchMobByQuery(nonShop.length ? nonShop : room.mobs, preferredTargetText);
    if (picked) {
      const maxHp = Math.round(18 + picked.level * 5);
      const enemy: CombatEnemy = {
        id: makeId('foe'),
        templateId: `lum_mob_${picked.vnum}`,
        name: `${picked.name} (Lv.${picked.level})`,
        hp: maxHp,
        maxHp,
        attack: Math.round(4 + picked.level * 1.1),
        defense: Math.round(1 + picked.level * 0.4),
        intent: 'Weapon Strike',
        abilities: ['Weapon Strike', 'Power Attack', 'Guard'],
        xpReward: Math.round(25 + picked.level * 12),
        currencyReward: Math.round(15 + picked.level * 8),
        lootTable: ['Healing Potion'],
      };
      return {
        id: makeId('cmb'),
        round: 1,
        enemies: [enemy],
        playerDefending: false,
        log: [`Combat erupts in ${room.name} (#${room.vnum})! **${enemy.name}** (${enemy.hp} HP) engages you!`],
        locationId,
      };
    }
  }

  if (campaign.genreId === 'cyberpunk' && campaign.cyberpunkState) {
    const room = getCyberMudRoom(campaign.cyberpunkState.currentVnum ?? CYBERMUD_START_VNUM);
    const nonShop = room.mobs.filter((m) => !m.isShopkeeper);
    const picked = matchMobByQuery(nonShop.length ? nonShop : room.mobs, preferredTargetText);
    if (picked) {
      const maxHp = Math.max(22, Math.round(picked.hp * 0.45));
      const enemy: CombatEnemy = {
        id: makeId('foe'),
        templateId: `cyber_mob_${picked.vnum}`,
        name: picked.name,
        hp: maxHp,
        maxHp,
        attack: Math.round(6 + (campaign.character.level - 1) * 1.4),
        defense: 3,
        intent: 'Street Brawl',
        abilities: ['Street Brawl', 'Pistol Shot', 'Suppressive Fire'],
        xpReward: 40,
        currencyReward: 85,
        lootTable: ['Med-Gel Patch'],
      };
      return {
        id: makeId('cmb'),
        round: 1,
        enemies: [enemy],
        playerDefending: false,
        log: [`Combat erupts in ${room.name} (#${room.vnum})! **${enemy.name}** (${enemy.hp} HP) squares up!`],
        locationId,
      };
    }
  }

  const eligible = genre.discovery.enemies.filter((e) => e.tier <= Math.max(1, loc.danger));
  const pool = eligible.length > 0 ? eligible : genre.discovery.enemies;
  const count = loc.danger >= 4 && Math.random() < 0.5 ? 2 : 1;

  const enemies: CombatEnemy[] = [];
  for (let i = 0; i < count; i++) {
    const tpl = pickRandom(pool);
    const scale = 1 + (campaign.character.level - 1) * 0.18;
    const maxHp = Math.round(tpl.maxHp * scale);
    enemies.push({
      id: makeId('foe'),
      templateId: tpl.id,
      name: count > 1 ? `${tpl.name} ${i + 1}` : tpl.name,
      hp: maxHp,
      maxHp,
      attack: Math.round(tpl.attack * scale),
      defense: tpl.defense,
      intent: pickRandom(tpl.abilities),
      abilities: tpl.abilities,
      xpReward: tpl.xpReward,
      currencyReward: tpl.currencyReward,
      lootTable: tpl.lootTable,
    });
  }

  return {
    id: makeId('cmb'),
    round: 1,
    enemies,
    playerDefending: false,
    log: [
      `Combat erupts at ${loc.name}! ${enemies.map((e) => `${e.name} (${e.hp} HP)`).join(' & ')} block your path.`,
    ],
    locationId,
  };
}

export function applyXpAndLevelUp(
  character: PlayerCharacter,
  xpGain: number,
  genre: GenrePack
): { leveledUp: boolean; newLevel: number; unlockedSubclassPrompt: boolean; gainedStatPoints: number } {
  const res = applyDndXpAndLevelUp(character, xpGain, genre);
  return {
    leveledUp: res.leveledUp,
    newLevel: res.newLevel,
    unlockedSubclassPrompt: res.unlockedSubclassPrompt,
    gainedStatPoints: res.gainedStatPoints,
  };
}

export type CombatActionType = 'attack' | 'power_skill' | 'defend' | 'parley' | 'flee';

export function resolveCombatTurn(
  campaign: CampaignState,
  genre: GenrePack,
  action: CombatActionType,
  targetEnemyId?: string
): {
  campaign: CampaignState;
  ended: boolean;
  victory: boolean;
  summary: string;
  badges: DiscoveryEventBadge[];
} {
  const next: CampaignState = JSON.parse(JSON.stringify(campaign));
  const combat = next.activeCombat;
  if (!combat) {
    return { campaign: next, ended: true, victory: false, summary: 'No active combat.', badges: [] };
  }

  const badges: DiscoveryEventBadge[] = [];
  const char = next.character;
  combat.playerDefending = false;

  const target =
    combat.enemies.find((e) => e.id === targetEnemyId && e.hp > 0) ??
    combat.enemies.find((e) => e.hp > 0);

  if (!target) {
    next.activeCombat = null;
    return { campaign: next, ended: true, victory: true, summary: 'All foes defeated.', badges };
  }

  const primaryStatKey = genre.stats[0].key;
  const socialStatKey = genre.stats[4]?.key ?? genre.stats[0].key;
  const agilityStatKey = genre.stats[1]?.key ?? genre.stats[0].key;
  const atkMod = statToModifier(getEffectiveStat(char, primaryStatKey));
  const dbzBonus = getDbzCombatBonus(next);
  const zoidsBonus = getZoidsCasCombatBonus(next);
  const cpBonus = getCyberpunkCombatBonus(next);
  const shBonus = getSuperheroCombatBonus(next);
  const moduleDmgBonus = dbzBonus.damageBonus + zoidsBonus.damageBonus + cpBonus.damageBonus + shBonus.damageBonus;
  const moduleArmBonus = dbzBonus.armorBonus + zoidsBonus.armorBonus + cpBonus.armorBonus + shBonus.armorBonus;

  // Player action
  if (action === 'attack') {
    const rawRoll = randInt(1, 20);
    const roll = rawRoll + atkMod;
    if (roll >= 8 + target.defense || rawRoll === 20) {
      const dmg = Math.max(
        2,
        getWeaponDamage(char) + moduleDmgBonus + randInt(1, 6) + Math.max(0, atkMod) - Math.floor(target.defense / 2)
      );
      target.hp = Math.max(0, target.hp - dmg);
      if (next.genreId === 'zoids' && rawRoll === 20 && target.defense > 0) {
        target.defense = Math.max(0, target.defense - 1);
        combat.log.push(`CRITICAL HIT! Shattered 1 Armor on ${target.name} and dealt ${dmg} damage! (${target.hp}/${target.maxHp} HP)`);
      } else if (next.genreId === 'cyberpunk' && rawRoll === 20) {
        const critDmg = dmg + 5;
        target.hp = Math.max(0, target.hp - 5);
        target.stunnedTurns = 1;
        combat.log.push(`CRITICAL INJURY! +5 bonus damage (${critDmg} total) and staggered ${target.name}! (${target.hp}/${target.maxHp} HP)`);
      } else {
        combat.log.push(`You strike ${target.name} for ${dmg} damage! (${target.hp}/${target.maxHp} HP)`);
      }
    } else {
      combat.log.push(`Your strike against ${target.name} glances off their guard.`);
    }
  } else if (action === 'power_skill') {
    const cost = 8;
    if (char.energy < cost) {
      combat.log.push(`Not enough ${genre.resources[1].label} (${cost} needed) — you fall back to a quick strike!`);
      const dmg = Math.max(2, getWeaponDamage(char) + moduleDmgBonus + randInt(1, 4));
      target.hp = Math.max(0, target.hp - dmg);
      combat.log.push(`Quick strike hits ${target.name} for ${dmg} damage.`);
    } else {
      char.energy -= cost;
      const dmg = Math.max(
        5,
        Math.round((getWeaponDamage(char) + moduleDmgBonus + randInt(4, 10) + Math.max(0, atkMod)) * 1.4)
      );
      target.hp = Math.max(0, target.hp - dmg);
      target.stunnedTurns = 1;
      combat.log.push(`Signature Technique! You unleash a devastating blow on ${target.name} for ${dmg} damage and STUN them!`);
    }
  } else if (action === 'defend') {
    combat.playerDefending = true;
    char.energy = clamp(char.energy + 6, 0, char.maxEnergy);
    combat.log.push(`You brace defensively (+5 Armor this round, +6 ${genre.resources[1].shortLabel}).`);
  } else if (action === 'parley') {
    const socMod = statToModifier(getEffectiveStat(char, socialStatKey));
    const roll = randInt(1, 20) + socMod;
    if (roll >= 15) {
      next.activeCombat = null;
      const summary = `Through sheer nerve and sharp talk (rolled ${roll}), you talk ${target.name} down and end the fight without spilling more blood!`;
      return { campaign: next, ended: true, victory: true, summary, badges: [{ type: 'reputation', label: 'Parleyed Out of Combat' }] };
    } else {
      combat.log.push(`Your attempt to parley fails (rolled ${roll}) — ${target.name} laughs and presses the attack!`);
    }
  } else if (action === 'flee') {
    const agiMod = statToModifier(getEffectiveStat(char, agilityStatKey));
    const roll = randInt(1, 20) + agiMod;
    if (roll >= 11) {
      next.activeCombat = null;
      return {
        campaign: next,
        ended: true,
        victory: false,
        summary: `You slip away from the fight (rolled ${roll}) and catch your breath out of sight.`,
        badges: [{ type: 'combat', label: 'Escaped Combat' }],
      };
    } else {
      combat.log.push(`Escape blocked (rolled ${roll})! The enemy cuts off your exit.`);
    }
  }

  // Check if all enemies defeated
  const aliveEnemies = combat.enemies.filter((e) => e.hp > 0);
  if (aliveEnemies.length === 0) {
    let totalXp = 0;
    let totalCurrency = 0;
    const droppedItems: string[] = [];

    for (const foe of combat.enemies) {
      totalXp += foe.xpReward;
      totalCurrency += foe.currencyReward;
      if (foe.lootTable.length > 0 && Math.random() < 0.75) {
        const lootName = pickRandom(foe.lootTable);
        const tpl = genre.discovery.lootTemplates.find((l) => l.name === lootName);
        if (tpl) {
          addItemToInventory(char, tpl, 1);
          droppedItems.push(tpl.name);
          badges.push({ type: 'item', label: `Loot: ${tpl.name}` });
        }
      }
    }

    char.currency += totalCurrency;
    const lvl = applyXpAndLevelUp(char, totalXp, genre);
    if (lvl.leveledUp) {
      badges.push({ type: 'level_up', label: `Level Up! Lv.${lvl.newLevel}` });
    }
    const moduleVictoryNote = onCombatVictoryModuleHook(next);
    if (moduleVictoryNote) {
      badges.push({ type: 'level_up', label: next.genreId === 'dbz_mud' ? 'Zenkai PL Surge!' : 'Commission Win!' });
    }
    badges.push({ type: 'combat', label: `Victory (+${totalXp} XP, +${totalCurrency} ${genre.currencyName})` });

    next.activeCombat = null;
    const summary = `Victory! You defeated ${combat.enemies.map((e) => e.name).join(' & ')}. Gained ${totalXp} XP and ${totalCurrency} ${genre.currencyName}${droppedItems.length ? `, looting ${droppedItems.join(', ')}` : ''}.${lvl.leveledUp ? ` You reached Level ${lvl.newLevel}!` : ''}${moduleVictoryNote ? `\n\n${moduleVictoryNote}` : ''}`;
    return { campaign: next, ended: true, victory: true, summary, badges };
  }

  // Enemy turns
  const armor = getArmorRating(char) + moduleArmBonus + (combat.playerDefending ? 5 : 0);
  for (const foe of aliveEnemies) {
    if (foe.stunnedTurns && foe.stunnedTurns > 0) {
      foe.stunnedTurns -= 1;
      combat.log.push(`${foe.name} is stunned and recovers its footing!`);
    } else {
      const raw = foe.attack + randInt(1, 5);
      const dmg = Math.max(1, raw - armor);
      char.vitality = Math.max(0, char.vitality - dmg);
      if (next.genreId === 'cyberpunk' && next.cyberpunkState && dmg >= 3 && next.cyberpunkState.armorSp > 0) {
        next.cyberpunkState.armorSp = Math.max(0, next.cyberpunkState.armorSp - 1);
        combat.log.push(`${foe.name} uses ${foe.intent} for ${dmg} damage — Armor SP ablated to ${next.cyberpunkState.armorSp}! (${char.vitality}/${char.maxVitality} HP)`);
      } else if (next.genreId === 'superhero' && next.superheroState && dmg >= 4) {
        next.superheroState.bruises += 1;
        combat.log.push(`${foe.name} uses ${foe.intent} for ${dmg} damage — Toughness Bruise (-${next.superheroState.bruises})! (${char.vitality}/${char.maxVitality} TGH)`);
      } else {
        combat.log.push(`${foe.name} uses ${foe.intent} for ${dmg} damage! (${char.vitality}/${char.maxVitality} HP)`);
      }
    }
    foe.intent = pickRandom(foe.abilities);
  }

  // Zoids RPG Rule (p. 13): System Freeze check when Zoid HP drops below 5
  if (next.genreId === 'zoids' && next.zoidsState && char.vitality > 0 && char.vitality < 5 && !next.zoidsState.systemFrozen) {
    const freezeRoll = randInt(1, 4);
    if (freezeRoll <= 3) {
      next.zoidsState.systemFrozen = true;
      combat.log.push(`SYSTEM FREEZE! (1d4 rolled ${freezeRoll}) — Your Zoid’s combat systems lock up under critical damage!`);
    } else {
      combat.log.push(`Zoid Core holds steady! (1d4 rolled 4 — resisted System Freeze!)`);
    }
  }

  combat.round += 1;
  if (combat.log.length > 14) {
    combat.log = combat.log.slice(-14);
  }

  // Player defeat (non-permanent: knocked out & dragged to safety with penalty)
  if (char.vitality <= 0) {
    char.vitality = Math.max(6, Math.round(char.maxVitality * 0.25));
    const lostCurrency = Math.min(char.currency, Math.round(char.currency * 0.2));
    char.currency -= lostCurrency;
    next.activeCombat = null;
    const defeatNote = onCombatDefeatModuleHook(next);
    const summary = `You fall battered and bleeding! You wake later nursing your wounds (${char.vitality}/${char.maxVitality} HP)${lostCurrency > 0 ? `, missing ${lostCurrency} ${genre.currencyName}` : ''}.${defeatNote ? `\n\n${defeatNote}` : ''}`;
    return {
      campaign: next,
      ended: true,
      victory: false,
      summary,
      badges: [{ type: 'combat', label: 'Defeated — Escaped Barely Alive' }],
    };
  }

  return { campaign: next, ended: false, victory: false, summary: '', badges };
}
