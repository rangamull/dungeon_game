// Placeholder pixel art. To swap in real art, put a PNG in /public and set `png` on the entry.

const OUTLINE = "#2b1d14";

const SPRITES = {
  spearman: {
    png: null,
    palette: { o: OUTLINE, h: "#c9cdd4", d: "#8b929e", s: "#f6c9a0", e: "#2b1d14", r: "#c4453c", b: "#3b6fb5", w: "#8a5a2b", t: "#e8edf2" },
    rows: [
      "..............t.",
      ".....oooo....ttt",
      "....ohhhho...ttt",
      "...ohhhhhho...w.",
      "...ohddddho...w.",
      "...osessese...w.",
      "...osssssso...w.",
      "....osssso....w.",
      "...obbrrbbo...w.",
      "..obbbrrbbbosow.",
      "..osbbrrbbbooow.",
      "..oobbbbbbo...w.",
      "....obbbbo....w.",
      "....oddodd....w.",
      "....oddodd....w.",
      "...ooo.ooo....w.",
    ],
  },
  rabbit: {
    png: null,
    palette: { o: OUTLINE, f: "#f4efe6", p: "#f2a2b4", e: "#2b1d14" },
    mutantPalette: { f: "#a78bd0", p: "#8fe05a", e: "#d8261c" },
    rows: [
      "...oo....oo.....",
      "..opfo..ofpo....",
      "..opfo..ofpo....",
      "..opfo..ofpo....",
      "..offoooofffo...",
      "..offfffffffo...",
      ".offeffffeffo...",
      ".offffppffffo...",
      ".opffffffffpo...",
      "..offfffffffoo..",
      "...offfffffffffo",
      "..offffffffffffo",
      "..offoffffofffo.",
      "..offoffffoooo..",
      ".ooooooooooo....",
    ],
  },
  gnome: {
    png: null,
    palette: { o: OUTLINE, r: "#d0402f", s: "#f3c093", e: "#2b1d14", w: "#f4f1ea", g: "#3f8f4a", b: "#6b4423" },
    mutantPalette: { r: "#6a3d9a", s: "#9fcf7a", g: "#4a3b5c", e: "#d8261c" },
    rows: [
      ".......oo.......",
      "......orro......",
      ".....orrrro.....",
      "....orrrrrro....",
      "...orrrrrrrro...",
      "..oooooooooooo..",
      "...ossesseso....",
      "...osssssssso...",
      "..owwwssswwwo...",
      "..owwwwwwwwwo...",
      "..oggwwwwwggo...",
      ".osgggwwwgggso..",
      "..oggggwggggo...",
      "..oggggggggo....",
      "...obbo.obbo....",
      "..obbbo.obbbo...",
    ],
  },
  treant: {
    png: null,
    palette: { o: OUTLINE, l: "#4f8a3c", k: "#2f5f2a", t: "#7a5230", c: "#5a3a20", e: "#ffd23f", i: "#9b59b6" },
    rows: [
      ".....ookkoo.....",
      "...okkllllkko...",
      "..klllilllllkk..",
      ".klllllllllilk..",
      ".kkllkkllkklllk.",
      "..kkkottttokkk..",
      "t...ottttttok..t",
      "tt..oteetteto.tt",
      ".tt.otttttttoott",
      "..tttticccittttt",
      "....ottcccctto..",
      "....ottttittto..",
      "....otttttttto..",
      "...ottctttctto..",
      "..ottto.ttottto.",
      ".ootoo..oo..ooto",
    ],
  },
  jellyfish: {
    png: null,
    palette: { o: OUTLINE, p: "#f29ad0", l: "#ffd1ec", e: "#2b1d14" },
    mutantPalette: { p: "#8fe05a", l: "#d4ffb8", e: "#d8261c" },
    rows: ["....oooooo....", "..oollllppoo..", ".ollppppppppo.", ".olpppppppppo.", "opppeppppepppo", "opppeppppepppo", "oppppppppppppo", ".oooooooooooo.", "..p..p..p..p..", "..p..p..p..p..", "...p..p..p..p.", "..p..p..p..p..", "..p.....p....."],
  },
  clam: {
    png: null,
    palette: { o: OUTLINE, s: "#b9a7d9", d: "#8d78b5", m: "#f2a2b4", w: "#ffffff", e: "#2b1d14" },
    mutantPalette: { s: "#8fbf6a", d: "#5c8a3f", m: "#8a2f6b", e: "#d8261c" },
    rows: [
      "....oooooooo....",
      "..oossdssdssoo..",
      ".ossdssdssdssso.",
      "ossdsssdsssdssso",
      "osssseesssseesso",
      ".oooooooooooooo.",
      ".ommmmmwwmmmmmo.",
      ".ommmmwwwwmmmmo.",
      "oooooooooooooooo",
      "osdssdssssdssdso",
      ".ossdsssssssdso.",
      "..oooooooooooo..",
    ],
  },
  diver: {
    png: null,
    palette: { o: OUTLINE, h: "#3a2a20", g: "#9fe3f0", s: "#d99b6c", e: "#2b1d14", b: "#e07b39", w: "#ffffff", f: "#2f8f83" },
    mutantPalette: { s: "#8fb0a0", b: "#6a3d9a", g: "#d6ff6a", e: "#d8261c" },
    rows: [
      ".....ooooo......",
      "....ohhhhho.....",
      "...ohhhhhhho....",
      "...oggogggoo....",
      "...ogegoegoo....",
      "...osssssso.....",
      "....osssso......",
      "...obbbbbbo.....",
      "..osbbbbbbso....",
      ".wwsobbbbos.....",
      ".ww.obbbbo......",
      "....osooso......",
      "....osooso......",
      "...offooffo.....",
      "..offfo.offfo...",
    ],
  },
  merman: {
    png: null,
    palette: { o: OUTLINE, h: "#1f5f7a", s: "#8fd0c0", e: "#2b1d14", g: "#f2c14e", t: "#2e8b57", f: "#57c785" },
    rows: [
      "g.g.g...........",
      "ggggg..oooo.....",
      "..g...ohhhho....",
      "..g..ohhhhhho...",
      "..g..ohsssshho..",
      "..g..osessesoo..",
      "..g...osssso....",
      "..g.oosssssoo...",
      "..ssssssssssso..",
      "..g..ossssso.so.",
      "..g..ogggggo....",
      "..g..otfttto....",
      ".....ottftto....",
      "......ottttto.ff",
      ".......ottttofff",
      "........ooooooff",
    ],
  },
  mermaid: {
    png: null,
    palette: { o: OUTLINE, h: "#d9485f", s: "#f6c9a0", e: "#2b1d14", c: "#ffb3c7", t: "#7b4fb5", f: "#b58ae0" },
    rows: [
      ".....ooooo......",
      "...oohhhhhoo....",
      "..ohhhhhhhhho...",
      "..ohhsssssshho..",
      "..ohssesseshho..",
      "..ohhssssssho...",
      "..ohhossssohho..",
      "..ohhsssssshho..",
      ".ohhsccsccshho..",
      ".ohosssssssoho..",
      ".o...otttto.....",
      ".....ottftto....",
      "......otfttto...",
      "ff.....ottttto..",
      "fffo..ottttto...",
      "ffoooooooooo....",
    ],
  },
  standard: { palette: { o: OUTLINE, s: "#cfd6de", h: "#8a5a2b" }, rows: ["......oo", ".....oso", "....oso.", ".o.oso..", ".ooso...", "..oo....", ".hhoo...", "hh......"] },
  mutant: { palette: { o: OUTLINE, p: "#a78bd0", e: "#d8261c" }, rows: [".oooooo.", "oppppppo", "opeppepo", "opeppepo", "oppppppo", ".oppppo.", ".opopoo.", "..o.o..."] },
  tearoom: { palette: { o: OUTLINE, c: "#e8edf2", t: "#7cae4a", s: "#ffffff" }, rows: ["..s..s..", "...s..s.", "........", "ooooooo.", "ottttcoo", "occcccoo", ".occco..", "ooooooo."] },
  potion: { palette: { o: OUTLINE, c: "#d7f0ff", l: "#e0567a", b: "#8a5a2b" }, rows: ["...bb...", "...oo...", "...cc...", "..occo..", ".occcco.", ".ollllo.", ".ollllo.", "..oooo.."] },
  chest: { palette: { o: OUTLINE, w: "#a8692d", g: "#f2c14e" }, rows: ["........", ".oooooo.", "owwwwwwo", "oggggggo", "owwggwwo", "owwwwwwo", "oggggggo", "oooooooo"] },
  boss: { palette: { o: OUTLINE, g: "#f2c14e", r: "#d0402f" }, rows: ["........", "o..oo..o", "og.gg.go", "oggggggo", "ogrggrgo", "oggggggo", "oooooooo", "........"] },
};

export default function Sprite({ name, size = 96, mutant = false, flip = false, outline = false }) {
  const sprite = SPRITES[name];
  const style = { transform: flip ? "scaleX(-1)" : undefined };
  // A PNG cannot be traced, so its outline is shown as a dark silhouette.
  if (sprite.png) return <img className="sprite" src={sprite.png} width={size} height={size} style={{ ...style, filter: outline ? "brightness(0)" : undefined }} alt="" />;
  const palette = mutant ? { ...sprite.palette, ...sprite.mutantPalette } : sprite.palette;
  const width = Math.max(...sprite.rows.map((r) => r.length));
  const pixels = sprite.rows.flatMap((row, y) => [...row].map((ch, x) => ({ x, y, ch }))).filter((pixel) => pixel.ch !== ".");
  const filled = (x, y) => (sprite.rows[y]?.[x] ?? ".") !== ".";
  // An outline keeps only the pixels that touch empty space, in the current text colour.
  const drawn = outline ? pixels.filter(({ x, y }) => !(filled(x - 1, y) && filled(x + 1, y) && filled(x, y - 1) && filled(x, y + 1))) : pixels;
  return (
    <svg className="sprite" viewBox={`0 0 ${width} ${sprite.rows.length}`} width={size} height={size} style={style} shapeRendering="crispEdges" aria-hidden="true">
      {drawn.map(({ x, y, ch }) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={outline ? "currentColor" : palette[ch]} />
      ))}
    </svg>
  );
}
