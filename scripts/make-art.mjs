// Draws the abstract placeholder pictures in public/art. Run: node scripts/make-art.mjs
import { mkdirSync, writeFileSync } from "node:fs";

mkdirSync("public/art", { recursive: true });
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const between = (a, b) => a + rnd() * (b - a);
const W = 1200;
const H = 900;
const wrap = (defs, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${body}</svg>`;
const lin = (id, a, b, r = 60) =>
  `<linearGradient id="${id}" gradientTransform="rotate(${r} .5 .5)"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

const art = {
  // Layered dunes
  1: () => {
    const cols = ["#f6c89f", "#ee9a6b", "#d8623f", "#9c3528", "#4d1a1d"];
    let out = `<rect width="${W}" height="${H}" fill="url(#s)"/><circle cx="860" cy="250" r="120" fill="#fff3dd"/>`;
    cols.forEach((c, i) => {
      const y = 380 + i * 105;
      out += `<path fill="${c}" d="M0 ${y}C${between(200, 350)} ${y - between(90, 160)} ${between(420, 560)} ${y + between(40, 110)} 700 ${y - 20}S1040 ${y - between(60, 140)} 1200 ${y}V900H0Z"/>`;
    });
    return wrap(lin("s", "#fbe6cf", "#f3a77c", 90), out);
  },
  // Tall towers at dusk
  2: () => {
    let out = `<rect width="${W}" height="${H}" fill="url(#s)"/>`;
    for (let l = 0; l < 3; l++)
      for (let x = -20; x < W; ) {
        const w = between(60, 130);
        const h = between(180, 430) + l * -70 + 180;
        out += `<rect x="${x | 0}" y="${(H - h) | 0}" width="${w | 0}" height="${h | 0}" fill="${["#3c4f8f", "#25346b", "#121b3f"][l]}"/>`;
        for (let wy = H - h + 24; wy < H - 20; wy += 34)
          for (let wx = x + 12; wx < x + w - 14; wx += 22)
            if (rnd() > 0.72) out += `<rect x="${wx | 0}" y="${wy | 0}" width="9" height="14" fill="#ffd58a" opacity="${(0.35 + l * 0.3).toFixed(2)}"/>`;
        x += w + between(0, 40);
      }
    return wrap(lin("s", "#1c2a63", "#f08a6c", 90), out);
  },
  // Overlapping paper leaves
  3: () => {
    let out = `<rect width="${W}" height="${H}" fill="#dfeadf"/>`;
    const cols = ["#0f5a3c", "#2b8a5b", "#79b98f", "#f1c84b", "#e8f3e6", "#0a3b2a"];
    for (let i = 0; i < 16; i++)
      out += `<path d="M0 0C90-150 90-330 0-470C-90-330-90-150 0 0Z" fill="${cols[i % 6]}" transform="translate(${between(60, 1140) | 0} ${between(700, 980) | 0}) rotate(${between(-65, 65) | 0}) scale(${between(0.8, 1.6).toFixed(2)})"/>`;
    return wrap("", out);
  },
  // Quarter-circle tiles
  4: () => {
    const cols = ["#0b1f3a", "#ff6b35", "#f7c59f", "#1a8fe3", "#efefd0"];
    let out = "";
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 4; x++) {
        const a = (rnd() * 5) | 0;
        const b = (a + 1 + ((rnd() * 4) | 0)) % 5;
        out += `<g transform="translate(${x * 300} ${y * 300}) rotate(${((rnd() * 4) | 0) * 90} 150 150)"><rect width="301" height="301" fill="${cols[a]}"/><path d="M0 0H300A300 300 0 0 1 0 300Z" fill="${cols[b]}"/></g>`;
      }
    return wrap("", out);
  },
  // Glossy spheres
  5: () => {
    let defs = lin("s", "#ffd9e8", "#b7a1ff", 45);
    let out = `<rect width="${W}" height="${H}" fill="url(#s)"/>`;
    [["#ff5c8a", 420, 480, 260], ["#5b3df5", 800, 380, 190], ["#ffb347", 700, 700, 130], ["#ffffff", 240, 220, 90]].forEach(([c, x, y, r], i) => {
      defs += `<radialGradient id="g${i}" cx=".35" cy=".3" r=".8"><stop stop-color="#fff"/><stop offset=".35" stop-color="${c}"/><stop offset="1" stop-color="#2a1050"/></radialGradient>`;
      out += `<ellipse cx="${x + 30}" cy="${y + r + 30}" rx="${r}" ry="${r / 6}" fill="#5b3a99" opacity=".25"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#g${i})"/>`;
    });
    return wrap(defs, out);
  },
  // Flowing contour lines
  6: () => {
    let out = `<rect width="${W}" height="${H}" fill="url(#s)"/>`;
    for (let i = 0; i < 34; i++) {
      const y = i * 32 - 90;
      out += `<path fill="none" stroke="#bff5e6" stroke-opacity="${(0.12 + (i % 6) * 0.11).toFixed(2)}" stroke-width="2.5" d="M-20 ${y + 60}C250 ${y - 120} 430 ${y + 240} 660 ${y + 70}S1000 ${y - 90} 1220 ${y + 120}"/>`;
    }
    return wrap(lin("s", "#063d4a", "#0f8f86", 30), out);
  },
  // Simple portrait shape
  7: () =>
    wrap(
      lin("s", "#ffcf56", "#ff8c61", 80) + lin("b", "#274690", "#1b264f", 90),
      `<rect width="${W}" height="${H}" fill="url(#s)"/><circle cx="600" cy="360" r="330" fill="#fff" opacity=".18"/><path d="M240 900C240 660 400 580 600 580S960 660 960 900Z" fill="url(#b)"/><path d="M530 480h140v120a70 70 0 0 1-140 0Z" fill="#c9805a"/><circle cx="600" cy="370" r="160" fill="#e3a27c"/><path d="M430 370C420 210 520 170 610 175S790 230 770 385C740 330 700 300 640 295 560 300 480 300 430 370Z" fill="#2b1b17"/>`,
    ),
  // Folded ribbons
  8: () => {
    const cols = ["#ff3d2e", "#ff7a59", "#ffd0b8", "#2b0f0e"];
    let out = `<rect width="${W}" height="${H}" fill="#fff1e8"/>`;
    for (let i = 0; i < 9; i++) {
      const x = i * 170 - 200;
      out += `<path d="M${x} 0h150L${x + 330} 450 ${x + 150} 900H${x}L${x + 180} 450Z" fill="${cols[i % 4]}"/>`;
    }
    return wrap("", out);
  },
};

for (const [n, draw] of Object.entries(art)) {
  seed = 97 * Number(n) + 11;
  writeFileSync(`public/art/${n}.svg`, draw());
}
