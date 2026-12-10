(function () {
  "use strict";

  const products = window.URL36_PRODUCTS || [];
  const affiliateTag = "shivazon09-21";

  function amazonLink(term) {
    return "https://www.amazon.in/s?k=" + encodeURIComponent(term) + "&tag=" + affiliateTag;
  }

  function safe(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char];
    });
  }

  const grid = document.getElementById("market-product-grid");
  const searchInput = document.getElementById("market-search-input");
  const searchForm = document.getElementById("market-search");
  const count = document.getElementById("market-product-count");
  const empty = document.getElementById("market-empty");

  function renderProducts(list) {
    if (!grid) return;
    grid.innerHTML = list.map(function (p) {
      return `
        <article class="market-product-card">
          <a class="market-product-link" href="/product.html?id=${encodeURIComponent(p.id)}">
            <div class="market-product-art" aria-hidden="true">${safe(p.icon)}</div>
            <div class="market-product-info">
              <span class="market-product-category">${safe(p.category)}</span>
              <h3>${safe(p.name)}</h3>
              <p>${safe(p.description)}</p>
            </div>
          </a>
          <div class="market-card-actions">
            <a class="market-details-btn" href="/product.html?id=${encodeURIComponent(p.id)}">View Details</a>
          </div>
        </article>`;
    }).join("");

    if (count) count.textContent = list.length + " guides";
    if (empty) empty.hidden = list.length !== 0;
  }

  function filterProducts() {
    const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
    const filtered = products.filter(function (p) {
      return [p.name, p.category, p.description, p.search].join(" ").toLowerCase().includes(query);
    });
    renderProducts(filtered);
  }

  const categoryCards = Array.from(document.querySelectorAll(".category-link"));
  const categoryViewer = document.getElementById("category-viewer");
  const categoryFrame = document.getElementById("category-frame");
  const categoryTitle = document.getElementById("category-viewer-title");
  const categoryClose = document.getElementById("category-close");

  function filterCategories() {
    const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
    categoryCards.forEach(function (card) {
      card.hidden = !card.textContent.toLowerCase().includes(query);
    });
  }

  function openCategory(url, name) {
    if (!categoryViewer || !categoryFrame) return;
    categoryTitle.textContent = name + " Shopping";
    categoryFrame.title = "URL36 " + name + " shopping page";
    categoryViewer.hidden = false;
    document.body.classList.add("category-active");
    if (categoryFrame.src !== url) categoryFrame.src = url;
    categoryViewer.scrollIntoView({behavior:"smooth", block:"start"});
  }

  categoryCards.forEach(function (card) {
    card.addEventListener("click", function (event) {
      event.preventDefault();
      openCategory(card.dataset.categoryUrl, card.dataset.categoryName);
    });
  });

  document.querySelectorAll(".market-subnav a[data-category-url]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      openCategory(link.dataset.categoryUrl, link.dataset.categoryName);
    });
  });

  if (categoryClose) {
    categoryClose.addEventListener("click", function () {
      categoryViewer.hidden = true;
      document.body.classList.remove("category-active");
      categoryFrame.src = "about:blank";
      document.getElementById("categories").scrollIntoView({behavior:"smooth"});
    });
  }

  if (searchInput) searchInput.addEventListener("input", filterCategories);
  if (searchForm) {
    searchForm.addEventListener("submit", function (event) {
      event.preventDefault();
      filterCategories();
      document.getElementById("categories").scrollIntoView({behavior:"smooth"});
    });
  }
  renderProducts(products);

  const detail = document.getElementById("product-detail");
  if (detail) {
    const id = new URLSearchParams(window.location.search).get("id");
    const product = products.find(function (p) { return p.id === id; });

    if (!product) {
      detail.innerHTML = '<p class="eyebrow">URL36 SHOPPING</p><h1>Product guide not found</h1><p>Please return to the homepage and choose another product guide.</p><a class="market-details-btn" href="/">Back to shopping</a>';
    } else {
      document.title = product.name + " Buying Guide | URL36";
      detail.innerHTML = `
        <a class="product-back" href="/#featured">← Back to products</a>
        <div class="product-detail-card">
          <div class="product-detail-art" aria-hidden="true">${safe(product.icon)}</div>
          <div class="product-detail-info">
            <p class="eyebrow">${safe(product.category)} BUYING GUIDE</p>
            <h1>${safe(product.name)}</h1>
            <p class="product-detail-description">${safe(product.description)}</p>
            <h2>What to check before buying</h2>
            <ul>${product.features.map(function (feature) { return "<li>" + safe(feature) + "</li>"; }).join("")}</ul>
            <a class="market-buy-btn" href="${amazonLink(product.search)}" target="_blank" rel="sponsored nofollow noopener noreferrer">Buy Now on Amazon India</a>
            <p class="market-disclosure">As an Amazon Associate I earn from qualifying purchases.</p>
            <p class="product-price-note">Amazon will show the current listings, prices, ratings and availability. Please verify all details on Amazon before ordering.</p>
          </div>
        </div>`;
    }
  }
})();
