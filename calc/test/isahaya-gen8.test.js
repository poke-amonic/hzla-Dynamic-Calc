"use strict";

if (typeof global.settings === "undefined") {
    global.settings = { type_chart: 6, typeChart: 6 };
}

var helper_1 = require("./helper");
var types_1 = require("../data/types");

var TITLE = "Pokemon Isahaya";

function withGlobals(title, fn) {
    var prev = {
        TITLE: global.TITLE,
        settings: global.settings,
        gameGen: global.gameGen,
        typeChart: global.typeChart,
        calcingForSwitchIns: global.calcingForSwitchIns,
        pokedex: global.pokedex
    };
    global.TITLE = title;
    global.settings = {
        type_chart: 6,
        typeChart: 6,
        damageGen: 8,
        critGen: 6,
        switchIn: 0,
        noSwitch: true,
        challengeMode: false
    };
    global.gameGen = 8;
    global.typeChart = types_1.TYPE_CHART[6];
    global.calcingForSwitchIns = false;
    global.pokedex = {};
    try {
        return fn();
    }
    finally {
        global.TITLE = prev.TITLE;
        global.settings = prev.settings;
        global.gameGen = prev.gameGen;
        global.typeChart = prev.typeChart;
        global.calcingForSwitchIns = prev.calcingForSwitchIns;
        global.pokedex = prev.pokedex;
    }
}

function expectRatio(result, baseline, expected, tol) {
    if (tol === void 0) { tol = 0.03; }
    var r = result.range();
    var b = baseline.range();
    expect(Math.abs(r[0] / b[0] - expected)).toBeLessThanOrEqual(tol);
    expect(Math.abs(r[1] / b[1] - expected)).toBeLessThanOrEqual(tol);
}

describe("Pokemon Isahaya gen8 ability mechanics", function () {
    (0, helper_1.inGen)(8, function (_a) {
        var calculate = _a.calculate, Pokemon = _a.Pokemon, Move = _a.Move, Field = _a.Field;

        function calc(opts) {
            return withGlobals(opts.title || TITLE, function () {
                var attacker = Pokemon(opts.attacker || "Mew", Object.assign({ ability: "No Ability", item: "", level: 100, nature: "Serious" }, opts.attackerOpts || {}));
                var defender = Pokemon(opts.defender || "Mew", Object.assign({ ability: "No Ability", item: "", level: 100, nature: "Serious" }, opts.defenderOpts || {}));
                return calculate(attacker, defender, Move(opts.move, opts.moveOpts || {}), Field(opts.field || {}));
            });
        }

        function ratio(base, mod, expected, tol) {
            expectRatio(calc(mod), calc(base), expected, tol);
        }

        test("Torrent boosts Water moves 1.2x at full HP", function () {
            ratio(
                { attacker: "Blastoise", move: "Surf" },
                { attacker: "Blastoise", move: "Surf", attackerOpts: { ability: "Torrent" } },
                1.2
            );
        });

        test("Torrent boosts Water moves 1.5x at or below 1/3 HP", function () {
            ratio(
                { attacker: "Blastoise", move: "Surf", attackerOpts: { curHP: 1 } },
                { attacker: "Blastoise", move: "Surf", attackerOpts: { ability: "Torrent", curHP: 1 } },
                1.5
            );
        });

        test("Heatproof reduces Fire damage to 0.25x", function () {
            ratio(
                { move: "Flamethrower" },
                { move: "Flamethrower", defenderOpts: { ability: "Heatproof" } },
                0.25
            );
        });

        test("Water Bubble boosts Water moves 1.5x", function () {
            ratio(
                { move: "Surf" },
                { move: "Surf", attackerOpts: { ability: "Water Bubble" } },
                1.5
            );
        });

        test("Water Compaction reduces Water damage to 0.5x", function () {
            ratio(
                { move: "Surf" },
                { move: "Surf", defenderOpts: { ability: "Water Compaction" } },
                0.5
            );
        });

        test("Immunity halves Poison damage", function () {
            ratio(
                { move: "Sludge Bomb" },
                { move: "Sludge Bomb", defenderOpts: { ability: "Immunity" } },
                0.5
            );
        });

        test("Corrosion lets Poison hit Steel types", function () {
            var plain = calc({ move: "Sludge Bomb", defender: "Skarmory" });
            var corrosive = calc({ move: "Sludge Bomb", defender: "Skarmory", attackerOpts: { ability: "Corrosion" } });
            expect(plain.range()[1]).toBe(0);
            expect(corrosive.range()[1]).toBeGreaterThan(0);
        });

        test("Sub-Zero boosts own Ice moves and halves incoming Ice moves", function () {
            ratio(
                { move: "Ice Beam" },
                { move: "Ice Beam", attackerOpts: { ability: "Sub-Zero" } },
                1.5
            );
            ratio(
                { move: "Ice Beam" },
                { move: "Ice Beam", defenderOpts: { ability: "Sub-Zero" } },
                0.5
            );
        });

        test("Desert Spirit boosts own Ground moves and halves incoming Ground moves", function () {
            ratio(
                { move: "Earth Power" },
                { move: "Earth Power", attackerOpts: { ability: "Desert Spirit" } },
                1.5
            );
            ratio(
                { move: "Earth Power" },
                { move: "Earth Power", defenderOpts: { ability: "Desert Spirit" } },
                0.5
            );
        });

        test("Beetle Sumo boosts Fighting moves 1.5x", function () {
            ratio(
                { move: "Close Combat" },
                { move: "Close Combat", attackerOpts: { ability: "Beetle Sumo" } },
                1.5
            );
        });

        test("White Out boosts both attack stats in Hail/Snow", function () {
            ["Giga Impact", "Hyper Beam"].forEach(function (move) {
                ratio(
                    { move: move, field: { weather: "Hail" } },
                    { move: move, attackerOpts: { ability: "White Out" }, field: { weather: "Hail" } },
                    4 / 3
                );
            });
        });

        test("Abundance boosts Attack in Grassy Terrain only", function () {
            ratio(
                { move: "Giga Impact", field: { terrain: "Grassy" } },
                { move: "Giga Impact", attackerOpts: { ability: "Abundance" }, field: { terrain: "Grassy" } },
                4 / 3
            );
            ratio(
                { move: "Hyper Beam", field: { terrain: "Grassy" } },
                { move: "Hyper Beam", attackerOpts: { ability: "Abundance" }, field: { terrain: "Grassy" } },
                1
            );
        });

        test("Water Sport weakens Fire and Mud Sport weakens Electric by 67%", function () {
            ratio(
                { move: "Flamethrower" },
                { move: "Flamethrower", field: { isWaterSport: true } },
                0.33
            );
            ratio(
                { move: "Thunderbolt" },
                { move: "Thunderbolt", field: { isMudSport: true } },
                0.33
            );
        });

        test("Damp weakens Fire and Muddy weakens Electric by 50%", function () {
            ratio(
                { move: "Flamethrower" },
                { move: "Flamethrower", field: { isDamp: true } },
                0.5
            );
            ratio(
                { move: "Thunderbolt" },
                { move: "Thunderbolt", field: { isMuddy: true } },
                0.5
            );
        });

        test("Fire Mane boosts Fire moves 1.5x", function () {
            ratio(
                { move: "Flamethrower" },
                { move: "Flamethrower", attackerOpts: { ability: "Fire Mane" } },
                1.5
            );
        });

        test("Aura Guard halves contact damage only", function () {
            ratio(
                { move: "Giga Impact" },
                { move: "Giga Impact", defenderOpts: { ability: "Aura Guard" } },
                0.5
            );
            ratio(
                { move: "Hyper Beam" },
                { move: "Hyper Beam", defenderOpts: { ability: "Aura Guard" } },
                1
            );
        });

        test("Wonder Room swaps the defensive stat used", function () {
            ratio(
                { move: "Tackle", defender: "Snorlax" },
                { move: "Tackle", defender: "Snorlax", field: { isWonderRoom: true } },
                166 / 256,
                0.05
            );
            ratio(
                { move: "Swift", defender: "Snorlax" },
                { move: "Swift", defender: "Snorlax", field: { isWonderRoom: true } },
                256 / 166,
                0.1
            );
        });

        test("Dragonize turns Normal moves into boosted Dragon moves", function () {
            ratio(
                { move: "Tackle", defender: "Snorlax" },
                { move: "Tackle", defender: "Snorlax", attackerOpts: { ability: "Dragonize" } },
                1.2,
                0.04
            );
        });

        test("Mega Sol makes the user's moves act as if Sun is up", function () {
            ratio(
                { move: "Flamethrower" },
                { move: "Flamethrower", attackerOpts: { ability: "Mega Sol" } },
                1.3
            );
            ratio(
                { move: "Weather Ball" },
                { move: "Weather Ball", attackerOpts: { ability: "Mega Sol" } },
                2.6,
                0.1
            );
        });

        test("Eelevate grants Ground immunity", function () {
            var r = calc({ move: "Earthquake", defenderOpts: { ability: "Eelevate" } });
            expect(r.range()[1]).toBe(0);
        });

        test("Special Order raises Sp. Atk by one stage", function () {
            ratio(
                { move: "Hyper Voice" },
                { move: "Hyper Voice", attackerOpts: { ability: "Special Order", abilityOn: true } },
                1.5
            );
        });

        test("Big Root boosts draining move damage by 10%", function () {
            ratio(
                { move: "Giga Drain" },
                { move: "Giga Drain", attackerOpts: { item: "Big Root" } },
                1.1
            );
        });

        test("Eviolite applies to the listed fully-evolved species", function () {
            ["Phione", "Pikachu-Libre", "Type: Null", "Kubfu", "Basculin-Blue-Striped"].forEach(function (name) {
                ratio(
                    { move: "Tackle", defender: name },
                    { move: "Tackle", defender: name, defenderOpts: { item: "Eviolite" } },
                    1 / 1.5,
                    0.04
                );
            });
        });

        test("Behemoth Blade deals 1.5x to Mega forms", function () {
            ratio(
                { move: "Behemoth Blade", defender: "Venusaur-Mega", title: "Pokemon Emerald" },
                { move: "Behemoth Blade", defender: "Venusaur-Mega" },
                1.5,
                0.05
            );
        });

        test("Steel Roller doubles with terrain", function () {
            ratio(
                { move: "Steel Roller" },
                { move: "Steel Roller", field: { terrain: "Grassy" } },
                2,
                0.06
            );
        });

        test("Magma Armor blocks critical hits", function () {
            var crit = calc({ move: "Giga Impact", moveOpts: { isCrit: true } });
            var blocked = calc({ move: "Giga Impact", moveOpts: { isCrit: true }, defenderOpts: { ability: "Magma Armor" } });
            var normal = calc({ move: "Giga Impact" });
            expectRatio(blocked, normal, 1, 0.01);
            expectRatio(crit, normal, 1.5, 0.03);
        });

        test("Time Traveler and Speed Force block priority moves", function () {
            ["Time Traveler", "Speed Force"].forEach(function (ability) {
                var blocked = calc({ move: "Quick Attack", defenderOpts: { ability: ability } });
                expect(blocked.range()[1]).toBe(0);
            });
        });

        test("Blitz Boxer gives punching moves priority", function () {
            var plain = calc({ move: "Drain Punch", defenderOpts: { ability: "Time Traveler" } });
            var boxer = calc({ move: "Drain Punch", attackerOpts: { ability: "Blitz Boxer" }, defenderOpts: { ability: "Time Traveler" } });
            expect(plain.range()[1]).toBeGreaterThan(0);
            expect(boxer.range()[1]).toBe(0);
        });

        test("Spread Fists applies spread reduction to punching moves in doubles", function () {
            ratio(
                { move: "Drain Punch", field: { gameType: "Doubles" } },
                { move: "Drain Punch", attackerOpts: { ability: "Spread Fists" }, field: { gameType: "Doubles" } },
                0.75
            );
        });

        test("Sun and Rain boost/weaken Fire and Water by 1.3x/0.5x", function () {
            ratio({ move: "Flamethrower" }, { move: "Flamethrower", field: { weather: "Sun" } }, 1.3);
            ratio({ move: "Surf" }, { move: "Surf", field: { weather: "Rain" } }, 1.3);
            ratio({ move: "Surf" }, { move: "Surf", field: { weather: "Sun" } }, 0.5);
            ratio({ move: "Flamethrower" }, { move: "Flamethrower", field: { weather: "Rain" } }, 0.5);
        });

        test("Utility Umbrella removes weather modifiers on either side", function () {
            ratio({ move: "Flamethrower" }, { move: "Flamethrower", field: { weather: "Sun" }, defenderOpts: { item: "Utility Umbrella" } }, 1);
            ratio({ move: "Flamethrower" }, { move: "Flamethrower", field: { weather: "Rain" }, attackerOpts: { item: "Utility Umbrella" } }, 1);
            ratio({ move: "Surf" }, { move: "Surf", field: { weather: "Sun" }, attackerOpts: { item: "Utility Umbrella" } }, 1);
        });

        test("Misty Terrain boosts grounded Fairy moves 1.15x", function () {
            ratio({ move: "Moonblast" }, { move: "Moonblast", field: { terrain: "Misty" } }, 1.15);
            ratio({ title: "Some Other Hack", move: "Moonblast" }, { title: "Some Other Hack", move: "Moonblast", field: { terrain: "Misty" } }, 1);
        });

        test("Light Ball boosts Pichu 2x, Pikachu 2x and Raichu 1.5x", function () {
            ratio({ attacker: "Pichu", move: "Giga Impact" }, { attacker: "Pichu", move: "Giga Impact", attackerOpts: { item: "Light Ball" } }, 2, 0.05);
            ratio({ attacker: "Pikachu", move: "Giga Impact" }, { attacker: "Pikachu", move: "Giga Impact", attackerOpts: { item: "Light Ball" } }, 2, 0.05);
            ratio({ attacker: "Raichu", move: "Giga Impact" }, { attacker: "Raichu", move: "Giga Impact", attackerOpts: { item: "Light Ball" } }, 1.5, 0.05);
        });

        test("Enigma Berry only reduces 4x super effective damage", function () {
            ratio({ move: "Ice Beam", defender: "Altaria" }, { move: "Ice Beam", defender: "Altaria", defenderOpts: { item: "Enigma Berry" } }, 0.75, 0.04);
            ratio({ move: "Ice Beam", defender: "Latias" }, { move: "Ice Beam", defender: "Latias", defenderOpts: { item: "Enigma Berry" } }, 1);
        });

        test("Hail gives Ice types a Defense boost against physical moves", function () {
            ratio({ move: "Giga Impact", defender: "Glalie" }, { move: "Giga Impact", defender: "Glalie", field: { weather: "Hail" } }, 2 / 3, 0.04);
            ratio({ title: "Some Other Hack", move: "Giga Impact", defender: "Glalie" }, { title: "Some Other Hack", move: "Giga Impact", defender: "Glalie", field: { weather: "Hail" } }, 1);
        });

        test("Protective Pads halves physical recoil", function () {
            function recoilMax(title, item) {
                return withGlobals(title, function () {
                    var res = calculate(Pokemon("Staraptor", { ability: "No Ability", item: item, level: 100 }), Pokemon("Mew", { ability: "No Ability", item: "", level: 100 }), Move("Brave Bird"), Field({}));
                    return res.recoil().recoil[1];
                });
            }
            var a = recoilMax(TITLE, "");
            var b = recoilMax(TITLE, "Protective Pads");
            expect(a).toBeGreaterThan(0);
            expect(Math.abs(b / a - 0.5)).toBeLessThanOrEqual(0.06);
            expect(recoilMax("Some Other Hack", "Protective Pads")).toBe(a);
        });

        test("Other titles keep standard ability behaviour", function () {
            ratio(
                { title: "Some Other Hack", move: "Flamethrower" },
                { title: "Some Other Hack", move: "Flamethrower", defenderOpts: { ability: "Heatproof" } },
                0.5
            );
            ratio(
                { title: "Some Other Hack", move: "Surf" },
                { title: "Some Other Hack", move: "Surf", attackerOpts: { ability: "Water Bubble" } },
                2
            );
        });
    });
});
