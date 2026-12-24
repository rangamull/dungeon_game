import { useEffect, useRef, useState } from "react";
import { HpBar, Relics, StatList, Statuses, withKeys } from "../components/common.jsx";
import Sprite from "../components/Sprite.jsx";
import { CLASSES, ENEMIES, ENEMY_ACTIONS } from "../data/config.js";
import { CLASS_LOGIC } from "../game/characterClass/index.js";
import { resolveRound } from "../game/combat.js";
import { forecastVitality, isFlinched } from "../game/combatRules.js";
import { enemyStats, playerStats } from "../game/stats.js";

const STEP_MS = 800;

export default function CombatScreen({ run, onCommit, onProceed }) {
  const [frames, setFrames] = useState([]); // remaining playback frames
  const [view, setView] = useState({ run, fx: {} });
  const [targeting, setTargeting] = useState(null);
  const [inspectUid, setInspectUid] = useState(null); // enemy whose moves are shown beside the log
  const logRef = useRef(null);

  useEffect(() => {
    if (!frames.length) return undefined;
    const timer = setTimeout(() => {
      setView(frames[0]);
      setFrames(frames.slice(1));
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [frames]);

  const shown = view.run;
  const fx = view.fx;
  const c = shown.combat;
  const busy = frames.length > 0;
  const stats = playerStats(shown);
  const { actions } = CLASS_LOGIC[shown.classId];

  // Previews only while choosing a move: during playback some of the damage has already landed.
  const forecast = (target) => (busy || c.over ? {} : forecastVitality(target));

  // Derived, so the box closes by itself if that enemy falls.
  const inspected = c.enemies.find((e) => e.uid === inspectUid);
  // The move this enemy has committed to for the coming round.
  const intentOf = (uid) => c.intents?.find((i) => i.uid === uid)?.action;

  const lines = c.log.length;
  useEffect(() => {
    // Follow the newest line.
    if (lines) logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [lines]);

  function act(actionId, targetUid) {
    if (busy) return;
    const result = resolveRound(run, actionId, targetUid);
    if (!result.length) return;
    setTargeting(null);
    setView(result[0]);
    setFrames(result.slice(1));
    onCommit(result.at(-1).run); // saved immediately; playback is cosmetic
  }

  function choose(actionId) {
    if (actions[actionId].target !== "enemy") return act(actionId);
    if (c.enemies.length === 1) return act(actionId, c.enemies[0].uid);
    setTargeting(actionId);
  }

  const float = (key) =>
    fx.hits?.[key] && (
      <span key={`${c.log.length}-${key}`} className={`float ${fx.hits[key].heal ? "heal" : ""} ${fx.hits[key].crit ? "crit" : ""}`}>
        {fx.hits[key].text}
      </span>
    );

  return (
    <main className={`screen combat tier-${shown.tier}`}>
      <header className="bar">
        <b>
          Tier {shown.tier} · Level {shown.level} / 7
        </b>
        <span>Round {c.round}</span>
      </header>

      <section className="arena">
        <div className={`fighter ${fx.actor === "player" ? "acting-right" : ""}`}>
          {float("player")}
          <span className="footing">
            <Sprite name={CLASSES[shown.classId].sprite} size={120} />
          </span>
          <b>{shown.name}</b>
          <HpBar hp={shown.hp} max={stats.maxVitality} {...forecast({ hp: shown.hp, maxVitality: stats.maxVitality, statuses: c.statuses, shield: stats.shield, regen: stats.regen })} />
          <Statuses statuses={c.statuses} buffs={shown.buffs} />
        </div>

        <div className="foes">
          {c.enemies.map((e) => {
            const def = ENEMIES[e.type];
            const es = enemyStats(e);
            return (
              <div key={e.uid} className={`fighter foe ${fx.actor === e.uid ? "acting-left" : ""} ${targeting ? "targetable" : ""}`}>
                {float(e.uid)}
                <button type="button" className="target" aria-expanded={inspectUid === e.uid} onClick={() => (targeting ? act(targeting, e.uid) : setInspectUid(inspectUid === e.uid ? null : e.uid))} data-enemy={e.uid}>
                  <span className="footing">
                    <Sprite name={def.sprite} mutant={def.mutant} size={def.boss ? (c.type === "boss" && c.enemies.length > 1 ? 130 : 180) : 96} />
                  </span>
                  <b>{e.name}</b>
                  <HpBar hp={e.hp} max={e.maxVitality} {...forecast({ hp: e.hp, maxVitality: e.maxVitality, statuses: e.statuses, shield: es.shield, regen: es.regen })} />
                  <small>
                    Shield {es.shield} · Atk {es.attack} · Crit {es.crit}%
                  </small>
                </button>
                <Statuses statuses={e.statuses} />
              </div>
            );
          })}
        </div>
      </section>

      <div className="lower">
        <section className="panel actions">
          {c.over && !busy ? (
            <>
              <h2>{c.over === "victory" ? "Victory!" : "You have fallen"}</h2>
              {withKeys(c.rewards).map(({ item: r, key }) => (
                <p key={key}>{r}</p>
              ))}
              <button type="button" className="primary" onClick={onProceed}>
                Continue
              </button>
            </>
          ) : (
            <>
              <p className="muted">{targeting ? "Choose a target" : busy ? "Resolving…" : "Your turn"}</p>
              {isFlinched(c.statuses) && !busy && (
                <button type="button" onClick={() => act(null)} data-action="flinch">
                  <b>Flinch!</b>
                  <small>You miss this turn.</small>
                </button>
              )}
              {(isFlinched(c.statuses) && !busy ? [] : CLASSES[shown.classId].actions).map((id) => (
                <button type="button" key={id} disabled={busy} aria-pressed={targeting === id} onClick={() => choose(id)} data-action={id}>
                  <b>{actions[id].name}</b>
                  <small>{actions[id].hint?.(stats, shown) ?? actions[id].desc}</small>
                </button>
              ))}
              {targeting && (
                <button type="button" onClick={() => setTargeting(null)}>
                  Cancel
                </button>
              )}
            </>
          )}
        </section>

        <div className="side">
          {inspected && (
            <section className="panel enemy-moves" aria-label={`${inspected.name} moves`}>
              <h2>{inspected.name}</h2>
              {ENEMIES[inspected.type].actions.map((id) => (
                <div key={id} className={`move ${intentOf(inspected.uid) === id ? "intent" : ""}`}>
                  <b>{ENEMY_ACTIONS[id].name}</b>
                  <small>{ENEMY_ACTIONS[id].desc}</small>
                </div>
              ))}
            </section>
          )}
          <section className="panel log" ref={logRef} aria-live="polite" aria-label="Combat log">
            {withKeys(c.log, (line) => line.text).map(({ item: l, key }) => (
              <p key={key} className={l.kind}>
                {l.text}
              </p>
            ))}
          </section>
        </div>
      </div>

      <section className="panel">
        <StatList run={shown} />
        <Relics run={shown} />
      </section>
    </main>
  );
}
