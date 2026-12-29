import React, { useState } from 'react';
import { ArrowLeft, BookOpen, Shield, Swords, Compass, Factory, ScrollText, X } from 'lucide-react';
import { CRT_RESULT_INFO, CRT_TABLE, ODDS_COLUMNS } from '../data/crt';
import { IMPERIAL_BUILD_CATEGORIES } from '../data/counters';
import { SPECIAL_CARDS, STRATEGY_CARDS } from '../data/cards';

interface RulesContentProps {
  mode: 'screen' | 'modal';
  onClose: () => void;
}

type RuleTab = 'overview' | 'crt' | 'units' | 'supply' | 'build' | 'cards';

export const RulesScreen: React.FC<RulesContentProps> = ({ mode, onClose }) => {
  const [tab, setTab] = useState<RuleTab>('overview');

  const tabs: { id: RuleTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Turn & Rules', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'crt', label: 'CRT & Combat', icon: <Swords className="w-3.5 h-3.5" /> },
    { id: 'units', label: 'Special Units', icon: <Shield className="w-3.5 h-3.5" /> },
    { id: 'supply', label: 'Terrain & Supply', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'build', label: 'Build & 145 Roster', icon: <Factory className="w-3.5 h-3.5" /> },
    { id: 'cards', label: '24 Cards', icon: <ScrollText className="w-3.5 h-3.5" /> },
  ];

  const containerClass =
    mode === 'modal'
      ? 'fixed inset-0 z-50 flex flex-col bg-[#0d1117]/98 backdrop-blur-md'
      : 'h-full w-full flex flex-col bg-[#0d1117]';

  return (
    <div className={containerClass}>
      {/* Header */}
      <header className="safe-pt px-4 pb-3 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 px-2.5 py-2 -ml-2 rounded-xl text-amber-300 hover:bg-slate-800 text-sm font-semibold"
        >
          {mode === 'screen' ? (
            <>
              <ArrowLeft className="w-4 h-4" />
              Menu
            </>
          ) : (
            <>
              <X className="w-4 h-4" />
              Close
            </>
          )}
        </button>
        <div className="text-center">
          <h1 className="font-display font-extrabold text-sm tracking-wider text-amber-100 uppercase">
            1992 Rulebook & Codex
          </h1>
          <p className="text-[10px] text-slate-400">Battle for Armageddon (Base Box)</p>
        </div>
        <div className="w-14" />
      </header>

      {/* Scrollable Tabs */}
      <nav className="flex gap-1.5 px-3 py-2.5 border-b border-slate-800/80 bg-slate-900/60 overflow-x-auto tactical-scroll shrink-0">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition shrink-0 ${
              tab === t.id
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </nav>

      {/* Content */}
      <main className="flex-1 overflow-y-auto tactical-scroll px-4 py-4 space-y-4 safe-pb">
        {tab === 'overview' && (
          <>
            <section className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-4 space-y-2">
              <h2 className="font-display font-bold text-amber-300 text-sm uppercase tracking-wider">
                Victory Conditions (8 Turns)
              </h2>
              <ul className="text-xs text-slate-200 space-y-1.5 leading-relaxed">
                <li>
                  <strong className="text-emerald-400">Ork Victory:</strong> Control{' '}
                  <strong>3 or more of the 5 Hives</strong> (flipped to Smoking Ruins AND stacked
                  with at least 1 Ork counter) during any Victory Segment.
                </li>
                <li>
                  <strong className="text-blue-400">Imperial Victory:</strong> Control{' '}
                  <strong>all 5 Hives</strong> (intact face-up OR Smoking Ruins occupied by Imperial
                  units) <strong>AND</strong> remove Warlord <strong>Ghazghkull Thraka</strong> from
                  play.
                </li>
                <li>
                  <strong className="text-slate-300">Draw:</strong> Neither side meets its victory
                  condition by the end of Turn 8.
                </li>
              </ul>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2.5">
              <h2 className="font-display font-bold text-slate-100 text-sm uppercase tracking-wider">
                Sequence of Play (6 Segments / Turn)
              </h2>
              <ol className="text-xs text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
                <li>
                  <strong>Strategy Segment:</strong> Both sides secretly select{' '}
                  <strong>2 of 6 Strategy Cards</strong> in order (#1 & #2), roll 1D6 for{' '}
                  <strong>Initiative</strong> (reroll ties), and draw <strong>1 Special Card</strong>{' '}
                  (start with 2; max 1 played per Action Segment).
                </li>
                <li>
                  <strong>Action Segment 1:</strong> Initiative winner reveals Card #1, executes its
                  2 phases in order, then checks Supply for own counters.
                </li>
                <li>
                  <strong>Action Segment 2:</strong> Initiative loser reveals Card #1, executes its
                  2 phases, then checks Supply.
                </li>
                <li>
                  <strong>Action Segment 3:</strong> Initiative winner reveals Card #2, executes 2
                  phases, then checks Supply.
                </li>
                <li>
                  <strong>Action Segment 4:</strong> Initiative loser reveals Card #2, executes 2
                  phases, then checks Supply.
                </li>
                <li>
                  <strong>Victory Segment:</strong> Check Hive control & Ghazghkull status. On{' '}
                  <strong className="text-amber-300">Turn 3</strong>, Commander Dante & all 3 Space
                  Marine Chapters arrive in the <code>READY</code> box!
                </li>
              </ol>
            </section>

            <section className="rounded-2xl border border-red-500/35 bg-red-950/25 p-4 space-y-1.5">
              <h2 className="font-display font-bold text-red-300 text-sm uppercase tracking-wider">
                First Turn Surprise (Turn 1 Only)
              </h2>
              <ul className="text-xs text-slate-200 space-y-1 list-disc list-inside">
                <li>Orks automatically win Turn 1 Initiative.</li>
                <li>
                  Orks add <strong>+1 to all CRT rolls</strong> when attacking on Turn 1 (attack
                  only, not defense).
                </li>
                <li>
                  Imperial Build Points are <strong>halved</strong> (rounded down) on Turn 1.
                </li>
              </ul>
            </section>
          </>
        )}

        {tab === 'crt' && (
          <>
            <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-amber-200 text-sm uppercase">
                  1992 Combat Results Table (CRT)
                </h2>
                <span className="text-[10px] font-mono text-slate-400">1D6 + Mods (1–6)</span>
              </div>
              <div className="overflow-x-auto tactical-scroll">
                <table className="w-full text-center border-collapse font-mono text-[11px]">
                  <thead>
                    <tr className="bg-slate-800 text-amber-200">
                      <th className="py-1.5 px-1.5 border border-slate-700">D6</th>
                      {ODDS_COLUMNS.map((col) => (
                        <th key={col} className="py-1.5 px-1 border border-slate-700">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[1, 2, 3, 4, 5, 6].map((roll) => (
                      <tr key={roll}>
                        <td className="py-1.5 px-1.5 border border-slate-700 bg-slate-800/80 font-bold text-white">
                          {roll}
                        </td>
                        {ODDS_COLUMNS.map((col) => {
                          const res = CRT_TABLE[col][roll - 1];
                          return (
                            <td
                              key={col}
                              className={`py-1.5 px-1 border border-slate-800 font-bold ${CRT_RESULT_INFO[res].colorClass}`}
                            >
                              {res}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="grid grid-cols-1 gap-1.5 pt-1">
                {Object.values(CRT_RESULT_INFO).map((info) => (
                  <div
                    key={info.code}
                    className="flex items-start gap-2 text-xs bg-slate-950/60 p-2 rounded-lg"
                  >
                    <span
                      className={`font-mono font-bold px-1.5 py-0.5 rounded text-[10px] shrink-0 ${info.colorClass}`}
                    >
                      {info.code}
                    </span>
                    <span className="text-slate-300">
                      <strong className="text-slate-100">{info.name}:</strong> {info.shortDesc}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-1.5 text-xs text-slate-300">
              <h3 className="font-bold text-slate-100 uppercase text-xs tracking-wider">
                Key Combat Rules
              </h3>
              <ul className="list-disc list-inside space-y-1 leading-relaxed">
                <li>
                  <strong>Odds Rounding:</strong> Divide Attack by Defense and round fractions{' '}
                  <strong>down in the defender’s favor</strong> (e.g., 11 vs 4 → 2:1).
                </li>
                <li>
                  <strong>River Penalty (-1):</strong> Subtract 1 from the attacker’s CRT roll ONLY
                  if <em>every</em> attacking stack attacks across a river border.
                </li>
                <li>
                  <strong>Fortifications (×2):</strong> Doubles total Defense of every counter in
                  the stack (including Hive/Factory values). Destroyed if forced to retreat!
                </li>
                <li>
                  <strong>Advance After Combat:</strong> On EX, DW, DR, or DE, if the defender
                  vacates the area, up to 3 surviving attackers with <strong>Move ≥ 2</strong> may
                  advance in.
                </li>
                <li>
                  <strong>Already Retreated:</strong> Units that retreated earlier in the same
                  Combat Phase have <strong>Defense 0</strong>, cannot absorb losses, and are
                  eliminated if forced to retreat again.
                </li>
              </ul>
            </section>
          </>
        )}

        {tab === 'units' && (
          <div className="space-y-2.5 text-xs text-slate-300">
            {[
              {
                name: 'Commissar Yarrick (0-0-2)',
                tag: 'IMPERIAL HERO',
                color: 'border-blue-500/40 bg-blue-950/20',
                body: 'Zero-stacking; cannot absorb "lose 1" losses; dies only if entire stack is eliminated or caught alone. ALL counters stacked with Yarrick MUST ignore retreat results—saving Hives, Factories, Hive Defense Forces, and Fortifications from destruction on EX/DW/DR!',
              },
              {
                name: 'Warlord Ghazghkull Thraka (0-0-2)',
                tag: 'ORK WARLORD',
                color: 'border-emerald-500/40 bg-emerald-950/20',
                body: 'Zero-stacking; may stack with ANY Ork tribe (Goffs, Evil Sunz, Bad Moons). May reroll 1 CRT die roll per combat for any stack he is in. Cannot be rebuilt; must be eliminated for Imperial Victory.',
              },
              {
                name: 'Commander Dante (0-0-2)',
                tag: 'TURN 3 HERO',
                color: 'border-amber-500/40 bg-amber-950/20',
                body: 'Arrives Turn 3 in the READY box. Zero-stacking; cannot absorb "lose 1" losses. May reroll 1 CRT die roll per combat for any stack he is in.',
              },
              {
                name: 'Space Marine Chapters (Blood Angels, Salamanders, Ultramarines)',
                tag: 'TURN 3 ELITE',
                color: 'border-amber-500/40 bg-amber-950/20',
                body: 'Arrive Turn 3 in READY; cannot be rebuilt. On first elimination for ANY reason, flip to their Detachment side (4-4-2); if caused by DE, the Detachment also retreats 1 area. Eliminating a Detachment removes it permanently.',
              },
              {
                name: 'Hives (0-2-0) & Factories (0-1-0)',
                tag: 'STRUCTURES',
                color: 'border-orange-500/40 bg-orange-950/20',
                body: 'Zero-stacking; Move 0. If forced to retreat (without Yarrick) or eliminated, flip to Smoking Ruins (0-0-0) and lower Imperial Build Points by -2 (Hive) or -1 (Factory). Smoking Ruins can be restored via Reconstruction.',
              },
              {
                name: 'Fortifications (- ×2 -)',
                tag: 'COST 2 BP • BOX 1',
                color: 'border-cyan-500/40 bg-cyan-950/20',
                body: 'Zero-stacking; doubles total Defense of the stack (including Hive/Factory!). Destroyed if forced to retreat. Purchased into Box 1 so they deploy the SAME Build Phase!',
              },
            ].map((u) => (
              <div key={u.name} className={`rounded-2xl border p-3.5 space-y-1 ${u.color}`}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-slate-100 text-xs">{u.name}</h3>
                  <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-black/40 text-amber-200 shrink-0">
                    {u.tag}
                  </span>
                </div>
                <p className="leading-relaxed text-slate-300">{u.body}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'supply' && (
          <div className="space-y-3 text-xs text-slate-300">
            <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
              <h2 className="font-display font-bold text-amber-200 text-sm uppercase">
                Stacking & Ork Tribe Separation
              </h2>
              <ul className="list-disc list-inside space-y-1.5 leading-relaxed">
                <li>
                  <strong>Max 3 Normal Counters</strong> per area at the end of a Movement Phase
                  (temporary pass-through is allowed).
                </li>
                <li>
                  <strong>Zero-Stacking Counters:</strong> Yarrick, Dante, Ghazghkull,
                  Fortifications, Hives, and Factories do NOT count toward the 3-counter limit.
                </li>
                <li>
                  <strong>Ork Tribe Separation:</strong> Goffs (Black/White), Evil Sunz (Red), and
                  Bad Moons (Yellow) may <strong>never stack together</strong> or combine attacks
                  (unless Great Waaagh! is played). Only Ghazghkull may join any tribe.
                </li>
              </ul>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
              <h2 className="font-display font-bold text-amber-200 text-sm uppercase">
                Terrain Effects (1992 Board Legend)
              </h2>
              <ul className="list-disc list-inside space-y-1.5 leading-relaxed">
                <li>
                  <strong>Wasteland (Ochre Plains):</strong> Normal movement — 1 MP per area.
                </li>
                <li>
                  <strong>Ash Waste (Cratered Grey) & Jungle (Green):</strong> Units{' '}
                  <strong>must stop immediately</strong> for the remainder of the Movement Phase
                  upon entering. Supply lines still pass through normally.
                </li>
                <li>
                  <strong>Mount Diablo & Palidus Mountains / Sea:</strong> Impassable; block
                  movement, retreats, and supply lines.
                </li>
                <li>
                  <strong>Rivers (Minos, Styx, Diabolus, Eumenides, Stygies, Plutus, Hemlock, Skeletus):</strong>{' '}
                  -1 CRT if ALL attackers cross a river edge.
                </li>
              </ul>
            </section>

            <section className="rounded-2xl border border-red-500/30 bg-red-950/20 p-4 space-y-2">
              <h2 className="font-display font-bold text-red-300 text-sm uppercase">
                End-of-Segment Supply Check
              </h2>
              <p className="leading-relaxed">
                At the end of your own Action Segment, every stack must trace an unbroken path of
                any length back to a friendly Supply Area (Imperium: <strong>5 Supply Areas</strong>{' '}
                at Helsreach, SE Coast East, Tartarus, Mid-East Factory, and Far-NE Factory; Orks:{' '}
                <strong>6 Equatorial Jungle Supply Areas</strong> along the top edge) without
                passing through enemy units or Mountains.
              </p>
              <ul className="list-disc list-inside space-y-1">
                <li>
                  <strong>Open / Factory OOS:</strong> Entire stack eliminated immediately!
                </li>
                <li>
                  <strong>Intact Hive OR Fortification:</strong> Roll 1D6 — eliminated on 1–3,
                  survives on 4–6.
                </li>
                <li>
                  <strong>BOTH Hive AND Fortification:</strong> Roll twice — eliminated only if BOTH
                  rolls are 1–3.
                </li>
              </ul>
            </section>
          </div>
        )}

        {tab === 'build' && (
          <div className="space-y-3 text-xs text-slate-300">
            <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-2">
              <h2 className="font-display font-bold text-amber-200 text-sm uppercase">
                Imperial Build Costs & 4-Box Production Track
              </h2>
              <p className="text-slate-400">
                Starting Build Points = <strong>20</strong> (5 Hives × 2 + 10 Factories × 1). Newly
                bought units enter their Box, then ALL units shift 1 box right toward READY (so
                Box 1 units deploy the SAME Build Phase!).
              </p>
              <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl overflow-hidden">
                {IMPERIAL_BUILD_CATEGORIES.map((c) => (
                  <div
                    key={c.category}
                    className="flex items-center justify-between px-3 py-2 bg-slate-950/60"
                  >
                    <div>
                      <span className="font-bold text-slate-100">{c.label}</span>
                      <span className="block text-[10px] text-slate-400">{c.sampleStats}</span>
                    </div>
                    <div className="text-right font-mono">
                      <span className="text-amber-300 font-bold">{c.cost} BP</span>
                      <span className="block text-[10px] text-slate-400">Box {c.box}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-3.5 space-y-1.5">
              <h2 className="font-display font-bold text-emerald-300 text-sm uppercase">
                Ork Build Phase
              </h2>
              <p>
                Orks count Smoking Ruins garrisoned by Ork counters and rebuild{' '}
                <strong>floor(Ruins / 2)</strong> eliminated counters (never Ghazghkull) onto any
                Ork Supply Area or garrisoned Smoking Ruin.
              </p>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 space-y-1">
              <h2 className="font-display font-bold text-slate-100 text-sm uppercase">
                1992 Base Box — Exact 145 Counters
              </h2>
              <p>
                • <strong>70 Imperial:</strong> 20 Guard, 7 Tanks, 7 Rough Riders (incl. Light
                Brigade), 10 Hive Gangs, 5 Assault Corps, 5 Hive Defense Force, 3 Titan Orders, 3
                Space Marine Chapters, 2 Characters (Yarrick, Dante), 8 Fortifications.
              </p>
              <p>
                • <strong>17 Structures & Markers:</strong> 5 Hives, 10 Factories, Turn Counter,
                Build Points Counter.
              </p>
              <p>
                • <strong>58 Orks:</strong> Ghazghkull Thraka + 19 Goffs + 19 Evil Sunz + 19 Bad
                Moons.
              </p>
            </section>
          </div>
        )}

        {tab === 'cards' && (
          <div className="space-y-4 text-xs">
            <section className="space-y-2">
              <h2 className="font-display font-bold text-amber-300 text-sm uppercase">
                Strategy Cards (6 Imperial / 6 Ork)
              </h2>
              <div className="grid grid-cols-1 gap-2">
                {STRATEGY_CARDS.filter((c) => c.faction === 'imperial').map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-blue-500/30 bg-blue-950/20 p-3 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-slate-100">{c.name}</div>
                      <p className="text-[11px] text-slate-400">{c.description}</p>
                    </div>
                    <span className="font-mono text-[10px] font-bold px-2 py-1 rounded bg-blue-900/70 text-blue-200 uppercase shrink-0">
                      {c.phases[0]} → {c.phases[1]}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="font-display font-bold text-blue-300 text-sm uppercase">
                Imperial Special Cards (6)
              </h2>
              <div className="space-y-2">
                {SPECIAL_CARDS.filter((c) => c.faction === 'imperial').map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/80 p-3"
                  >
                    <div className="font-bold text-amber-200">{c.name}</div>
                    <p className="text-slate-300 mt-0.5 leading-relaxed">{c.description}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="font-display font-bold text-emerald-300 text-sm uppercase">
                Ork Special Cards (6)
              </h2>
              <div className="space-y-2">
                {SPECIAL_CARDS.filter((c) => c.faction === 'ork').map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-emerald-900/60 bg-emerald-950/20 p-3"
                  >
                    <div className="font-bold text-emerald-200">{c.name}</div>
                    <p className="text-slate-300 mt-0.5 leading-relaxed">{c.description}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
