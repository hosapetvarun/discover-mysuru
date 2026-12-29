import { places, categories } from "../data/places.js";
import { card, markLoadedImages } from "./main.js";
import { icon } from "./icons.js";
import { escapeHtml } from "./utils.js";

const FEATURED_IDS = [
  "mysore-palace",
  "chamundi-hills",
  "brindavan-gardens",
  "st-philomenas-church",
  "mysuru-zoo",
  "karanji-lake",
];

const CATEGORY_IMAGES = {
  Palaces: "assets/images/mysore-palace.jpg",
  Temples: "assets/images/chamundi-hills.jpg",
  Gardens: "assets/images/brindavan-gardens.jpg",
  Museums: "assets/images/railway-museum.jpg",
  Lakes: "assets/images/karanji-lake.jpg",
  Architecture: "assets/images/st-philomenas-church.jpg",
  "Family attractions": "assets/images/mysuru-zoo.jpg",
};

const featuredGrid = document.querySelector("#featured-grid");
if (featuredGrid) {
  const featured = FEATURED_IDS.map((id) => places.find((p) => p.id === id)).filter(Boolean);
  featuredGrid.innerHTML = featured.map((place) => card(place)).join("");
  markLoadedImages(featuredGrid);
}

const categoryGrid = document.querySelector("#category-grid");
if (categoryGrid) {
  categoryGrid.innerHTML = categories
    .map((cat) => {
      const count = places.filter((p) => p.category === cat.key).length;
      const img = CATEGORY_IMAGES[cat.key] || "assets/images/mysore-palace.jpg";
      return `
        <a class="category-card" href="explore.html?category=${encodeURIComponent(cat.key)}">
          <img class="category-bg" src="${escapeHtml(img)}" alt="" width="960" height="640" loading="lazy" decoding="async">
          <span class="category-arrow" aria-hidden="true">${icon("arrow-up-right", 16)}</span>
          <span class="category-content">
            ${icon(cat.icon, 20)}
            <h3>${escapeHtml(cat.key)}</h3>
            <p>${escapeHtml(cat.description)} &middot; ${count} ${count === 1 ? "place" : "places"}</p>
          </span>
        </a>`;
    })
    .join("");
}
