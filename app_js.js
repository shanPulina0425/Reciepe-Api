"use strict";

var API = "https://www.themealdb.com/api/json/v1/1/";

var statusEl = document.getElementById("status");
var resultsEl = document.getElementById("results");
var inputEl = document.getElementById("q");
var btnEl = document.getElementById("btn");
var clearEl = document.getElementById("clear");
var categoryEl = document.getElementById("category");
var areaEl = document.getElementById("area");
var ingredientEl = document.getElementById("ingredient");
var btnIngredientEl = document.getElementById("btnIngredient");
var ingredientsListEl = document.getElementById("ingredientsList");
var btnRandomEl = document.getElementById("btnRandom");
var resultsFooterEl = document.getElementById("resultsFooter");
var countTextEl = document.getElementById("countText");
var loadMoreEl = document.getElementById("loadMore");
var liveToggleEl = document.getElementById("liveToggle");

var PAGE_SIZE = 12;

var currentResults = [];
var renderedCount = 0;

var FALLBACK_IMG = "data:image/svg+xml;utf8," +
  "<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><rect width='100%' height='100%' fill='#eee'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='#999' font-family='sans-serif' font-size='18'>No image</text></svg>";

function escapeHtml(text) {
  var div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

var FKEY = "favorites.v1";

function loadFavs() {
  try {
    var saved = localStorage.getItem(FKEY);
    if (saved) {
      return JSON.parse(saved);
    }
    return [];
  } catch (e) {
    return [];
  }
}

function saveFavs(list) {
  localStorage.setItem(FKEY, JSON.stringify(list));
}

function isFav(id) {
  var favs = loadFavs();
  for (var i = 0; i < favs.length; i++) {
    if (favs[i].idMeal === id) {
      return true;
    }
  }
  return false;
}

function addFav(item) {
  var list = loadFavs();
  var found = false;
  for (var i = 0; i < list.length; i++) {
    if (list[i].idMeal === item.idMeal) {
      found = true;
      break;
    }
  }
  if (!found) {
    list.push({
      idMeal: item.idMeal,
      strMeal: item.strMeal,
      strMealThumb: item.strMealThumb
    });
    saveFavs(list);
  }
}

function removeFav(id) {
  var list = loadFavs();
  var newList = [];
  for (var i = 0; i < list.length; i++) {
    if (list[i].idMeal !== id) {
      newList.push(list[i]);
    }
  }
  saveFavs(newList);
}

function toggleFav(item) {
  if (isFav(item.idMeal)) {
    removeFav(item.idMeal);
  } else {
    addFav(item);
  }
}

function mealCard(meal, isFavorite) {
  var src = meal.strMealThumb;
  var label = "View details for " + meal.strMeal;
  var heartIcon = isFavorite ? "♥" : "♡";
  return '<article class="card" role="button" aria-label="' + escapeHtml(label) + '" data-id="' +
    meal.idMeal + '" data-name="' + escapeHtml(meal.strMeal) + '" data-thumb="' + src + '" tabindex="0">' +
    '<button class="fav-btn" aria-label="Toggle favorite for ' + escapeHtml(meal.strMeal) +
    '" aria-pressed="' + (isFavorite ? "true" : "false") + '">' +
    '<span class="heart">' + heartIcon + '</span>' +
    '</button>' +
    '<div class="thumb">' +
    '<img src="' + src + '" alt="' + escapeHtml(meal.strMeal) + ' photo" loading="lazy" ' +
    'onerror="this.onerror=null;this.src=\'' + FALLBACK_IMG + '\'" />' +
    '</div>' +
    '<div class="body">' +
    '<div class="title">' + escapeHtml(meal.strMeal) + '</div>' +
    '</div>' +
    '</article>';
}

function renderNextPage() {
  var favs = loadFavs();
  var startIndex = renderedCount;
  var endIndex = renderedCount + PAGE_SIZE;
  var nextMeals = currentResults.slice(startIndex, endIndex);
  if (renderedCount === 0) {
    resultsEl.innerHTML = "";
  }
  var html = "";
  for (var i = 0; i < nextMeals.length; i++) {
    var meal = nextMeals[i];
    var isFavorite = false;
    for (var j = 0; j < favs.length; j++) {
      if (favs[j].idMeal === meal.idMeal) {
        isFavorite = true;
        break;
      }
    }
    html += mealCard(meal, isFavorite);
  }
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
  if (!msg) {
    msg = "No meals to show.";
  }
  resultsEl.innerHTML = '<div class="empty">' + msg + '</div>';
  resultsFooterEl.hidden = true;
}

function showSkeleton(count) {
  if (!count) {
    count = 8;
  }
  var html = "";
  for (var i = 0; i < count; i++) {
    html += '<div class="skeleton-card" role="presentation" aria-hidden="true">' +
      '<div class="skel-thumb"></div>' +
      '<div class="skel-body">' +
      '<div class="skel-line"></div>' +
      '<div class="skel-line short"></div>' +
      '</div>' +
      '</div>';
  }
  resultsEl.innerHTML = html;
  resultsFooterEl.hidden = true;
}

resultsEl.addEventListener("click", function (e) {
  var btn = e.target.closest ? e.target.closest(".fav-btn") : null;
  var card = e.target.closest ? e.target.closest(".card") : null;
  if (!card) {
    return;
  }
  if (btn) {
    e.stopPropagation();
    var id = card.getAttribute("data-id");
    var strMeal = card.getAttribute("data-name");
    var strMealThumb = card.getAttribute("data-thumb");
    toggleFav({ idMeal: id, strMeal: strMeal, strMealThumb: strMealThumb });
    var pressed = isFav(id);
    btn.setAttribute("aria-pressed", pressed ? "true" : "false");
    btn.querySelector(".heart").textContent = pressed ? "♥" : "♡";
    statusEl.textContent = pressed ?
      (strMeal + " added to favorites.") :
      (strMeal + " removed from favorites.");
    return;
  }
  openCard(card);
});

resultsEl.addEventListener("keydown", function (e) {
  var card = e.target.closest ? e.target.closest(".card") : null;
  if (!card) {
    return;
  }
  var isSpace = (e.code === "Space" || e.key === " ");
  var isEnter = (e.code === "Enter" || e.key === "Enter");
  if (isEnter || isSpace) {
    e.preventDefault();
    openCard(card);
  }
});

function openCard(card) {
  var id = card.getAttribute("data-id");
  if (id) {
    window.location.href = "meal.html?id=" + id;
  }
}

function setStatus(msg) {
  statusEl.textContent = msg || "";
}

function lockUI(locked) {
  var elements = [
    btnEl, clearEl, categoryEl, areaEl, ingredientEl,
    btnIngredientEl, inputEl, btnRandomEl, loadMoreEl, liveToggleEl
  ];
  for (var i = 0; i < elements.length; i++) {
    if (elements[i]) {
      elements[i].disabled = locked;
    }
  }
}

function fetchJSON(url, callback) {
  fetch(url)
    .then(function (response) {
      if (!response.ok) {
        throw new Error(response.status + " " + response.statusText);
      }
      return response.json();
    })
    .then(function (data) {
      callback(null, data);
    })
    .catch(function (error) {
      callback(error, null);
    });
}

function sampleArray(arr, n) {
  var newArr = arr.slice();
  for (var i = newArr.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var temp = newArr[i];
    newArr[i] = newArr[j];
    newArr[j] = temp;
  }
  return newArr.slice(0, n);
}

function setResults(items, emptyMsg) {
  currentResults = items || [];
  renderedCount = 0;
  if (currentResults.length === 0) {
    showEmpty(emptyMsg);
    return;
  }
  setStatus("");
  renderNextPage();
}

function searchByName(term) {
  var q = term.trim();
  if (!q) {
    setStatus("Please type a meal name.");
    setResults([], "");
    return;
  }
  categoryEl.value = "";
  areaEl.value = "";
  ingredientEl.value = "";
  lockUI(true);
  setStatus("Searching...");
  showSkeleton();
  fetchJSON(API + "search.php?s=" + encodeURIComponent(q), function (error, data) {
    lockUI(false);
    if (error) {
      console.error(error);
      setStatus("Failed to search.");
      showEmpty("");
      return;
    }
    var meals = (data && data.meals) ? data.meals : [];
    setResults(meals, 'No meals found for "' + q + '".');
  });
}

function filterByCategory(cat) {
  var c = cat.trim();
  inputEl.value = "";
  areaEl.value = "";
  ingredientEl.value = "";
  lockUI(true);
  if (!c) {
    setResults([], "Category cleared.");
    lockUI(false);
    return;
  }
  setStatus("Filtering by category: " + c + "...");
  showSkeleton();
  fetchJSON(API + "filter.php?c=" + encodeURIComponent(c), function (error, data) {
    lockUI(false);
    if (error) {
      console.error(error);
      setStatus("Failed to load category.");
      showEmpty("");
      return;
    }
    var meals = (data && data.meals) ? data.meals : [];
    setResults(meals, 'No meals in category "' + c + '".');
  });
}

function filterByArea(area) {
  var a = area.trim();
  inputEl.value = "";
  categoryEl.value = "";
  ingredientEl.value = "";
  lockUI(true);
  if (!a) {
    setResults([], "Area cleared.");
    lockUI(false);
    return;
  }
  setStatus("Filtering by area: " + a + "...");
  showSkeleton();
  fetchJSON(API + "filter.php?a=" + encodeURIComponent(a), function (error, data) {
    lockUI(false);
    if (error) {
      console.error(error);
      setStatus("Failed to load area.");
      showEmpty("");
      return;
    }
    var meals = (data && data.meals) ? data.meals : [];
    setResults(meals, 'No meals in area "' + a + '".');
  });
}

function filterByIngredient(ingredient) {
  var ing = ingredient.trim();
  inputEl.value = "";
  categoryEl.value = "";
  areaEl.value = "";
  lockUI(true);
  if (!ing) {
    setResults([], "Enter an ingredient.");
    lockUI(false);
    return;
  }
  setStatus("Filtering by ingredient: " + ing + "...");
  showSkeleton();
  fetchJSON(API + "filter.php?i=" + encodeURIComponent(ing), function (error, data) {
    lockUI(false);
    if (error) {
      console.error(error);
      setStatus("Failed to load ingredient results.");
      showEmpty("");
      return;
    }
    var meals = (data && data.meals) ? data.meals : [];
    setResults(meals, 'No meals for ingredient "' + ing + '".');
  });
}

function randomMeal() {
  lockUI(true);
  setStatus("Picking a tasty random meal...");
  showSkeleton(4);
  fetchJSON(API + "random.php", function (error, data) {
    lockUI(false);
    if (error) {
      console.error(error);
      setStatus("Failed to get a random meal.");
      showEmpty("");
      return;
    }
    var meal = (data && data.meals && data.meals[0]) ? data.meals[0] : null;
    if (!meal) {
      setResults([], "Could not get a random meal.");
      return;
    }
    window.location.href = "meal.html?id=" + encodeURIComponent(meal.idMeal);
  });
}

function showFeatured() {
  setStatus("Loading featured recipes...");
  showSkeleton();
  fetchJSON(API + "randomselection.php", function (error, data) {
    if (!error && data && data.meals && data.meals.length > 0) {
      var meals = data.meals;
      var pick = (meals.length > 12) ? sampleArray(meals, 12) : meals;
      setResults(pick, "No featured recipes right now.");
      setStatus("Featured recipes");
      return;
    }
    fetchJSON(API + "filter.php?c=Breakfast", function (error2, data2) {
      if (!error2 && data2 && data2.meals && data2.meals.length > 0) {
        var meals2 = data2.meals;
        setResults(sampleArray(meals2, 12), "No featured recipes right now.");
        setStatus("Breakfast picks");
        return;
      }
      var uniq = {};
      var finalMeals = [];
      var attempts = 0;
      var maxAttempts = 18;
      function getRandomMeal() {
        if (attempts >= maxAttempts || finalMeals.length >= 12) {
          if (finalMeals.length > 0) {
            setResults(finalMeals, "No featured recipes right now.");
            setStatus("Featured recipes");
          } else {
            setStatus("Could not load featured recipes.");
            showEmpty("No recipes available right now.");
          }
          return;
        }
        attempts++;
        fetchJSON(API + "random.php", function (error3, data3) {
          var meal = (data3 && data3.meals && data3.meals[0]) ? data3.meals[0] : null;
          if (meal && !uniq[meal.idMeal]) {
            uniq[meal.idMeal] = true;
            finalMeals.push(meal);
          }
          getRandomMeal();
        });
      }
      getRandomMeal();
    });
  });
}

function loadFilters() {
  setStatus("Loading filters...");
  var catsLoaded = false;
  var areasLoaded = false;
  var ingsLoaded = false;
  function checkComplete() {
    if (catsLoaded && areasLoaded && ingsLoaded) {
      showFeatured();
    }
  }
  fetchJSON(API + "list.php?c=list", function (error, data) {
    var cats = (data && data.meals) ? data.meals : [];
    var html = '<option value="">Category: All</option>';
    for (var i = 0; i < cats.length; i++) {
      var catName = cats[i].strCategory;
      html += '<option value="' + escapeHtml(catName) + '">' + escapeHtml(catName) + '</option>';
    }
    categoryEl.innerHTML = html;
    catsLoaded = true;
    checkComplete();
  });
  fetchJSON(API + "list.php?a=list", function (error, data) {
    var areas = (data && data.meals) ? data.meals : [];
    var html = '<option value="">Area: All</option>';
    for (var i = 0; i < areas.length; i++) {
      var areaName = areas[i].strArea;
      html += '<option value="' + escapeHtml(areaName) + '">' + escapeHtml(areaName) + '</option>';
    }
    areaEl.innerHTML = html;
    areasLoaded = true;
    checkComplete();
  });
  fetchJSON(API + "list.php?i=list", function (error, data) {
    var ings = (data && data.meals) ? data.meals : [];
    var html = "";
    var maxIngs = Math.min(ings.length, 500);
    for (var i = 0; i < maxIngs; i++) {
      var raw = ings[i].strIngredient ? ings[i].strIngredient.trim() : "";
      if (raw) {
        var snake = raw.toLowerCase().replace(/\s+/g, "_");
        html += '<option value="' + escapeHtml(snake) + '" label="' + escapeHtml(raw) + '"></option>';
      }
    }
    ingredientsListEl.innerHTML = html;
    ingsLoaded = true;
    checkComplete();
  });
}

function debounce(func, delay) {
  var timeout;
  return function () {
    var context = this;
    var args = arguments;
    clearTimeout(timeout);
    timeout = setTimeout(function () {
      func.apply(context, args);
    }, delay);
  };
}

var debouncedLiveSearch = debounce(function (val) {
  var q = val.trim();
  if (q.length < 2) {
    setResults([], "");
    showFeatured();
    return;
  }
  searchByName(q);
}, 500);

btnEl.addEventListener("click", function () {
  searchByName(inputEl.value);
});

inputEl.addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    searchByName(inputEl.value);
  }
});

inputEl.addEventListener("input", function () {
  if (!liveToggleEl.checked) {
    return;
  }
  categoryEl.value = "";
  areaEl.value = "";
  ingredientEl.value = "";
  debouncedLiveSearch(inputEl.value);
});

clearEl.addEventListener("click", function () {
  inputEl.value = "";
  categoryEl.value = "";
  areaEl.value = "";
  ingredientEl.value = "";
  setResults([], "");
  showFeatured();
});

categoryEl.addEventListener("change", function () {
  filterByCategory(categoryEl.value);
});

areaEl.addEventListener("change", function () {
  filterByArea(areaEl.value);
});

btnIngredientEl.addEventListener("click", function () {
  filterByIngredient(ingredientEl.value);
});

ingredientEl.addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    filterByIngredient(ingredientEl.value);
  }
});

btnRandomEl.addEventListener("click", randomMeal);

loadMoreEl.addEventListener("click", function () {
  renderNextPage();
});

loadFilters();

var mainEl = document.getElementById("main");
if (mainEl && typeof mainEl.focus === "function") {
  mainEl.focus();
}
