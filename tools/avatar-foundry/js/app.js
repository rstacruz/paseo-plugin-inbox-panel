// Page state and UI wiring.

const state = { seed: "paseo", shape: "circle" };
const SHELF_SIZE = 16;

const previewEl = document.getElementById("preview");
const captionEl = document.getElementById("caption");
const seedInput = document.getElementById("seed");
const shuffleBtn = document.getElementById("shuffle");
const paletteDotEl = document.getElementById("palette-dot");
const paletteNameEl = document.getElementById("palette-name");
const shapesEl = document.getElementById("shapes");
const statusEl = document.getElementById("status");
const pngBtn = document.getElementById("download-png");
const svgBtn = document.getElementById("download-svg");
const copyBtn = document.getElementById("copy-seed");
const shelfEl = document.getElementById("shelf");
const shuffleGridBtn = document.getElementById("shuffle-grid");

let shelfSeeds = [];

function currentPalette(seed = state.seed) {
  return paletteForSeed(seed);
}

function currentVariant(seed = state.seed) {
  return orbitalVariantForSeed(seed);
}

function paletteSwatch(palette) {
  return `conic-gradient(from 210deg, ${palette.body} 0 42%, ${palette.accent} 42% 66%, ${palette.accent2} 66% 84%, ${palette.light} 84% 100%)`;
}

function renderAll() {
  const seed = state.seed || "seed";
  const palette = currentPalette(seed);
  const variant = currentVariant(seed);

  paletteNameEl.textContent = palette.name;
  paletteDotEl.style.background = paletteSwatch(palette);

  previewEl.innerHTML = renderAvatar({
    palette,
    seed,
    shape: state.shape
  });
  captionEl.textContent = `${variant.name} · “${seed}”`;
}

function setStatus(message) {
  statusEl.textContent = message;
}

function update() {
  setStatus("");
  renderAll();
}

function makeShelfSeeds() {
  const seeds = new Set();
  while (seeds.size < SHELF_SIZE) seeds.add(randomSeed());
  return [...seeds];
}

function updateShelfSelection() {
  for (const tile of shelfEl.querySelectorAll(".tile")) {
    const active = tile.dataset.seed === state.seed;
    tile.classList.toggle("is-active", active);
    if (active) tile.setAttribute("aria-current", "true");
    else tile.removeAttribute("aria-current");
  }
}

function renderShelf() {
  shelfEl.textContent = "";

  for (const seed of shelfSeeds) {
    const palette = paletteForSeed(seed);
    const variant = orbitalVariantForSeed(seed);
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile";
    tile.dataset.seed = seed;
    tile.setAttribute("aria-label", `Load ${variant.name} avatar, seed ${seed}`);

    const art = document.createElement("span");
    art.className = "tile-art";
    art.setAttribute("aria-hidden", "true");
    art.innerHTML = renderAvatar({ palette, seed, shape: state.shape });

    const name = document.createElement("span");
    name.className = "tile-name";
    name.textContent = variant.name;

    const seedLabel = document.createElement("span");
    seedLabel.className = "tile-seed";
    seedLabel.textContent = seed;

    tile.append(art, name, seedLabel);
    tile.addEventListener("click", () => {
      seedInput.value = seed;
      state.seed = seed;
      update();
      updateShelfSelection();
    });

    shelfEl.append(tile);
  }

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

function safeFileName(ext) {
  const seed = (state.seed || "seed")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24) || "seed";
  return `orbital-${currentVariant().id}-${seed}.${ext}`;
}

function exportSvgString() {
  return renderAvatar({
    palette: currentPalette(),
    seed: state.seed || "seed",
    shape: state.shape,
    size: 1024
  });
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
  updateShelfSelection();
});

shuffleBtn.addEventListener("click", () => {
  const next = randomSeed();
  seedInput.value = next;
  state.seed = next;
  update();
  updateShelfSelection();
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

svgBtn.addEventListener("click", () => {
  const name = safeFileName("svg");
  triggerDownload(new Blob([exportSvgString()], { type: "image/svg+xml;charset=utf-8" }), name);
  setStatus(`SVG ready: ${name} — check your downloads.`);
});

pngBtn.addEventListener("click", () => {
  const name = safeFileName("png");
  const blobUrl = URL.createObjectURL(new Blob([exportSvgString()], { type: "image/svg+xml;charset=utf-8" }));
  const image = new Image();
  image.onload = () => {
    try {
      const size = 1024;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("no 2d context");
      context.drawImage(image, 0, 0, size, size);
      URL.revokeObjectURL(blobUrl);
      canvas.toBlob((blob) => {
        if (!blob) {
          setStatus("Could not make the PNG here. Try the SVG instead.");
          return;
        }
        triggerDownload(blob, name);
        setStatus(`PNG ready: ${name} — check your downloads.`);
      }, "image/png");
    } catch (error) {
      URL.revokeObjectURL(blobUrl);
      setStatus("Could not make the PNG here. Try the SVG instead.");
    }
  };
  image.onerror = () => {
    URL.revokeObjectURL(blobUrl);
    setStatus("Could not make the PNG here. Try the SVG instead.");
  };
  image.src = blobUrl;
});

shelfSeeds = makeShelfSeeds();
renderShelf();
seedInput.value = state.seed;
renderAll();
