import { useState } from "react";
import Sprite from "../components/Sprite.jsx";
import { CLASSES } from "../data/config.js";

export default function TitleScreen({ savedRun, onStart, onContinue, onDevStart }) {
  const [name, setName] = useState("");
  const [classId, setClassId] = useState(null);
  const ready = name.trim() && classId;

  // The class name is filled in as a default, but never over a name the player typed.
  function choose(cls) {
    setClassId(cls.id);
    if (!name.trim() || Object.values(CLASSES).some((c) => c.name === name)) setName(cls.name);
  }

  return (
    <main className="screen title">
      <h1>Dungeon Depth Delver</h1>
      <p className="muted">Adventure Start · Hero select</p>
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) onStart(name.trim(), classId);
        }}
      >
        <label htmlFor="name">Character name</label>
        <input id="name" value={name} maxLength={16} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        <p>Choose your character</p>
        <div className="row">
          {Object.values(CLASSES).map((c) => (
            <button type="button" key={c.id} className="card" aria-pressed={classId === c.id} onClick={() => choose(c)}>
              <Sprite name={c.sprite} size={96} />
              <b>{c.name}</b>
              <small>{c.blurb}</small>
            </button>
          ))}
        </div>
        <button type="submit" className="primary" disabled={!ready}>
          Start
        </button>
      </form>
      {savedRun && (
        <button type="button" onClick={onContinue}>
          Continue {savedRun.name}’s run (tier {savedRun.tier}, level {savedRun.level})
        </button>
      )}
      {onDevStart && (
        <div className="row">
          {[2, 3].map((tier) => (
            <button type="button" key={tier} onClick={() => onDevStart(name.trim() || "Dev", classId ?? "spearman", tier)}>
              Dev: start at Tier {tier}
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
