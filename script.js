const $ = (selector) => document.querySelector(selector);

const state = {
  currentSong: null,
  audioTimer: null,
  remixTimer: null,
};

const words = {
  warm: ["lumina casei", "dorul se întoarce", "bunătate vie"],
  names: ["Steaua drumului", "Colindul din zori", "Casa cu flori", "Lumina Crăciunului"],
};

function titleFromDescription(description) {
  const text = description.toLowerCase();
  if (text.includes("bunici") || text.includes("acasă") || text.includes("casă")) return "Lumina din casa noastră";
  if (text.includes("prieten") || text.includes("iubire")) return "Iubiți sub stea";
  if (text.includes("copi")) return "Cântec de copilărie";
  return words.names[Math.floor(Math.random() * words.names.length)];
}

function generateSong(description, type, style, tone) {
  const key = description.trim();
  const focus = key.length > 45 ? key.slice(0, 45).trim() + "…" : key;
  const title = titleFromDescription(key);
  const choruses = {
    cald: ["Vino, iarnă blândă, cu lumină-n prag,", "să-ncălzim poveștile de drag."],
    melancolic: ["Sub lumina rece, un dor ne cheamă acasă,", "iar inimile caută o cale frumoasă."],
    jovial: ["Hai, toți la veselie, clopotele sună,", "să umple casa vesela și bună."],
    sacr: ["Steaua sfântă luminează calea spre casă,", "iar pacea Coboriți de sus ne spune povestea."],
  };
  const c = choruses[tone];
  const opening = {
    colinda: "Din depărtări călătorim, cu steaua-nainte,\nAducem colind de bucurie și zâmbete înainte.",
    uratura: "Stați puțin, bunii mei, să cântăm la masă,\nca oricine să se bucure și să-și găsească pacea.",
    "semănătoare": "Semănăm cu iubire în pământul rece,\nca să răsară în suflet grâu curat și pace.",
    cantec: "Noaptea se aprinde în vitralii de stele,\niar muzica pășește ușor peste toate casele.",
  }[type];
  const lyrics = `[INTRO]\n${opening}\n\n[VERSET]\n${focus}\nse aude în glasul unui iarnă adormite,\n${style === "traditional" ? "din straiele strămoșilor" : "cu o nouă melodie"} ne strălucim toate nălucile.\n\n[REFREN]\n${c[0]}\n${c[1]}\n  Bucurie, pace, de mâncare și cântec,\nCrăciun fericit în casa cu lumină!\n\n[OUTRO]\nIar zâmbetul nostru să rămână prin an,\nca un cântec cald, de la suflet, la suflet!`;
  return { id: crypto.randomUUID(), title, lyrics, style, tone, type, description: key, createdAt: Date.now() };
}

function showView(view) {
  document.querySelectorAll(".view").forEach((el) => el.classList.remove("active"));
  document.querySelectorAll(".nav-tab").forEach((el) => el.classList.remove("active"));
  $(`#${view}-view`).classList.add("active");
  document.querySelector(`[data-view="${view}"]`).classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function formatStyle(type, style) {
  const names = { traditional: "Tradițional", folk: "Folk", pop: "Pop", acustic: "Acustic", electro: "Electro-folk" };
  return `${names[style] || style} • ${type}`;
}

function setLoading(button, loading) {
  button.classList.toggle("loading", loading);
  button.disabled = loading;
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function renderResult(song) {
  state.currentSong = song;
  $("#song-title").textContent = song.title;
  $("#track-title").textContent = song.title;
  $("#track-style").textContent = formatStyle("Colindă", song.style);
  $("#lyrics").textContent = song.lyrics;
  $("#result").classList.remove("hidden");
  $("#result").scrollIntoView({ behavior: "smooth", block: "start" });
}

function getLibrary() {
  return JSON.parse(localStorage.getItem("colinda-library") || "[]");
}

function saveSong(song) {
  const library = getLibrary();
  if (!library.some((item) => item.id === song.id)) library.unshift(song);
  localStorage.setItem("colinda-library", JSON.stringify(library));
  showToast("Cântecul a fost salvat");
  renderLibrary();
}

function renderLibrary() {
  const library = getLibrary();
  const grid = $("#library-grid");
  if (!library.length) {
    grid.innerHTML = '<div class="empty-library">Nu ai cântări salvate încă.</div>';
    return;
  }
  grid.innerHTML = library.map((song) => `
    <article class="library-card" data-id="${song.id}">
      <span class="eyebrow">${formatStyle(song.type, song.style)}</span>
      <h3>${escapeHtml(song.title)}</h3>
      <p>${escapeHtml(song.description)}</p>
    </article>`).join("");
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function synthesize(song, playButton, progressSelector, durationSelector, timerKey) {
  clearInterval(state[timerKey]);
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(song.lyrics.replace(/\[.*?\]/g, ""));
  utterance.lang = "ro-RO";
  utterance.rate = song.style === "pop" ? 1.05 : 0.92;
  speechSynthesis.speak(utterance);

  let elapsed = 0;
  const total = 42;
  playButton.textContent = "Ⅱ";
  state[timerKey] = setInterval(() => {
    elapsed++;
    $(progressSelector).style.width = `${Math.min(100, elapsed / total * 100)}%`;
    if (durationSelector) $(durationSelector).textContent = `0:${String(elapsed).padStart(2, "0")}`;
    if (elapsed >= total) {
      clearInterval(state[timerKey]);
      playButton.textContent = "▶";
      $(progressSelector).style.width = "0";
    }
  }, 1000);
  utterance.onend = () => {
    clearInterval(state[timerKey]);
    playButton.textContent = "▶";
  };
}

$("#description").addEventListener("input", (event) => {
  $("#char-count").textContent = event.target.value.length;
});

document.querySelectorAll(".nav-tab").forEach((tab) => {
  tab.addEventListener("click", () => showView(tab.dataset.view));
});

$("#generator-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const button = event.submitter;
  setLoading(button, true);
  setTimeout(() => {
    const song = generateSong($("#description").value, $("#type").value, $("#style").value, $("#tone").value);
    renderResult(song);
    setLoading(button, false);
  }, 650);
});

$("#copy-button").addEventListener("click", async () => {
  await navigator.clipboard.writeText(`${state.currentSong.title}\n\n${state.currentSong.lyrics}`);
  showToast("Versurile au fost copiate");
});
$("#save-button").addEventListener("click", () => saveSong(state.currentSong));
$("#open-remix-button").addEventListener("click", () => {
  $("#remix-lyrics").value = state.currentSong.lyrics;
  showView("remix");
});
$("#play-button").addEventListener("click", () => synthesize(state.currentSong, $("#play-button"), "#progress-fill", "#duration", "audioTimer"));

$("#remix-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const button = event.submitter;
  setLoading(button, true);
  setTimeout(() => {
    const original = $("#remix-lyrics").value;
    const style = $("#remix-style").value;
    const tempo = $("#remix-tempo").value;
    const cleanLines = original.split("\n").filter((line) => line.trim()).slice(0, 24);
    const lyrics = cleanLines.map((line, index) => index % 4 === 3 ? `${line}\nDă-i viață, remix, cu ritm și lumină!` : line).join("\n");
    const song = { id: crypto.randomUUID(), title: "Remix de Crăciun", lyrics, style, type: `Remix • ${tempo} BPM`, description: original.slice(0, 120), createdAt: Date.now() };
    $("#remix-title").textContent = song.title;
    $("#remix-track-title").textContent = song.title;
    $("#remix-track-style").textContent = `${style} • ${tempo} BPM`;
    $("#remix-output").textContent = lyrics;
    $("#remix-result").classList.remove("hidden");
    state.currentRemix = song;
    setLoading(button, false);
  }, 650);
});

$("#remix-play-button").addEventListener("click", () => synthesize(state.currentRemix, $("#remix-play-button"), "#remix-progress", null, "remixTimer"));
$("#save-remix-button").addEventListener("click", () => state.currentRemix && saveSong(state.currentRemix));
$("#library-grid").addEventListener("click", (event) => {
  const card = event.target.closest(".library-card");
  if (!card) return;
  const song = getLibrary().find((item) => item.id === card.dataset.id);
  if (!song) return;
  if (song.type.startsWith("Remix")) {
    $("#remix-title").textContent = song.title;
    $("#remix-track-title").textContent = song.title;
    $("#remix-track-style").textContent = formatStyle(song.type, song.style);
    $("#remix-output").textContent = song.lyrics;
    $("#remix-result").classList.remove("hidden");
    state.currentRemix = song;
    showView("remix");
  } else {
    renderResult(song);
    showView("create");
  }
});

renderLibrary();
