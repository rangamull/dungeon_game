import { Relics, StatList, Statuses, withKeys } from "../components/common.jsx";
import Sprite from "../components/Sprite.jsx";
import { CLASSES, ENEMIES, EVENTS, POINT_VALUES, POTIONS, RELICS, RULES, TIERS } from "../data/config.js";
import { availableStats, describeMods, LABELS, levelUpStats } from "../game/stats.js";

function Status({ run }) {
  return (
    <section className="panel">
      <StatList run={run} />
      <Statuses statuses={[]} buffs={run.buffs} />
      <Relics run={run} />
    </section>
  );
}

export function DoorScreen({ run, onEnter, onReroll }) {
  return (
    <main className="screen">
      <h2>
        Tier {run.tier} · Level {run.level} of {RULES.finalLevel} — choose a doorway
      </h2>
      <div className="row doors">
        {run.doors.map((type) => (
          <button type="button" key={type} className="door" onClick={() => onEnter(type)} data-door={type}>
            <Sprite name={type} size={72} />
            <b>{EVENTS[type].name}</b>
            <small>{EVENTS[type].desc}</small>
          </button>
        ))}
      </div>
      {run.divingRods > 0 && (
        <button type="button" className="reroll" onClick={onReroll} data-reroll>
          <Sprite name="stick" size={24} />
          Find a new Path
        </button>
      )}
      <Status run={run} />
    </main>
  );
}

// The icon shown on each Training Room option, by stat.
const TRAINING_ICON = { maxVitality: "heart", attack: "sword", shield: "shield", crit: "crosshair", regen: "stars" };

export function RoomScreen({ run, onDrink, onTake, onTrain, onProceed }) {
  const { room } = run;
  return (
    <main className="screen">
      <h2>{EVENTS[room.type].name}</h2>
      <Sprite name={room.type} size={128} />
      {!room.done && (room.type === "chest" || room.type === "cellar") && (
        <div className="row">
          {room.offers.map((id) => (
            <button type="button" key={id} className="card" onClick={() => onTake(id)} data-relic={id}>
              <Sprite name={RELICS[id].sprite} size={64} />
              <b>{RELICS[id].name}</b>
              <small>{RELICS[id].text}</small>
            </button>
          ))}
        </div>
      )}
      {!room.done && room.type === "potion" && (
        <div className="row">
          {room.offers.map((id) => (
            <button type="button" key={id} className="card" onClick={() => onDrink(id)} data-potion={id}>
              <Sprite name={POTIONS[id].sprite} size={64} />
              <b>{POTIONS[id].name}</b>
              <small>
                {POTIONS[id].text}
                {POTIONS[id].exp || POTIONS[id].restore ? "" : ` (next ${RULES.potionDuration} levels)`}
              </small>
            </button>
          ))}
        </div>
      )}
      {!room.done && room.type === "training" && (
        <div className="row">
          {room.offers.map((id) => (
            <button type="button" key={id} className="card" onClick={() => onTrain(id)} data-stat={id}>
              <Sprite name={TRAINING_ICON[id]} size={64} />
              <b>{LABELS[id]}</b>
              <small>{describeMods({ [id]: POINT_VALUES[id] })}</small>
            </button>
          ))}
        </div>
      )}
      {withKeys(room.messages).map(({ item: m, key }) => (
        <p key={key}>{m}</p>
      ))}
      {room.done && (
        <button type="button" className="primary" onClick={onProceed}>
          Continue
        </button>
      )}
      <Status run={run} />
    </main>
  );
}

export function BossIntroScreen({ run, onContinue }) {
  return (
    <main className={`screen boss-intro tier-${run.tier}`}>
      <h1>BOSS BATTLE</h1>
      <div className="row">
        {run.combat.enemies.map((e) => (
          <figure key={e.uid}>
            <Sprite name={ENEMIES[e.type].sprite} size={220} outline />
            <figcaption>{e.name}</figcaption>
          </figure>
        ))}
      </div>
      <button type="button" className="primary" onClick={onContinue}>
        Continue
      </button>
    </main>
  );
}

// Shows the stats before and after a level gain, for the stats this class can grow.
export function LevelUpScreen({ run, onContinue }) {
  const { levelUp } = run;
  const { from, to } = levelUpStats(run);
  const format = (key, value) => (key === "crit" || key === "regen" ? `${value}%` : `${value}`);
  const atMax = (key) => key === "regen" && to.regen >= RULES.maxRegen;
  return (
    <main className="screen levelup">
      <h1>Levelled up!</h1>
      <p>You are now level {levelUp.level}.</p>
      <section className="panel levelup-panel">
        <Sprite name={CLASSES[run.classId].sprite} size={160} />
        <table className="levelup-stats">
          <thead>
            <tr>
              <th />
              <th />
              <th>Before</th>
              <th />
              <th>After</th>
            </tr>
          </thead>
          <tbody>
            {availableStats(run.classId).map((key) => (
              <tr key={key} data-stat={key}>
                <td>
                  <Sprite name={TRAINING_ICON[key]} size={32} />
                </td>
                <th scope="row">{LABELS[key]}</th>
                <td className="before">{format(key, from[key])}</td>
                <td className="arrow" aria-hidden="true">
                  →
                </td>
                <td className={atMax(key) ? "after max" : to[key] > from[key] ? "after up" : "after"}>
                  {format(key, to[key])}
                  {atMax(key) && <small className="note"> (max regen reached)</small>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <button type="button" className="primary" onClick={onContinue}>
        Continue
      </button>
      <Status run={run} />
    </main>
  );
}

export function RewardScreen({ run, onChoose }) {
  return (
    <main className="screen">
      <h1>Choose your reward</h1>
      <p>Take one Major Relic.</p>
      <div className="row">
        {run.relicChoices.map((id) => (
          <button type="button" key={id} className="card" onClick={() => onChoose(id)} data-relic={id}>
            <Sprite name={RELICS[id].sprite} size={72} />
            <b>{RELICS[id].name}</b>
            <small>{RELICS[id].text}</small>
          </button>
        ))}
      </div>
      <Status run={run} />
    </main>
  );
}

export function TierScreen({ run, onDescend }) {
  return (
    <main className="screen">
      <h1>Tier {run.tier} Cleared!</h1>
      <p>Next: {TIERS[run.tier + 1].name}. You will be fully healed and keep your relics, but temporary buffs are lost.</p>
      {withKeys(run.combat?.rewards ?? []).map(({ item: r, key }) => (
        <p key={key}>{r}</p>
      ))}
      <Status run={run} />
      <button type="button" className="primary" onClick={onDescend}>
        Descend to Tier {run.tier + 1}
      </button>
    </main>
  );
}

export function EndScreen({ run, onHome }) {
  const won = run.screen === "victory";
  return (
    <main className={`screen end ${won ? "won" : "lost"}`}>
      <h1>{won ? "Victory!" : "Dead End"}</h1>
      <p>{won ? `${run.name} has conquered the Caldera.` : `${run.name} was slain by ${run.killedBy}.`}</p>
      <p>
        Levels cleared: {run.levelsCleared} / {RULES.finalLevel * RULES.finalTier}
      </p>
      <section className="panel">
        <h2>Final stats</h2>
        <StatList run={run} />
        <h2>Relics</h2>
        <Relics run={run} all />
      </section>
      <button type="button" className="primary" onClick={onHome}>
        Return to Home Screen
      </button>
    </main>
  );
}
