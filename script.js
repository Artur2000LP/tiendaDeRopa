(function () {
  const products = window.ECOMODA_PRODUCTS || [];
  const storageKey = "ecomoda-cart";
  const orderKey = "ecomoda-last-order";

  const formatPrice = (value) =>
    new Intl.NumberFormat("es-PE", {
      style: "currency",
      currency: "PEN",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);

  const getCart = () => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || "[]");
    } catch (error) {
      return [];
    }
  };

  const setCart = (cart) => {
    localStorage.setItem(storageKey, JSON.stringify(cart));
  };

  const getProductById = (id) => products.find((item) => item.id === id);

  const getCartItems = () =>
    getCart()
      .map((entry) => {
        const product = getProductById(entry.id);
        return product ? { ...product, qty: entry.qty } : null;
      })
      .filter(Boolean);

  const getCartCount = () => getCart().reduce((sum, item) => sum + item.qty, 0);

  const getSubtotal = (items) => items.reduce((sum, item) => sum + item.price * item.qty, 0);

  const shippingCost = (subtotal) => (subtotal >= 220 || subtotal === 0 ? 0 : 15);

  const updateCartCounters = () => {
    document.querySelectorAll(".js-cart-count").forEach((node) => {
      node.textContent = getCartCount();
    });
  };

  const showToast = (message) => {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2200);
  };

  const addToCart = (id, qty = 1) => {
    const cart = getCart();
    const existing = cart.find((item) => item.id === id);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({ id, qty });
    }
    setCart(cart);
    updateCartCounters();
    showToast("Producto agregado al carrito");
  };

  const updateQuantity = (id, delta) => {
    const cart = getCart()
      .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
      .filter((item) => item.qty > 0);
    setCart(cart);
    updateCartCounters();
    renderCartPage();
    renderCheckoutPage();
  };

  const removeItem = (id) => {
    const cart = getCart().filter((item) => item.id !== id);
    setCart(cart);
    updateCartCounters();
    renderCartPage();
    renderCheckoutPage();
  };

  const buildWhatsappLink = (text) =>
    `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;

  const productCardTemplate = (product) => `
    <article class="product-card">
      <div class="product-card__media">
        <img src="${product.image}" alt="${product.name}" />
        <span class="product-badge">${product.badge}</span>
      </div>
      <div class="product-card__body">
        <div class="product-card__header">
          <div>
            <p class="eyebrow">${product.category === "mujer" ? "Mujer" : "Varón"}</p>
            <h3 class="product-card__title">${product.name}</h3>
          </div>
          <p class="product-price">${formatPrice(product.price)}</p>
        </div>
        <p class="product-card__meta">${product.details}</p>
        <div class="product-card__chips">
          ${product.sizes.slice(0, 4).map((size) => `<span class="chip">${size}</span>`).join("")}
        </div>
        <div class="product-card__actions">
          <a class="btn btn-secondary" href="producto.html?id=${product.id}">
            <span class="material-symbols-rounded">visibility</span>
            Ver producto
          </a>
          <button class="btn btn-primary js-add-cart" type="button" data-id="${product.id}">
            <span class="material-symbols-rounded">add_shopping_cart</span>
            Agregar
          </button>
        </div>
      </div>
    </article>
  `;

  const summaryTemplate = (items) => {
    const subtotal = getSubtotal(items);
    const shipping = shippingCost(subtotal);
    const total = subtotal + shipping;

    return `
      <h3>Resumen del pedido</h3>
      <div class="summary-row"><span>Productos</span><strong>${formatPrice(subtotal)}</strong></div>
      <div class="summary-row"><span>Envío</span><strong>${shipping === 0 ? "Gratis" : formatPrice(shipping)}</strong></div>
      <div class="summary-row"><span>Total</span><strong>${formatPrice(total)}</strong></div>
      <p class="order-note">Mostramos el costo de envío antes de pagar y permitimos compra como invitado.</p>
    `;
  };

  const renderHome = () => {
    const container = document.getElementById("home-featured");
    if (!container) return;
    const featured = products.filter((item) => item.isNew).slice(0, 8);
    container.innerHTML = featured.map(productCardTemplate).join("");
  };

  const renderCatalog = () => {
    const container = document.getElementById("catalog-grid");
    if (!container) return;

    const filter = new URLSearchParams(window.location.search).get("filter");
    let filtered = products;
    if (filter === "nueva") {
      filtered = products.filter((item) => item.isNew);
    }
    if (filter === "mujer" || filter === "varon") {
      filtered = products.filter((item) => item.category === filter);
    }

    container.innerHTML = filtered.map(productCardTemplate).join("");
  };

  const renderCategory = () => {
    const container = document.getElementById("category-grid");
    if (!container) return;
    const category = document.body.dataset.category;
    const filtered = products.filter((item) => item.category === category);
    container.innerHTML = filtered.map(productCardTemplate).join("");
  };

  const renderProductDetail = () => {
    const container = document.getElementById("product-detail");
    if (!container) return;

    const productId = new URLSearchParams(window.location.search).get("id") || products[0]?.id;
    const product = getProductById(productId) || products[0];
    const related = products
      .filter((item) => item.category === product.category && item.id !== product.id)
      .slice(0, 4);

    container.innerHTML = `
      <div class="product-detail">
        <div>
          <div class="product-gallery__large">
            <img src="${product.gallery[0]}" alt="${product.name}" />
          </div>
          <div class="product-gallery">
            ${product.gallery
              .map(
                (image, index) => `
              <div class="product-gallery__thumb">
                <img src="${image}" alt="${product.name} vista ${index + 1}" />
              </div>`
              )
              .join("")}
          </div>
        </div>
        <div class="product-detail__top">
          <span class="product-category">${product.category === "mujer" ? "Colección Mujer" : "Colección Varón"}</span>
          <h1 class="product-detail__title">${product.name}</h1>
          <p class="product-detail__price">${formatPrice(product.price)}</p>
          <p class="product-detail__description">${product.description}</p>
          <div class="product-detail__actions">
            <button class="btn btn-primary js-add-cart" type="button" data-id="${product.id}">
              <span class="material-symbols-rounded">shopping_bag</span>
              Agregar al carrito
            </button>
            <a class="btn btn-secondary" href="${buildWhatsappLink(
              `Hola EcoModa, quiero consultar por el producto ${product.name} (${formatPrice(product.price)}).`
            )}" target="_blank" rel="noreferrer">
              <span class="material-symbols-rounded">chat</span>
              Consultar por WhatsApp
            </a>
          </div>
          <div class="product-specs">
            <article class="spec-card">
              <h3>Tallas disponibles</h3>
              <div class="chip-list">${product.sizes.map((size) => `<span class="spec-pill">${size}</span>`).join("")}</div>
            </article>
            <article class="spec-card">
              <h3>Colores</h3>
              <div class="chip-list">${product.colors.map((color) => `<span class="spec-pill">${color}</span>`).join("")}</div>
            </article>
            <article class="spec-card">
              <h3>Descripción rápida</h3>
              <p class="order-note">${product.details}</p>
            </article>
            <article class="spec-card">
              <h3>Beneficio</h3>
              <p class="order-note">Compra rápida, segura y con asistencia por WhatsApp antes del pago.</p>
            </article>
          </div>
          <div class="reviews-grid">
            <article class="review-card">
              <div class="stars">★★★★★</div>
              <p>"El producto coincide con el estilo del catálogo y la compra fue muy simple."</p>
              <strong>Andrea C.</strong>
            </article>
            <article class="review-card">
              <div class="stars">★★★★★</div>
              <p>"Me gustó que la ficha muestre tallas, colores y el botón para consultar por WhatsApp."</p>
              <strong>José L.</strong>
            </article>
            <article class="review-card">
              <div class="stars">★★★★★</div>
              <p>"Ideal para decidir rápido. La información del producto es clara y ayuda mucho."</p>
              <strong>María T.</strong>
            </article>
          </div>
        </div>
      </div>
    `;

    const relatedContainer = document.getElementById("related-products");
    if (relatedContainer) {
      relatedContainer.innerHTML = related.map(productCardTemplate).join("");
    }
  };

  const renderCartPage = () => {
    const listContainer = document.getElementById("cart-list");
    const summaryContainer = document.getElementById("cart-summary");
    if (!listContainer || !summaryContainer) return;

    const items = getCartItems();

    if (!items.length) {
      listContainer.innerHTML = `
        <div class="empty-state">
          <span class="material-symbols-rounded">shopping_bag</span>
          <h3>Tu carrito está vacío</h3>
          <p>Agrega productos desde el catálogo para continuar con la compra.</p>
          <a class="btn btn-primary" href="catalogo.html">Ir al catálogo</a>
        </div>
      `;
      summaryContainer.innerHTML = `
        ${summaryTemplate(items)}
        <div class="summary-actions">
          <a class="btn btn-secondary" href="catalogo.html">Seguir comprando</a>
        </div>
      `;
      return;
    }

    listContainer.innerHTML = items
      .map(
        (item) => `
        <article class="cart-item">
          <div class="cart-item__media">
            <img src="${item.image}" alt="${item.name}" />
          </div>
          <div>
            <span class="product-category">${item.category === "mujer" ? "Mujer" : "Varón"}</span>
            <strong class="cart-item__title">${item.name}</strong>
            <p class="order-note">${item.details}</p>
            <div class="cart-item__controls">
              <button class="qty-btn js-qty" type="button" data-id="${item.id}" data-delta="-1">-</button>
              <strong>${item.qty}</strong>
              <button class="qty-btn js-qty" type="button" data-id="${item.id}" data-delta="1">+</button>
              <button class="btn btn-ghost js-remove" type="button" data-id="${item.id}">
                <span class="material-symbols-rounded">delete</span>
                Quitar
              </button>
            </div>
          </div>
          <div>
            <p class="product-price">${formatPrice(item.price * item.qty)}</p>
          </div>
        </article>`
      )
      .join("");

    summaryContainer.innerHTML = `
      ${summaryTemplate(items)}
      <div class="summary-actions">
        <a class="btn btn-secondary" href="catalogo.html">Seguir comprando</a>
        <a class="btn btn-primary" href="checkout.html">Continuar al pago</a>
      </div>
    `;
  };

  const renderCheckoutPage = () => {
    const container = document.getElementById("checkout-content");
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const isSuccess = params.get("success") === "1";
    const lastOrder = (() => {
      try {
        return JSON.parse(localStorage.getItem(orderKey) || "null");
      } catch (error) {
        return null;
      }
    })();

    if (isSuccess && lastOrder) {
      container.innerHTML = `
        <div class="empty-state">
          <span class="material-symbols-rounded">verified</span>
          <h3>Pedido recibido</h3>
          <p>Tu compra fue registrada con el código <strong>${lastOrder.code}</strong>. También puedes confirmar el detalle por correo y WhatsApp.</p>
          <p class="order-note">Cliente: ${lastOrder.customer} | Método de pago: ${lastOrder.payment}</p>
          <div class="checkout-actions">
            <a class="btn btn-primary" href="catalogo.html">Volver al catálogo</a>
            <a class="btn btn-secondary" href="${buildWhatsappLink(
              `Hola EcoModa, quiero confirmar mi pedido ${lastOrder.code}.`
            )}" target="_blank" rel="noreferrer">Confirmar por WhatsApp</a>
          </div>
        </div>
      `;
      return;
    }

    const items = getCartItems();
    if (!items.length) {
      container.innerHTML = `
        <div class="empty-state">
          <span class="material-symbols-rounded">shopping_bag</span>
          <h3>No hay productos para pagar</h3>
          <p>Agrega productos al carrito antes de pasar al checkout.</p>
          <a class="btn btn-primary" href="catalogo.html">Ir al catálogo</a>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="checkout-layout">
        <form class="checkout-form" id="checkout-form">
          <div>
            <h2 class="checkout-title">Datos del cliente</h2>
            <p class="order-note">Compra como invitado con confirmación por correo y WhatsApp.</p>
          </div>
          <div class="field-grid">
            <div class="field">
              <label for="customer-name">Nombre completo</label>
              <input id="customer-name" name="customer-name" type="text" required />
            </div>
            <div class="field">
              <label for="customer-phone">WhatsApp</label>
              <input id="customer-phone" name="customer-phone" type="tel" required />
            </div>
            <div class="field">
              <label for="customer-email">Correo electrónico</label>
              <input id="customer-email" name="customer-email" type="email" required />
            </div>
            <div class="field">
              <label for="customer-district">Distrito</label>
              <input id="customer-district" name="customer-district" type="text" required />
            </div>
          </div>
          <div class="field">
            <label for="customer-address">Dirección de entrega</label>
            <input id="customer-address" name="customer-address" type="text" required />
          </div>
          <div class="field-grid">
            <div class="field">
              <label for="shipping-type">Tipo de envío</label>
              <select id="shipping-type" name="shipping-type">
                <option value="delivery">Delivery estándar</option>
                <option value="express">Delivery express</option>
                <option value="pickup">Recojo en tienda</option>
              </select>
            </div>
            <div class="field">
              <label for="cart-recovery">Recuperación de carrito</label>
              <select id="cart-recovery" name="cart-recovery">
                <option value="yes">Sí, deseo recordatorios</option>
                <option value="no">No deseo recordatorios</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label for="customer-notes">Notas del pedido</label>
            <textarea id="customer-notes" name="customer-notes" placeholder="Referencia adicional para la entrega"></textarea>
          </div>
          <div class="payment-card">
            <h3>Método de pago</h3>
            <div class="payment-list">
              <label class="payment-option">
                <span>Tarjeta de débito o crédito</span>
                <span class="payment-pill">Visa / Mastercard</span>
                <input type="radio" name="payment-method" value="Tarjeta" checked />
              </label>
              <label class="payment-option">
                <span>Yape</span>
                <span class="payment-pill">Yape</span>
                <input type="radio" name="payment-method" value="Yape" />
              </label>
              <label class="payment-option">
                <span>Plin</span>
                <span class="payment-pill">Plin</span>
                <input type="radio" name="payment-method" value="Plin" />
              </label>
              <label class="payment-option">
                <span>Transferencia bancaria</span>
                <span class="payment-pill">Transferencia</span>
                <input type="radio" name="payment-method" value="Transferencia" />
              </label>
            </div>
          </div>
          <div class="checkout-actions">
            <button class="btn btn-primary" type="submit">
              <span class="material-symbols-rounded">lock</span>
              Confirmar pedido
            </button>
            <a class="btn btn-secondary" href="carrito.html">Volver al carrito</a>
          </div>
        </form>
        <aside class="summary-card">
          ${summaryTemplate(items)}
          <div class="summary-row"><span>Confirmación</span><strong>Correo + WhatsApp</strong></div>
          <div class="summary-row"><span>Compra invitado</span><strong>Activa</strong></div>
          <p class="order-note">Pasarela diseñada para mostrar opciones variadas y simplificar el cierre de compra.</p>
        </aside>
      </div>
    `;

    const form = document.getElementById("checkout-form");
    if (!form) return;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const orderCode = `ECO-${Date.now().toString().slice(-6)}`;
      const payment = formData.get("payment-method");
      const customer = formData.get("customer-name");
      localStorage.setItem(
        orderKey,
        JSON.stringify({
          code: orderCode,
          customer,
          payment,
          total: getSubtotal(items) + shippingCost(getSubtotal(items)),
        })
      );
      localStorage.removeItem(storageKey);
      updateCartCounters();
      window.location.href = "checkout.html?success=1";
    });
  };

  const bindGlobalEvents = () => {
    document.addEventListener("click", (event) => {
      const addButton = event.target.closest(".js-add-cart");
      if (addButton) {
        addToCart(addButton.dataset.id, 1);
        return;
      }

      const qtyButton = event.target.closest(".js-qty");
      if (qtyButton) {
        updateQuantity(qtyButton.dataset.id, Number(qtyButton.dataset.delta || 0));
        return;
      }

      const removeButton = event.target.closest(".js-remove");
      if (removeButton) {
        removeItem(removeButton.dataset.id);
      }
    });
  };

  const renderYear = () => {
    document.querySelectorAll(".js-current-year").forEach((node) => {
      node.textContent = new Date().getFullYear();
    });
  };

  document.addEventListener("DOMContentLoaded", () => {
    updateCartCounters();
    renderYear();
    bindGlobalEvents();

    switch (document.body.dataset.page) {
      case "home":
        renderHome();
        break;
      case "catalog":
        renderCatalog();
        break;
      case "category":
        renderCategory();
        break;
      case "product":
        renderProductDetail();
        break;
      case "cart":
        renderCartPage();
        break;
      case "checkout":
        renderCheckoutPage();
        break;
      default:
        break;
    }
  });
})();
