import { useState } from "react";
import { POTIONS, RELICS, STATUSES } from "../data/config.js";
import { describeMods, playerStats, statusMods } from "../game/stats.js";
import Sprite from "./Sprite.jsx";

// Stable keys for message lists, where the same line can appear more than once.
export function withKeys(items, text = (item) => item) {
  const seen = new Map();
  return items.map((item) => {
    const count = (seen.get(text(item)) ?? 0) + 1;
    seen.set(text(item), count);
    return { item, key: `${text(item)}#${count}` };
  });
}

// `damage` and `heal` preview what is coming: yellow is Vitality about to be lost,
// blue is how far above the current value a heal will reach.
export function HpBar({ hp, max, damage = 0, heal = 0 }) {
  const percent = (value) => `${(100 * value) / max}%`;
  const after = hp - damage + heal;
  const preview = [damage && `${damage} damage`, heal && `${heal} healing`].filter(Boolean).join(", then ");
  return (
    <div className="hpbar" title={preview ? `Coming this round: ${preview}` : undefined}>
      <meter className="sr-only" aria-label="Vitality" min={0} max={max} value={hp} />
      {preview && <span className="sr-only">Coming this round: {preview}</span>}
      <div aria-hidden="true" className="hpfill" style={{ width: percent(hp - damage) }} />
      {damage > 0 && <div aria-hidden="true" className="hploss" style={{ left: percent(hp - damage), width: percent(damage) }} />}
      {after > hp && <div aria-hidden="true" className="hpgain" style={{ left: percent(hp), width: percent(after - hp) }} />}
      <span aria-hidden="true" className="hptext">
        {hp} / {max}
      </span>
    </div>
  );
}

const plural = (count, word) => `${count} ${word}${count > 1 ? "s" : ""}`;

// Each label is a button; pressing it shows or hides what it does.
export function Statuses({ statuses, buffs = [] }) {
  const [openKey, setOpenKey] = useState(null);
  const chips = [
    ...statuses.map((s) => {
      const def = STATUSES[s.id];
      return {
        key: `status-${s.id}`,
        kind: def.buff ? "buff" : "debuff",
        label: `${def.icon} ${def.name}${def.mods.flinch || def.untilUsed ? "" : ` (${s.rounds})`}`,
        title: def.name,
        text: `${def.desc} Effect: ${describeMods(statusMods(s))}.${def.mods.flinch || def.untilUsed ? "" : ` ${plural(s.rounds, "round")} left.`}`,
      };
    }),
    ...buffs.map((b) => ({
      key: `buff-${b.id}`,
      kind: "buff",
      label: b.name,
      title: b.name,
      text: `${b.text} from the ${b.name}. ${plural(b.remaining, "level")} left.`,
    })),
  ];
  const open = chips.find((chip) => chip.key === openKey);
  const close = (event) => event.key === "Escape" && setOpenKey(null);

  return (
    <div className="statuses">
      {chips.map((chip) => (
        <button type="button" key={chip.key} className={`chip ${chip.kind}`} title={chip.text} aria-expanded={chip.key === openKey} onClick={() => setOpenKey(chip.key === openKey ? null : chip.key)} onKeyDown={close}>
          {chip.label}
        </button>
      ))}
      {open && (
        <div className="chip-info" role="status">
          <b>{open.title}</b>
          <p>{open.text}</p>
        </div>
      )}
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
      {run.divingRods > 0 && (
        <div>
          <dt>Divining Rod</dt>
          <dd className="sticks">
            {withKeys(Array(run.divingRods).fill("stick")).map(({ key }) => (
              <Sprite key={key} name="stick" size={16} />
            ))}
          </dd>
        </div>
      )}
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
