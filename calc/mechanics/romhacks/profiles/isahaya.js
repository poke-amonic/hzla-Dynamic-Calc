"use strict";
exports.__esModule = true;

var helpers_1 = require("../helpers");
var mech_util_1 = require("../../util");

function isCalcingForSwitchIns() {
    return typeof calcingForSwitchIns !== "undefined" && calcingForSwitchIns;
}

var PINCH_TYPES = {
    "Overgrow": "Grass",
    "Blaze": "Fire",
    "Torrent": "Water",
    "Swarm": "Bug"
};

function pinchType(pokemon) {
    for (var ability in PINCH_TYPES) {
        if (pokemon.hasAbility(ability)) {
            return PINCH_TYPES[ability];
        }
    }
    return null;
}

function isIcyWeather(field) {
    return field.hasWeather("Hail", "Snow");
}

var isahayaProfile = (0, helpers_1.makeProfile)({
    id: "pokemon-isahaya",
    gens: [8],
    titleMatchers: [{ includes: "Isahaya" }],
    hooks: {
        // Sun/Rain boost is 1.3x (same as terrains) and Utility Umbrella also protects its own holder's moves.
        weatherMods: [
            function (ctx, rules) {
                return { boost: 5325, hydroSteam: 5325, attackerUmbrellaBlocks: true };
            }
        ],
        criticalHit: [
            function (ctx, isCritical) {
                if (isCritical && ctx.defender.hasAbility("Magma Armor")) {
                    ctx.desc.defenderAbility = ctx.defender.ability;
                    return false;
                }
            }
        ],
        typeEffectiveness: [
            // Corrosion: Poison hits Steel (and Poison) types neutrally instead of resisted/immune.
            function (ctx, effectiveness) {
                var type = ctx.state && ctx.state.effectivenessType;
                if (ctx.attacker && ctx.attacker.hasAbility("Corrosion") &&
                    ctx.move.hasType("Poison") && (type === "Steel" || type === "Poison") &&
                    effectiveness < 1) {
                    return 1;
                }
            }
        ],
        afterMoveType: [
            function (ctx) {
                var move = ctx.move;
                var attacker = ctx.attacker;
                if (attacker.hasAbility("Blitz Boxer") && move.flags.punch && !move.blitzBoxerApplied) {
                    move.blitzBoxerApplied = true;
                    move.priority += 1;
                    ctx.desc.attackerAbility = attacker.ability;
                }
                if (attacker.hasAbility("Spread Fists") && move.flags.punch &&
                    ctx.field.gameType !== "Singles" && (move.target === "normal" || move.target === "any") && move.hits <= 1) {
                    move.target = "allAdjacentFoes";
                    ctx.desc.attackerAbility = attacker.ability;
                }
            }
        ],
        basePowerMods: [
            function (ctx, bpMods) {
                var attacker = ctx.attacker;
                var defender = ctx.defender;
                var move = ctx.move;
                var field = ctx.field;
                var desc = ctx.desc;

                // Pinch abilities: 1.2x always (the extra 1.25x at <= 1/3 HP is in attackMods).
                var boostedType = pinchType(attacker);
                if (boostedType && move.hasType(boostedType)) {
                    bpMods.push(4915);
                    desc.attackerAbility = attacker.ability;
                }
                if ((attacker.hasAbility("Sub-Zero") && move.hasType("Ice")) ||
                    (attacker.hasAbility("Desert Spirit") && move.hasType("Ground")) ||
                    (attacker.hasAbility("Beetle Sumo") && move.hasType("Fighting"))) {
                    bpMods.push(6144);
                    desc.attackerAbility = attacker.ability;
                }
                if ((defender.hasAbility("Sub-Zero") && move.hasType("Ice")) ||
                    (defender.hasAbility("Desert Spirit") && move.hasType("Ground"))) {
                    bpMods.push(2048);
                    desc.defenderAbility = defender.ability;
                }
                // The shared engine already applies 0.5x for Heatproof in gen 8; this hack uses 0.25x.
                if (defender.hasAbility("Heatproof") && move.hasType("Fire")) {
                    bpMods.push(2048);
                    desc.defenderAbility = defender.ability;
                }
                if (field.isWaterSport && move.hasType("Fire")) {
                    bpMods.push(2048);
                    desc.isWaterSport = true;
                }
                if (field.isMudSport && move.hasType("Electric")) {
                    bpMods.push(2048);
                    desc.isMudSport = true;
                }
                // Misty Terrain boosts Fairy moves by half of the other terrains' bonus.
                if (field.hasTerrain("Misty") && move.hasType("Fairy") && (0, mech_util_1.isGrounded)(attacker, field)) {
                    bpMods.push(4710);
                    desc.terrain = field.terrain;
                }
                return bpMods;
            }
        ],
        attackMods: [
            function (ctx, atMods) {
                var attacker = ctx.attacker;
                var defender = ctx.defender;
                var move = ctx.move;
                var field = ctx.field;
                var desc = ctx.desc;

                // The shared engine gives pinch abilities 1.5x Atk at <= 1/3 HP; the hack uses 1.25x there.
                var boostedType = pinchType(attacker);
                var flowerGiftApplied = field.attackerSide.isFlowerGift &&
                    field.hasWeather("Sun", "Harsh Sunshine") && move.category === "Physical";
                if (boostedType && move.hasType(boostedType) && !flowerGiftApplied &&
                    attacker.curHP() <= attacker.maxHP() / 3) {
                    atMods.push(3413);
                }
                // The shared engine gives Water Bubble 2x; the hack uses 1.5x.
                if (attacker.hasAbility("Water Bubble") && move.hasType("Water")) {
                    atMods.push(3072);
                }
                // The shared engine already halves Water for Water Compaction; the hack adds another 0.5x.
                if (defender.hasAbility("Water Compaction") && move.hasType("Water")) {
                    atMods.push(2048);
                    desc.defenderAbility = defender.ability;
                }
                if (defender.hasAbility("Immunity") && move.hasType("Poison")) {
                    atMods.push(2048);
                    desc.defenderAbility = defender.ability;
                }
                if (attacker.hasAbility("White Out") && isIcyWeather(field)) {
                    atMods.push(5461);
                    desc.attackerAbility = attacker.ability;
                    desc.weather = field.weather;
                }
                if (attacker.hasAbility("Abundance") && move.category === "Physical" &&
                    field.hasTerrain("Grassy")) {
                    atMods.push(5461);
                    desc.attackerAbility = attacker.ability;
                    desc.terrain = field.terrain;
                }
                // The shared engine gives every Pikachu form 2x from Light Ball; the hack gives
                // Pikachu/Pikachu-Original/Pichu 2x and Raichu and other Pikachu forms 1.5x.
                if (attacker.hasItem("Light Ball") && !move.isZ) {
                    var lightBallName = attacker.name || "";
                    if (lightBallName.indexOf("Pikachu") !== -1) {
                        if (lightBallName !== "Pikachu" && lightBallName !== "Pikachu-Original") {
                            atMods.push(3072);
                        }
                    } else if (lightBallName.indexOf("Pichu") === 0) {
                        atMods.push(8192);
                        desc.attackerItem = attacker.item;
                    } else if (lightBallName.indexOf("Raichu") === 0) {
                        atMods.push(6144);
                        desc.attackerItem = attacker.item;
                    }
                }
                return atMods;
            }
        ],
        defenseMods: [
            // Hail gives Ice types the same physical Defense boost as Snow (the shared engine only handles Snow).
            function (ctx, dfMods) {
                if (ctx.field.hasWeather("Hail") && ctx.defender.hasType("Ice") && ctx.state.hitsPhysical) {
                    dfMods.push(6144);
                    ctx.desc.weather = ctx.field.weather;
                }
                return dfMods;
            }
        ],
        finalMods: [
            // Enigma Berry weakens 4x super effective hits (any type) to 3x.
            function (ctx, finalMods) {
                var defender = ctx.defender;
                if (!defender.hasItem("Enigma Berry") || isCalcingForSwitchIns()) {
                    return finalMods;
                }
                if (ctx.state.typeEffectiveness >= 4 && (ctx.state.hitCount || 0) === 0 &&
                    !ctx.attacker.hasAbility("Unnerve", "As One (Glastrier)", "As One (Spectrier)")) {
                    finalMods.push(defender.hasAbility("Ripen") ? 2048 : 3072);
                    ctx.desc.defenderItem = defender.item;
                }
                return finalMods;
            }
        ]
    }
});
exports.isahayaProfile = isahayaProfile;
