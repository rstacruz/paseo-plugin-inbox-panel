// Page state and UI wiring.

const state = { seed: "hello", shape: "rounded" };
const SHELF_SIZE = 16;
const PREVIEW_SIZE = 720;
const PREVIEW_FIELD_RES = 288;
const TILE_SIZE = 240;
const TILE_FIELD_RES = 112;
const EXPORT_SIZE = 1024;
const EXPORT_FIELD_RES = 512;

const previewCanvas = document.getElementById("preview");
const captionEl = document.getElementById("caption");
const seedInput = document.getElementById("seed");
const shuffleBtn = document.getElementById("shuffle");
const paletteDotEl = document.getElementById("palette-dot");
const paletteNameEl = document.getElementById("palette-name");
const shapesEl = document.getElementById("shapes");
const statusEl = document.getElementById("status");
const pngBtn = document.getElementById("download-png");
const copyBtn = document.getElementById("copy-seed");
const shelfEl = document.getElementById("shelf");
const shuffleGridBtn = document.getElementById("shuffle-grid");

let shelfSeeds = [];

function paletteSwatch(palette) {
  const step = 100 / palette.stops.length;
  const parts = palette.stops.map(
    (stop, index) => `${stop} ${index * step}% ${(index + 1) * step}%`
  );
  return `conic-gradient(from 210deg, ${parts.join(", ")})`;
}

function renderStage() {
  const seed = state.seed || "seed";
  const info = describeSeed(seed);

  paletteNameEl.textContent = info.palette.name;
  paletteDotEl.style.background = paletteSwatch(info.palette);

  renderAvatar(previewCanvas, {
    seed,
    shape: state.shape,
    size: PREVIEW_SIZE,
    fieldRes: PREVIEW_FIELD_RES
  });
  previewCanvas.setAttribute("aria-label", `${info.field.name} gradient avatar with seed ${seed}`);
  captionEl.textContent = `${info.field.name} · “${seed}”`;
}

function updateShelfSelection() {
  for (const tile of shelfEl.querySelectorAll(".tile")) {
    const active = tile.dataset.seed === state.seed;
    tile.classList.toggle("is-active", active);
    if (active) tile.setAttribute("aria-current", "true");
    else tile.removeAttribute("aria-current");
  }
}

function setStatus(message) {
  statusEl.textContent = message;
}

function update() {
  setStatus("");
  renderStage();
  updateShelfSelection();
}

function randomSeed() {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  if (globalThis.crypto && globalThis.crypto.getRandomValues) {
    const values = new Uint32Array(8);
    globalThis.crypto.getRandomValues(values);
    for (const value of values) out += chars[value % chars.length];
  } else {
    for (let i = 0; i < 8; i++) out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function makeShelfSeeds() {
  const seeds = new Set();
  while (seeds.size < SHELF_SIZE) seeds.add(randomSeed());
  return [...seeds];
}

function renderShelf() {
  shelfEl.textContent = "";

  for (const seed of shelfSeeds) {
    const info = describeSeed(seed);
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile";
    tile.dataset.seed = seed;
    tile.setAttribute("aria-label", `Load ${info.field.name} gradient avatar, seed ${seed}`);

    const art = document.createElement("span");
    art.className = "tile-art";

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    renderAvatar(canvas, {
      seed,
      shape: state.shape,
      size: TILE_SIZE,
      fieldRes: TILE_FIELD_RES
    });
    art.append(canvas);

    const name = document.createElement("span");
    name.className = "tile-name";
    name.textContent = info.field.name;

    const seedLabel = document.createElement("span");
    seedLabel.className = "tile-seed";
    seedLabel.textContent = seed;

    tile.append(art, name, seedLabel);
    tile.addEventListener("click", () => {
      seedInput.value = seed;
      state.seed = seed;
      update();
    });

    shelfEl.append(tile);
  }

  updateShelfSelection();
}

function safeFileName(ext) {
  const seed =
    (state.seed || "seed")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 24) || "seed";
  const field = describeSeed(state.seed || "seed").field.id;
  return `mesh-${field}-${seed}.${ext}`;
}

function triggerDownload(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

SHAPES.forEach((shape) => {
  const label = document.createElement("label");
  label.className = "seg-option";

  const input = document.createElement("input");
  input.type = "radio";
  input.name = "shape";
  input.value = shape.id;
  input.checked = shape.id === state.shape;
  input.setAttribute("aria-label", `${shape.label} shape`);

  const text = document.createElement("span");
  text.textContent = shape.label;

  input.addEventListener("change", () => {
    if (!input.checked) return;
    state.shape = shape.id;
    update();
    renderShelf();
  });

  label.append(input, text);
  shapesEl.append(label);
});

seedInput.addEventListener("input", () => {
  state.seed = seedInput.value.trim() || "seed";
  update();
});

shuffleBtn.addEventListener("click", () => {
  const next = randomSeed();
  seedInput.value = next;
  state.seed = next;
  update();
});

shuffleGridBtn.addEventListener("click", () => {
  shelfSeeds = makeShelfSeeds();
  renderShelf();
});

copyBtn.addEventListener("click", async () => {
  const text = state.seed || "seed";
  try {
    await navigator.clipboard.writeText(text);
    setStatus("Seed copied.");
    return;
  } catch (error) {
    seedInput.focus();
    seedInput.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (copyError) {
      copied = false;
    }
    setStatus(copied ? "Seed copied." : "Could not copy automatically. The seed is selected in the field.");
  }
});

pngBtn.addEventListener("click", () => {
  const name = safeFileName("png");
  const canvas = document.createElement("canvas");
  renderAvatar(canvas, {
    seed: state.seed || "seed",
    shape: state.shape,
    size: EXPORT_SIZE,
    fieldRes: EXPORT_FIELD_RES
  });

  canvas.toBlob((blob) => {
    if (!blob) {
      setStatus("Could not make the PNG here. Try again.");
      return;
    }
    triggerDownload(blob, name);
    setStatus(`PNG ready: ${name} — check your downloads.`);
  }, "image/png");
});

shelfSeeds = makeShelfSeeds();
renderShelf();
seedInput.value = state.seed;
renderStage();
