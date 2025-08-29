var API = "https://www.themealdb.com/api/json/v1/1/";
var statusEl = document.getElementById("status");
var articleEl = document.getElementById("meal");
var titleEl = document.getElementById("title");
var heroEl = document.getElementById("hero");
var catEl = document.getElementById("category");
var areaEl = document.getElementById("area");
var tagsWrap = document.getElementById("tagsWrap");
var tagsEl = document.getElementById("tags");
var ingEl = document.getElementById("ingredients");
var instEl = document.getElementById("instructions");
var videoWrap = document.getElementById("videoWrap");
var ytEl = document.getElementById("youtube");
var favToggle = document.getElementById("favToggle");
var printBtn = document.getElementById("printBtn");

var FALLBACK_IMG = "data:image/svg+xml;utf8," +
  "<svg xmlns='http://www.w3.org/2000/svg' width='800' height='400'><rect width='100%' height='100%' fill='#eee'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='#999' font-family='sans-serif' font-size='22'>No image</text></svg>";

function escapeHtml(text) {
  if (!text) return "";
  var div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function getIdFromURL() {
  var id = new URLSearchParams(window.location.search).get("id");
  return id ? id.trim() : "";
}

function pairIngredients(meal) {
  var list = [];
  for (var i = 1; i <= 20; i++) {
    var ing = meal["strIngredient" + i];
    var mea = meal["strMeasure" + i];
    ing = ing ? ing.trim() : "";
    mea = mea ? mea.trim() : "";
    if (!ing) continue;
    list.push(mea ? ing + " — " + mea : ing);
  }
  return list;
}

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

function addFav(item) {
  var list = loadFavs();
  for (var i = 0; i < list.length; i++) if (list[i].idMeal === item.idMeal) return;
  list.push({ idMeal: item.idMeal, strMeal: item.strMeal, strMealThumb: item.strMealThumb });
  saveFavs(list);
}

function removeFav(id) {
  var list = loadFavs();
  var newList = [];
  for (var i = 0; i < list.length; i++) if (list[i].idMeal !== id) newList.push(list[i]);
  saveFavs(newList);
}

function updateFavUI(id) {
  var pressed = isFav(id);
  favToggle.setAttribute("aria-pressed", pressed ? "true" : "false");
  favToggle.textContent = pressed ? "♥" : "♡";
}

function renderMeal(meal) {
  titleEl.textContent = meal.strMeal || "Meal";
  heroEl.src = meal.strMealThumb || FALLBACK_IMG;
  heroEl.alt = (meal.strMeal || "Meal") + " photo";
  heroEl.onerror = function () { heroEl.onerror = null; heroEl.src = FALLBACK_IMG; };
  catEl.textContent = meal.strCategory || "—";
  areaEl.textContent = meal.strArea || "—";

  if (meal.strTags) {
    var tagsList = meal.strTags.split(",");
    var html = "";
    for (var i = 0; i < tagsList.length; i++) {
      var t = tagsList[i].trim();
      if (t) html += '<span class="pill">' + escapeHtml(t) + "</span>";
    }
    if (html) {
      tagsEl.innerHTML = html;
      tagsWrap.hidden = false;
    } else {
      tagsWrap.hidden = true;
    }
  } else {
    tagsWrap.hidden = true;
  }

  var ingredients = pairIngredients(meal);
  var ingHtml = "";
  for (var k = 0; k < ingredients.length; k++) ingHtml += "<li>" + escapeHtml(ingredients[k]) + "</li>";
  ingEl.innerHTML = ingHtml;

  instEl.textContent = meal.strInstructions || "—";

  if (meal.strYoutube) {
    ytEl.href = meal.strYoutube;
    ytEl.textContent = "Watch on YouTube";
    videoWrap.hidden = false;
  } else {
    videoWrap.hidden = true;
  }

  updateFavUI(meal.idMeal);

  favToggle.onclick = function () {
    if (isFav(meal.idMeal)) {
      removeFav(meal.idMeal);
      statusEl.textContent = meal.strMeal + " removed from favorites.";
    } else {
      addFav({ idMeal: meal.idMeal, strMeal: meal.strMeal, strMealThumb: meal.strMealThumb });
      statusEl.textContent = meal.strMeal + " added to favorites.";
    }
    updateFavUI(meal.idMeal);
  };

  var srcLine = document.querySelector(".print-source");
  if (!srcLine) {
    srcLine = document.createElement("div");
    srcLine.className = "print-source";
    articleEl.parentNode.insertBefore(srcLine, articleEl.nextSibling);
  }
  srcLine.textContent = "Source: " + window.location.href;

  statusEl.textContent = "Loaded.";
  articleEl.hidden = false;
  document.getElementById("main").focus();
}

function loadMeal() {
  var id = getIdFromURL();
  if (!id) {
    statusEl.textContent = "Missing meal id.";
    return;
  }
  statusEl.textContent = "Loading...";
  fetch(API + "lookup.php?i=" + encodeURIComponent(id))
    .then(function (r) {
      if (!r.ok) throw new Error(r.status + " " + r.statusText);
      return r.json();
    })
    .then(function (data) {
      var meal = data && data.meals && data.meals[0] ? data.meals[0] : null;
      if (!meal) {
        statusEl.textContent = "Meal not found.";
        return;
      }
      renderMeal(meal);
    })
    .catch(function () {
      statusEl.textContent = "Failed to load meal. Please try again.";
    });
}

loadMeal();

if (printBtn) {
  printBtn.addEventListener("click", function () {
    window.print();
  });
}
