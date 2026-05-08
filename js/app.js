// ========================================
// VETRA METAIS SANITÁRIOS — App.js
// Carrinho, Wishlist, Stripe, Parcelamento
// ========================================

const STORAGE_KEYS = {
  cart: 'vetra_metais_cart',
  wishlist: 'vetra_metais_wishlist',
  viewed: 'vetra_metais_viewed'
};

// ---- UTILS ----
const formatPrice = (price) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(price);
};

const calculateInstallment = (price, installments = 10) => {
  const perInstallment = price / installments;
  return {
    count: installments,
    value: perInstallment,
    text: `${installments}x de ${formatPrice(perInstallment)} sem juros`
  };
};

const generateId = () => Math.random().toString(36).substr(2, 9);

// ---- CART ----
let cart = [];

function loadCart() {
  try {
    cart = JSON.parse(localStorage.getItem(STORAGE_KEYS.cart)) || [];
  } catch { cart = []; }
  updateCartUI();
}

function saveCart() {
  localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
  updateCartUI();
}

function addToCart(product) {
  const existing = cart.find(item => item.id === product.id);
  if (existing) {
    existing.qty += product.qty || 1;
  } else {
    cart.push({ ...product, qty: product.qty || 1, cartId: generateId() });
  }
  saveCart();
  openCart();
  showToast(`${product.name} adicionado ao carrinho!`, 'success');
}

function removeFromCart(cartId) {
  cart = cart.filter(item => item.cartId !== cartId);
  saveCart();
}

function updateCartQty(cartId, qty) {
  const item = cart.find(i => i.cartId === cartId);
  if (item) {
    item.qty = Math.max(1, qty);
    saveCart();
  }
}

function getCartTotal() {
  return cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
}

function getCartCount() {
  return cart.reduce((sum, item) => sum + item.qty, 0);
}

function updateCartUI() {
  const countEl = document.querySelector('.cart-count');
  if (countEl) {
    const count = getCartCount();
    countEl.textContent = count;
    countEl.style.display = count > 0 ? 'flex' : 'none';
  }

  const itemsContainer = document.querySelector('.cart-items');
  if (itemsContainer) {
    if (cart.length === 0) {
      itemsContainer.innerHTML = `
        <div class="cart-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M6 6h15l-1.5 9h-12L6 6zm0 0L5 3H2m4 3l1.5 9m9.5 0v0a2 2 0 11-4 0m4 0v0a2 2 0 11-4 0"/>
          </svg>
          <p>Seu carrinho está vazio</p>
          <a href="shop.html" class="btn btn--outline" style="margin-top:16px;">Continuar Comprando</a>
        </div>
      `;
    } else {
      itemsContainer.innerHTML = cart.map(item => `
        <div class="cart-item">
          <img src="${item.image}" alt="${item.name}">
          <div class="cart-item__info">
            <h4>${item.name}</h4>
            <p>Qtd: ${item.qty}</p>
            <div class="cart-item__price">${formatPrice(item.price * item.qty)}</div>
            <button class="cart-item__remove" onclick="removeFromCart('${item.cartId}')">Remover</button>
          </div>
        </div>
      `).join('');
    }
  }

  const totalEl = document.querySelector('.cart-total-value');
  if (totalEl) {
    totalEl.textContent = formatPrice(getCartTotal());
  }

  // Update checkout summary if on checkout page
  const checkoutSubtotal = document.getElementById('checkoutSubtotal');
  const checkoutTotal = document.getElementById('checkoutTotal');
  const checkoutFrete = document.getElementById('checkoutFrete');
  if (checkoutSubtotal && checkoutTotal) {
    const total = getCartTotal();
    const frete = total > 500 ? 0 : 29.90;
    checkoutSubtotal.textContent = formatPrice(total);
    checkoutFrete.textContent = frete === 0 ? 'Grátis' : formatPrice(frete);
    checkoutTotal.textContent = formatPrice(total + frete);
  }
}

// ---- CART SIDEBAR ----
function openCart() {
  document.querySelector('.cart-overlay')?.classList.add('active');
  document.querySelector('.cart-sidebar')?.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  document.querySelector('.cart-overlay')?.classList.remove('active');
  document.querySelector('.cart-sidebar')?.classList.remove('active');
  document.body.style.overflow = '';
}

// ---- WISHLIST ----
let wishlist = [];

function loadWishlist() {
  try {
    wishlist = JSON.parse(localStorage.getItem(STORAGE_KEYS.wishlist)) || [];
  } catch { wishlist = []; }
  updateWishlistUI();
}

function saveWishlist() {
  localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlist));
  updateWishlistUI();
}

function toggleWishlist(productId) {
  const index = wishlist.indexOf(productId);
  if (index > -1) {
    wishlist.splice(index, 1);
    showToast('Removido da lista de desejos', '');
  } else {
    wishlist.push(productId);
    showToast('Adicionado à lista de desejos! ❤️', 'success');
  }
  saveWishlist();
}

function isInWishlist(productId) {
  return wishlist.includes(productId);
}

function updateWishlistUI() {
  document.querySelectorAll('.product-card__wishlist').forEach(btn => {
    const productId = btn.dataset.id;
    if (productId) {
      btn.classList.toggle('active', isInWishlist(productId));
    }
  });
}

// ---- TOAST ----
function showToast(message, type = '') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      ${type === 'success'
        ? '<path d="M20 6L9 17l-5-5"/>'
        : '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4m0-4h.01"/>'
      }
    </svg>
    <span>${message}</span>
  `;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ---- MOBILE MENU ----
function toggleMobileMenu() {
  document.querySelector('.mobile-menu')?.classList.toggle('active');
}

function closeMobileMenu() {
  document.querySelector('.mobile-menu')?.classList.remove('active');
}

// ---- SCROLL REVEAL ----
function initScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

// ---- SCROLL TO TOP ----
function initScrollTop() {
  const btn = document.querySelector('.scroll-top');
  if (!btn) return;

  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 500);
  });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// ---- STRIPE CHECKOUT ----
async function initStripeCheckout() {
  const form = document.getElementById('checkoutForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const btn = form.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.textContent = 'Processando...';
    btn.disabled = true;

    // Simulate Stripe checkout
    setTimeout(() => {
      showToast('Pagamento processado com sucesso! ✅', 'success');
      cart = [];
      saveCart();
      btn.textContent = originalText;
      btn.disabled = false;

      // Show success message
      form.innerHTML = `
        <div style="text-align:center;padding:48px 0;">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#2d6a4f" stroke-width="2" style="margin:0 auto 24px;">
            <path d="M20 6L9 17l-5-5"/>
          </svg>
          <h2 style="font-family:var(--font-display);font-size:32px;margin-bottom:16px;">Pedido Confirmado!</h2>
          <p style="color:var(--v-text-secondary);margin-bottom:24px;">Obrigado pela compra! Você receberá um e-mail com os detalhes do pedido.</p>
          <a href="index.html" class="btn btn--accent btn--lg">Voltar à Loja</a>
        </div>
      `;
    }, 2000);
  });
}

// ---- QUANTITY SELECTOR ----
function initQtySelector() {
  document.querySelectorAll('.qty-selector').forEach(selector => {
    const minus = selector.querySelector('button:first-child');
    const plus = selector.querySelector('button:last-child');
    const display = selector.querySelector('span');

    minus?.addEventListener('click', () => {
      const val = parseInt(display.textContent);
      if (val > 1) display.textContent = val - 1;
    });

    plus?.addEventListener('click', () => {
      const val = parseInt(display.textContent);
      display.textContent = val + 1;
    });
  });
}

// ---- PRODUCT GALLERY ----
function initProductGallery() {
  const mainImg = document.getElementById('mainImage');
  if (!mainImg) return;

  document.querySelectorAll('.product-gallery__thumbs img').forEach(thumb => {
    thumb.addEventListener('click', () => {
      document.querySelectorAll('.product-gallery__thumbs img').forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
      mainImg.src = thumb.src.replace('w=200', 'w=800').replace('w=300', 'w=800');
    });
  });
}

// ---- SEARCH ----
function initSearch() {
  const searchInput = document.getElementById('searchInput');
  if (!searchInput) return;

  searchInput.addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    document.querySelectorAll('.product-card').forEach(card => {
      const name = card.querySelector('.product-card__name')?.textContent.toLowerCase() || '';
      const category = card.querySelector('.product-card__category')?.textContent.toLowerCase() || '';
      card.style.display = (name.includes(term) || category.includes(term)) ? '' : 'none';
    });
  });
}

// ---- FILTERS ----
function initFilters() {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;

      document.querySelectorAll('.product-card').forEach(card => {
        const category = card.dataset.category || '';
        card.style.display = (filter === 'all' || category === filter) ? '' : 'none';
      });
    });
  });
}

// ---- NEWSLETTER ----
function initNewsletter() {
  const form = document.getElementById('newsletterForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    showToast('Inscrição confirmada! ✅', 'success');
    form.reset();
  });
}

// ---- CONTACT FORM ----
function initContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    showToast('Mensagem enviada! Retornaremos em breve.', 'success');
    form.reset();
  });
}

// ---- PROMO BAR CLOSE ----
function initPromoBar() {
  const bar = document.querySelector('.promo-bar');
  if (!bar) return;
  // Could add close button functionality here
}

// ---- INIT ----
document.addEventListener('DOMContentLoaded', () => {
  loadCart();
  loadWishlist();
  initScrollReveal();
  initScrollTop();
  initStripeCheckout();
  initQtySelector();
  initProductGallery();
  initSearch();
  initFilters();
  initNewsletter();
  initContactForm();
  initPromoBar();

  // Cart listeners
  document.querySelector('.cart-btn')?.addEventListener('click', openCart);
  document.querySelector('.cart-overlay')?.addEventListener('click', closeCart);
  document.querySelector('.cart-close')?.addEventListener('click', closeCart);

  // Mobile menu
  document.querySelector('.mobile-toggle')?.addEventListener('click', toggleMobileMenu);
  document.querySelector('.mobile-menu__close')?.addEventListener('click', closeMobileMenu);

  // Wishlist buttons
  document.querySelectorAll('.product-card__wishlist').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleWishlist(btn.dataset.id);
    });
  });
});

// ---- EXPORT FOR INLINE SCRIPTS ----
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.openCart = openCart;
window.closeCart = closeCart;
window.toggleWishlist = toggleWishlist;
window.formatPrice = formatPrice;
window.calculateInstallment = calculateInstallment;
