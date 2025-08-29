var resultsEl = document.getElementById("results");
var statusEl = document.getElementById("status");
var clearFavsEl = document.getElementById("clearFavs");
var resultsFooterEl = document.getElementById("resultsFooter");
var countTextEl = document.getElementById("countText");
var loadMoreEl = document.getElementById("loadMore");

var PAGE_SIZE = 12;
var currentResults = [];
var renderedCount = 0;

var FALLBACK_IMG = "data:image/svg+xml;utf8," +
  "<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><rect width='100%' height='100%' fill='#eee'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='#999' font-family='sans-serif' font-size='18'>No image</text></svg>";

var FKEY = "favorites.v1";

function loadFavs() {
  try {
    var saved = localStorage.getItem(FKEY);
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    return [];
  }
}

function saveFavs(list) {
  localStorage.setItem(FKEY, JSON.stringify(list));
}

function isFav(id) {
  var favs = loadFavs();
  for (var i = 0; i < favs.length; i++) if (favs[i].idMeal === id) return true;
  return false;
}

function removeFav(id) {
  var list = loadFavs();
  var out = [];
  for (var i = 0; i < list.length; i++) if (list[i].idMeal !== id) out.push(list[i]);
  saveFavs(out);
}

function escapeHtml(text) {
  var div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function mealCard(meal) {
  var src = meal.strMealThumb;
  var label = "View details for " + meal.strMeal;
  var isFavorite = isFav(meal.idMeal);
  var heartIcon = isFavorite ? "♥" : "♡";
  return '<article class="card" role="button" aria-label="' + escapeHtml(label) + '" data-id="' +
    meal.idMeal + '" data-name="' + escapeHtml(meal.strMeal) + '" data-thumb="' + src + '" tabindex="0">' +
    '<button class="fav-btn" aria-label="Remove from favorites ' + escapeHtml(meal.strMeal) +
    '" aria-pressed="' + (isFavorite ? "true" : "false") + '">' +
    '<span class="heart">' + heartIcon + '</span>' +
    "</button>" +
    '<div class="thumb">' +
    '<img src="' + src + '" alt="' + escapeHtml(meal.strMeal) + ' photo" loading="lazy" ' +
    "onerror=\"this.onerror=null;this.src='" + FALLBACK_IMG + "'\" />" +
    "</div>" +
    '<div class="body">' +
    '<div class="title">' + escapeHtml(meal.strMeal) + "</div>" +
    "</div>" +
    "</article>";
}

function renderNextPage() {
  var nextMeals = currentResults.slice(renderedCount, renderedCount + PAGE_SIZE);
  if (renderedCount === 0) resultsEl.innerHTML = "";
  var html = "";
  for (var i = 0; i < nextMeals.length; i++) html += mealCard(nextMeals[i]);
  resultsEl.insertAdjacentHTML("beforeend", html);
  renderedCount += nextMeals.length;
  if (currentResults.length === 0) {
    resultsFooterEl.hidden = true;
    return;
  }
  countTextEl.textContent = "Showing " + renderedCount + " of " + currentResults.length;
  resultsFooterEl.hidden = false;
  loadMoreEl.disabled = renderedCount >= currentResults.length;
  loadMoreEl.textContent = renderedCount >= currentResults.length ? "" : "Load more";
}

function showEmpty(msg) {
  resultsEl.innerHTML = '<div class="empty">' + (msg || "No favorites yet. Click ♥ on any meal to add.") + "</div>";
  resultsFooterEl.hidden = true;
}

function setResults(items, emptyMsg) {
  currentResults = items || [];
  renderedCount = 0;
  if (currentResults.length === 0) {
    showEmpty(emptyMsg);
    return;
  }
  statusEl.textContent = "";
  renderNextPage();
}

resultsEl.addEventListener("click", function (e) {
  var btn = e.target.closest(".fav-btn");
  var card = e.target.closest(".card");
  if (!card) return;
  if (btn) {
    e.stopPropagation();
    var id = card.getAttribute("data-id");
    var name = card.getAttribute("data-name");
    if (isFav(id)) {
      removeFav(id);
      statusEl.textContent = name + " removed from favorites.";
      var newResults = [];
      for (var i = 0; i < currentResults.length; i++) if (currentResults[i].idMeal !== id) newResults.push(currentResults[i]);
      currentResults = newResults;
      renderedCount = 0;
      setResults(currentResults, "No favorites yet. Click ♥ on any meal to add.");
    }
    return;
  }
  var idOpen = card.getAttribute("data-id");
  if (idOpen) window.location.href = "meal.html?id=" + encodeURIComponent(idOpen);
});

resultsEl.addEventListener("keydown", function (e) {
  var card = e.target.closest(".card");
  if (!card) return;
  var isSpace = e.code === "Space" || e.key === " ";
  var isEnter = e.code === "Enter" || e.key === "Enter";
  if (isEnter || isSpace) {
    e.preventDefault();
    var id = card.getAttribute("data-id");
    if (id) window.location.href = "meal.html?id=" + encodeURIComponent(id);
  }
});

clearFavsEl.addEventListener("click", function () {
  saveFavs([]);
  statusEl.textContent = "Favorites cleared.";
  setResults([], "Favorites cleared.");
});

loadMoreEl.addEventListener("click", function () {
  renderNextPage();
});

function init() {
  var favs = loadFavs();
  var count = favs.length;
  statusEl.textContent = count > 0 ? "You have " + count + " favorite" + (count > 1 ? "s" : "") + "." : "No favorites saved yet.";
  setResults(favs, "No favorites yet. Click ♥ on any meal to add.");
  document.getElementById("main").focus();
}

init();
