const API_URL = "https://v2.jokeapi.dev/joke/Any?safe-mode&lang=en";

const counterEl = document.getElementById("counter");
const setupEl = document.getElementById("setup");
const deliveryEl = document.getElementById("delivery");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const favBtn = document.getElementById("favBtn");
const copyBtn = document.getElementById("copyBtn");
const toastEl = document.getElementById("toast");
const favListEl = document.getElementById("favList");

let history = [];   // all jokes shown in this session
let index = -1;     // position in history
let favorites = loadFavorites();
let toastTimer;

function loadFavorites() {
  try {
    return JSON.parse(localStorage.getItem("favoriteJokes")) || [];
  } catch (e) {
    return [];
  }
}

function saveFavorites() {
  try {
    localStorage.setItem("favoriteJokes", JSON.stringify(favorites));
  } catch (e) { /* storage unavailable */ }
}

function toText(joke) {
  return joke.type === "twopart" ? joke.setup + "\n" + joke.delivery : joke.joke;
}

async function fetchJoke() {
  const response = await fetch(API_URL);
  if (!response.ok) throw new Error("Network error");
  const data = await response.json();
  if (data.error) throw new Error(data.message || "API error");
  return { id: data.id, type: data.type, joke: data.joke, setup: data.setup, delivery: data.delivery };
}

async function showNext() {
  if (index < history.length - 1) {
    index++;
    render();
    return;
  }
  nextBtn.disabled = true;
  setupEl.textContent = "Loading…";
  deliveryEl.textContent = "";
  try {
    const joke = await fetchJoke();
    history.push(joke);
    index = history.length - 1;
  } catch (err) {
    showToast("Couldn't load a joke. Check your connection and try again.");
    if (index === -1) setupEl.textContent = "Press “Next” to get a joke";
  }
  nextBtn.disabled = false;
  render();
}

function showPrev() {
  if (index > 0) {
    index--;
    render();
  }
}

function currentJoke() {
  return history[index];
}

function isFavorite(joke) {
  return favorites.some(f => f.id === joke.id);
}

function render() {
  const joke = currentJoke();
  prevBtn.disabled = index <= 0;
  favBtn.disabled = copyBtn.disabled = !joke;
  if (joke) {
    counterEl.textContent = "Joke " + (index + 1) + " of " + history.length;
    if (joke.type === "twopart") {
      setupEl.textContent = joke.setup;
      deliveryEl.textContent = joke.delivery;
    } else {
      setupEl.textContent = joke.joke;
      deliveryEl.textContent = "";
    }
    const fav = isFavorite(joke);
    favBtn.textContent = fav ? "♥ In favorites" : "♡ Add to favorites";
    favBtn.classList.toggle("active", fav);
  }
  renderFavorites();
}

function toggleFavorite() {
  const joke = currentJoke();
  if (!joke) return;
  if (isFavorite(joke)) {
    favorites = favorites.filter(f => f.id !== joke.id);
    showToast("Removed from favorites");
  } else {
    favorites.push({ id: joke.id, text: toText(joke) });
    showToast("Added to favorites");
  }
  saveFavorites();
  render();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  showToast("Copied!");
}

function renderFavorites() {
  favListEl.innerHTML = "";
  if (favorites.length === 0) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "No favorites yet. Tap ♡ on a joke you like.";
    favListEl.appendChild(li);
    return;
  }
  favorites.forEach(fav => {
    const li = document.createElement("li");
    const text = document.createElement("span");
    text.className = "fav-text";
    text.textContent = fav.text;

    const copy = document.createElement("button");
    copy.className = "mini";
    copy.textContent = "Copy";
    copy.addEventListener("click", () => copyText(fav.text));

    const remove = document.createElement("button");
    remove.className = "mini";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
      favorites = favorites.filter(f => f.id !== fav.id);
      saveFavorites();
      render();
    });

    li.append(text, copy, remove);
    favListEl.appendChild(li);
  });
}

function showToast(message) {
  toastEl.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.textContent = ""; }, 2200);
}

prevBtn.addEventListener("click", showPrev);
nextBtn.addEventListener("click", showNext);
favBtn.addEventListener("click", toggleFavorite);
copyBtn.addEventListener("click", () => currentJoke() && copyText(toText(currentJoke())));

render();
showNext();