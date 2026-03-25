const phoneNumber    = "260975064319";
const deliveryFee    = 29;
const ADMIN_PASSWORD = "1234"; // Change this!

let isAdmin = localStorage.getItem("isAdmin") === "true";

let products = JSON.parse(localStorage.getItem("products")) || [
  {
    id: 1,
    name: "Headphones",
    price: 450,
    desc: "High quality sound with deep bass and clear highs. Perfect for music lovers.",
    images: ["images/h1.jpg", "images/h2.jpg", "images/h3.jpg"]
  }
];

let cart = JSON.parse(localStorage.getItem("cart")) || [];

/* Temporary Base64 store for the upload slots (not saved until Add Product) */
let pendingImages = [null, null, null];

/* ─── SAVE ──────────────────────────────────────────────── */
function save() {
  localStorage.setItem("products", JSON.stringify(products));
  localStorage.setItem("cart",     JSON.stringify(cart));
}

/* ─── ADMIN LOGIN ───────────────────────────────────────── */
function adminLogin() {
  if (isAdmin) { toggleAdmin(); return; }
  const pass = prompt("Enter Admin Password:");
  if (pass === ADMIN_PASSWORD) {
    isAdmin = true;
    localStorage.setItem("isAdmin", "true");
    toggleAdmin();
  } else {
    alert("Wrong password.");
  }
}

function logout() {
  isAdmin = false;
  localStorage.removeItem("isAdmin");
  document.getElementById("admin-panel").classList.add("hidden");
  document.getElementById("admin-overlay").classList.add("hidden");
}

function toggleAdmin() {
  const panel   = document.getElementById("admin-panel");
  const overlay = document.getElementById("admin-overlay");
  const hidden  = panel.classList.toggle("hidden");
  overlay.classList.toggle("hidden", hidden);
  if (!hidden) displayAdmin();
}

/* ─── IMAGE UPLOAD (Base64) ─────────────────────────────── */
function handleImageUpload(index, input) {
  const file = input.files[0];
  if (!file) return;

  /* Warn if file is very large (>2 MB) */
  if (file.size > 2 * 1024 * 1024) {
    alert("That image is quite large (>2 MB). Consider using a smaller photo to keep the store fast.");
  }

  const reader = new FileReader();
  reader.onload = function (e) {
    const base64 = e.target.result;
    pendingImages[index] = base64;

    /* Show preview */
    const preview = document.getElementById(`preview-${index}`);
    const ph      = document.getElementById(`ph-${index}`);
    const removeBtn = document.getElementById(`remove-${index}`);
    const slot    = document.getElementById(`slot-${index}`);

    preview.src = base64;
    preview.classList.remove("hidden");
    ph.classList.add("hidden");
    removeBtn.classList.remove("hidden");
    slot.classList.add("has-image");
  };
  reader.readAsDataURL(file);
}

function removeImage(index, event) {
  event.preventDefault();
  event.stopPropagation();

  pendingImages[index] = null;

  const preview   = document.getElementById(`preview-${index}`);
  const ph        = document.getElementById(`ph-${index}`);
  const removeBtn = document.getElementById(`remove-${index}`);
  const slot      = document.getElementById(`slot-${index}`);
  const fileInput = slot.querySelector('input[type="file"]');

  preview.src = "";
  preview.classList.add("hidden");
  ph.classList.remove("hidden");
  removeBtn.classList.add("hidden");
  slot.classList.remove("has-image");
  if (fileInput) fileInput.value = "";
}

function clearUploadSlots() {
  [0, 1, 2].forEach(i => {
    pendingImages[i] = null;
    const preview   = document.getElementById(`preview-${i}`);
    const ph        = document.getElementById(`ph-${i}`);
    const removeBtn = document.getElementById(`remove-${i}`);
    const slot      = document.getElementById(`slot-${i}`);
    const fileInput = slot ? slot.querySelector('input[type="file"]') : null;
    if (preview)   { preview.src = ""; preview.classList.add("hidden"); }
    if (ph)        { ph.classList.remove("hidden"); }
    if (removeBtn) { removeBtn.classList.add("hidden"); }
    if (slot)      { slot.classList.remove("has-image"); }
    if (fileInput) { fileInput.value = ""; }
  });
}

/* ─── DISPLAY PRODUCTS ──────────────────────────────────── */
function displayProducts() {
  const list = document.getElementById("product-list");
  list.innerHTML = "";

  if (products.length === 0) {
    list.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px 0;color:var(--text-mute)">
      <p style="font-size:15px">No products yet. Add some from the admin panel.</p>
    </div>`;
    return;
  }

  products.forEach(p => {
    const imgSrc = (p.images && p.images[0]) || "";
    const imgTag = imgSrc
      ? `<img src="${imgSrc}" alt="${p.name}" onerror="this.style.display='none'">`
      : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:var(--text-mute);font-size:12px">No image</div>`;

    list.innerHTML += `
    <div class="card">
      <div class="card-image" onclick="openProduct(${p.id})">
        ${imgTag}
        <div class="card-image-overlay"><span>View Details</span></div>
      </div>
      <div class="card-body">
        <p class="card-name">${p.name}</p>
        <p class="card-price">K${p.price.toLocaleString()} <span>ZMW</span></p>
        <div class="card-actions">
          <button class="btn-order"    onclick="orderNow('${p.name}',${p.price})">Order Now</button>
          <button class="btn-add-cart" onclick="addToCart(${p.id})">Add to Cart</button>
        </div>
      </div>
    </div>`;
  });
}

/* ─── PRODUCT MODAL ─────────────────────────────────────── */
function openProduct(id) {
  const p       = products.find(x => x.id === id);
  const modal   = document.getElementById("product-modal");
  const overlay = document.getElementById("modal-overlay");

  const validImages = (p.images || []).filter(i => i && i.trim() !== "");
  const imageStrip = validImages.length > 0
    ? validImages.map(i => `<img src="${i}" alt="${p.name}" onerror="this.style.display='none'">`).join("")
    : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:var(--text-mute)">No image</div>`;

  modal.innerHTML = `
    <button class="modal-close" onclick="closeModal()">
      <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    </button>
    <div class="modal-image-strip">${imageStrip}</div>
    <div class="modal-body">
      <p class="modal-name">${p.name}</p>
      <p class="modal-price">K${p.price.toLocaleString()} <span style="font-size:13px;color:var(--text-mute);font-family:'DM Sans',sans-serif;font-weight:400">ZMW</span></p>
      <p class="modal-desc">${p.desc}</p>
      <div class="modal-actions">
        <button class="btn-order"    style="padding:11px" onclick="orderNow('${p.name}',${p.price});closeModal()">Order Now</button>
        <button class="btn-add-cart" style="padding:11px" onclick="addToCart(${p.id});closeModal()">Add to Cart</button>
      </div>
    </div>`;

  modal.classList.remove("hidden");
  overlay.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  document.getElementById("product-modal").classList.add("hidden");
  document.getElementById("modal-overlay").classList.add("hidden");
  document.body.style.overflow = "";
}

/* ─── CART ──────────────────────────────────────────────── */
function addToCart(id) {
  const item = cart.find(i => i.id === id);
  if (item) { item.qty++; } else { cart.push({ id, qty: 1 }); }
  save();
  displayCart();
  const btn = document.querySelector(".btn-cart");
  btn.style.background = "#22c55e";
  btn.style.color      = "#000";
  setTimeout(() => { btn.style.background = ""; btn.style.color = ""; }, 700);
}

function displayCart() {
  const div   = document.getElementById("cart-items");
  const count = document.getElementById("cart-count");

  let total = 0, totalQty = 0;

  if (cart.length === 0) {
    div.innerHTML = `
      <div class="cart-empty">
        <svg width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
          <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
          <line x1="3" y1="6" x2="21" y2="6"/>
          <path d="M16 10a4 4 0 01-8 0"/>
        </svg>
        <p>Your cart is empty</p>
      </div>`;
    count.textContent = "0";
    updateCartTotal(0);
    return;
  }

  let html = "";
  cart.forEach(i => {
    const p = products.find(x => x.id === i.id);
    if (!p) return;
    const sub = p.price * i.qty;
    total    += sub;
    totalQty += i.qty;
    html += `
    <div class="cart-item">
      <div class="cart-item-info">
        <p class="cart-item-name">${p.name}</p>
        <p class="cart-item-price">K${sub.toLocaleString()}</p>
      </div>
      <div class="cart-item-qty">
        <button class="qty-btn" onclick="changeQty(${i.id},-1)">−</button>
        <span class="qty-num">${i.qty}</span>
        <button class="qty-btn" onclick="changeQty(${i.id},1)">+</button>
      </div>
    </div>`;
  });

  div.innerHTML         = html;
  count.textContent     = totalQty;
  updateCartTotal(total);
}

function updateCartTotal(subtotal) {
  const totalDiv = document.querySelector(".cart-total");
  if (!totalDiv) return;
  const grand = subtotal + deliveryFee;
  totalDiv.innerHTML = `
    <div class="cart-total-row"><span>Subtotal</span><span>K${subtotal.toLocaleString()}</span></div>
    <div class="cart-total-row"><span>Delivery</span><span>K${deliveryFee}</span></div>
    <div class="cart-total-row grand"><span>Total</span><span>K${grand.toLocaleString()}</span></div>`;
}

function changeQty(id, d) {
  const item = cart.find(x => x.id === id);
  item.qty += d;
  if (item.qty <= 0) cart = cart.filter(x => x.id !== id);
  save();
  displayCart();
}

function toggleCart() {
  const sidebar = document.getElementById("cart-sidebar");
  const overlay = document.getElementById("cart-overlay");
  const isHidden = sidebar.classList.toggle("hidden");
  overlay.classList.toggle("hidden", isHidden);
  document.body.style.overflow = isHidden ? "" : "hidden";
}

/* ─── ORDER NOW ─────────────────────────────────────────── */
function orderNow(name, price) {
  const msg = `Hello! I'd like to order:\n\n${name} — K${price.toLocaleString()}\n\nPlease confirm availability and delivery. Thank you!`;
  window.open(`https://wa.me/${phoneNumber}?text=${encodeURIComponent(msg)}`);
}

/* ─── CHECKOUT ──────────────────────────────────────────── */
function checkout() {
  if (cart.length === 0) {
    alert("Your cart is empty.");
    return;
  }

  const name = document.getElementById("name").value.trim();
  const phoneInput = document.getElementById("phone");
  const phone = phoneInput ? phoneInput.value.trim() : "";
  const loc = document.getElementById("location").value;

  if (!name) {
    alert("Enter your name");
    return;
  }

  // Build message
  let message = "Order from Mwansa Tech Store\n\n";
  let total = 0;

  cart.forEach(item => {
    const product = products.find(p => p.id === item.id);
    if (!product) return;

    const subtotal = product.price * item.qty;
    total += subtotal;

    message += `${product.name} x${item.qty} - K${subtotal}\n`;
  });

  const grandTotal = total + deliveryFee;

  message += `\nLocation: ${loc}`;
  if (phone) message += `\nPhone: ${phone}`;
  message += `\nTotal: K${grandTotal}`;
  message += `\nName: ${name}`;

  // Encode message properly
  const encodedMessage = encodeURIComponent(message);

  // 🔥 IMPORTANT: use wa.me correctly
  const whatsappURL = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

  // 🔥 FORCE navigation (best compatibility)
  window.location.assign(whatsappURL);

  // Optional: clear cart
  cart = [];
  save();
  displayCart();
}


/* ─── ADD PRODUCT ───────────────────────────────────────── */
function addProduct() {
  const name     = document.getElementById("p-name").value.trim();
  const priceVal = parseInt(document.getElementById("p-price").value);
  const desc     = document.getElementById("p-desc").value.trim();

  if (!name || isNaN(priceVal)) {
    alert("Please fill in at least a product name and price.");
    return;
  }

  const images = pendingImages.filter(Boolean);

  products.push({
    id: Date.now(),
    name,
    price: priceVal,
    desc: desc || "Quality product.",
    images
  });

  /* Clear form */
  ["p-name","p-price","p-desc"].forEach(id => { document.getElementById(id).value = ""; });
  clearUploadSlots();

  save();
  displayProducts();
  displayAdmin();
}

/* ─── ADMIN DISPLAY ─────────────────────────────────────── */
function displayAdmin() {
  const div = document.getElementById("admin-products");
  if (products.length === 0) {
    div.innerHTML = `<p style="font-size:13px;color:var(--text-mute)">No products yet.</p>`;
    return;
  }
  div.innerHTML = products.map(p => {
    const thumb = (p.images && p.images[0])
      ? `<img src="${p.images[0]}" style="width:36px;height:36px;object-fit:cover;border-radius:6px;flex-shrink:0" alt="">`
      : `<div style="width:36px;height:36px;border-radius:6px;background:var(--bg-hover);flex-shrink:0"></div>`;
    return `
    <div class="admin-product-row">
      ${thumb}
      <div style="flex:1;min-width:0">
        <p class="admin-product-name" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${p.name}</p>
        <p style="font-size:12px;color:var(--text-mute);font-family:'DM Mono',monospace">K${p.price.toLocaleString()}</p>
      </div>
      <button class="btn-delete" onclick="deleteProduct(${p.id})">Delete</button>
    </div>`;
  }).join("");
}

function deleteProduct(id) {
  if (!confirm("Delete this product?")) return;
  products = products.filter(p => p.id !== id);
  save();
  displayProducts();
  displayAdmin();
}

/* ─── INIT ──────────────────────────────────────────────── */
displayProducts();
displayCart();
