import { POTIONS, RELICS, STATUSES } from "../data/config.js";
import { describeMods, playerStats, statusMods } from "../game/stats.js";

// Stable keys for message lists, where the same line can appear more than once.
export function withKeys(items, text = (item) => item) {
  const seen = new Map();
  return items.map((item) => {
    const count = (seen.get(text(item)) ?? 0) + 1;
    seen.set(text(item), count);
    return { item, key: `${text(item)}#${count}` };
  });
}

export function HpBar({ hp, max }) {
  return (
    <div className="hpbar">
      <meter className="sr-only" aria-label="Vitality" min={0} max={max} value={hp} />
      <div aria-hidden="true" className="hpfill" style={{ width: `${(100 * hp) / max}%` }} />
      <span aria-hidden="true">
        {hp} / {max}
      </span>
    </div>
  );
}

export function Statuses({ statuses, buffs = [] }) {
  return (
    <div className="statuses">
      {statuses.map((s) => {
        const def = STATUSES[s.id];
        const tip = `${def.name}: ${describeMods(statusMods(s))} (${s.rounds} round${s.rounds > 1 ? "s" : ""})`;
        return (
          <span key={s.id} className={def.buff ? "chip buff" : "chip debuff"} title={tip}>
            {def.icon} {def.name} {s.rounds}
          </span>
        );
      })}
      {buffs.map((b) => (
        <span key={b.id} className="chip buff" title={`${b.name}: ${b.text}`}>
          {b.text} · {b.remaining} lvl
        </span>
      ))}
    </div>
  );
}

export function StatList({ run }) {
  const s = playerStats(run);
  return (
    <dl className="stats">
      <div>
        <dt>Vitality</dt>
        <dd>
          {run.hp}/{s.maxVitality}
        </dd>
      </div>
      <div>
        <dt>Shield</dt>
        <dd>{s.shield}</dd>
      </div>
      <div>
        <dt>Attack</dt>
        <dd>{s.attack}</dd>
      </div>
      <div>
        <dt>Crit</dt>
        <dd>{s.crit}%</dd>
      </div>
      <div>
        <dt>Regen</dt>
        <dd>{s.regen}%</dd>
      </div>
      <div>
        <dt>Level</dt>
        <dd>{run.charLevel}</dd>
      </div>
      <div>
        <dt>EXP</dt>
        <dd>{run.exp}/3</dd>
      </div>
    </dl>
  );
}

export function Relics({ run, all = false }) {
  const ids = all ? run.acquired : run.relics;
  if (!ids.length) return <p className="muted">No relics yet.</p>;
  return (
    <ul className="relics">
      {ids.map((id) => (
        <li key={id}>
          <b>{RELICS[id].name}</b> — {RELICS[id].text}
          {all && !run.relics.includes(id) && " (broken)"}
        </li>
      ))}
    </ul>
  );
}

export { POTIONS };
