import { useEffect, useRef, useState } from "react";
import { HpBar, Relics, StatList, Statuses, withKeys } from "../components/common.jsx";
import Sprite from "../components/Sprite.jsx";
import { CLASSES, ENEMIES } from "../data/config.js";
import { CLASS_LOGIC } from "../game/characterClass/index.js";
import { resolveRound } from "../game/combat.js";
import { enemyStats, playerStats } from "../game/stats.js";

const STEP_MS = 800;

export default function CombatScreen({ run, onCommit, onProceed }) {
  const [frames, setFrames] = useState([]); // remaining playback frames
  const [view, setView] = useState({ run, fx: {} });
  const [targeting, setTargeting] = useState(null);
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
          <Sprite name={CLASSES[shown.classId].sprite} size={120} />
          <b>{shown.name}</b>
          <HpBar hp={shown.hp} max={stats.maxVitality} />
          <Statuses statuses={c.statuses} buffs={shown.buffs} />
        </div>

        <div className="foes">
          {c.enemies.map((e) => {
            const def = ENEMIES[e.type];
            const es = enemyStats(e);
            return (
              <button type="button" key={e.uid} className={`fighter foe ${fx.actor === e.uid ? "acting-left" : ""} ${targeting ? "targetable" : ""}`} disabled={!targeting || busy} onClick={() => act(targeting, e.uid)} data-enemy={e.uid}>
                {float(e.uid)}
                <Sprite name={def.sprite} mutant={def.mutant} size={def.boss ? (c.type === "boss" && c.enemies.length > 1 ? 130 : 180) : 96} />
                <b>{e.name}</b>
                <HpBar hp={e.hp} max={e.maxVitality} />
                <small>
                  Shield {es.shield} · Atk {es.attack} · Crit {es.crit}%
                </small>
                <Statuses statuses={e.statuses} />
              </button>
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
              {CLASSES[shown.classId].actions.map((id) => (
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

        <section className="panel log" ref={logRef} aria-live="polite" aria-label="Combat log">
          {withKeys(c.log, (line) => line.text).map(({ item: l, key }) => (
            <p key={key} className={l.kind}>
              {l.text}
            </p>
          ))}
        </section>
      </div>

      <section className="panel">
        <StatList run={shown} />
        <Relics run={shown} />
      </section>
    </main>
  );
}
