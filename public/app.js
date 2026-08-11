const menuGrid = document.querySelector('#menu-grid');
const cartList = document.querySelector('#cart-list');
const cartTotal = document.querySelector('#cart-total');
const orderForm = document.querySelector('#order-form');
const orderMessage = document.querySelector('#order-message');

const cart = new Map();

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN').format(amount);
}

function renderCart() {
  cartList.innerHTML = '';
  let total = 0;

  for (const item of cart.values()) {
    total += item.price * item.quantity;
    const row = document.createElement('li');
    row.innerHTML = `<span>${item.name} × ${item.quantity}</span><strong>₹${formatCurrency(item.price * item.quantity)}</strong>`;
    cartList.appendChild(row);
  }

  if (cart.size === 0) {
    const empty = document.createElement('li');
    empty.textContent = 'No items added yet.';
    cartList.appendChild(empty);
  }

  cartTotal.textContent = formatCurrency(total);
}

function addToCart(item) {
  const existing = cart.get(item.id) || { ...item, quantity: 0 };
  existing.quantity += 1;
  cart.set(item.id, existing);
  renderCart();
}

function renderMenu(items) {
  menuGrid.innerHTML = '';

  for (const item of items) {
    const card = document.createElement('article');
    card.className = 'menu-card';
    card.innerHTML = `
      <span class="category">${item.category}</span>
      <h3>${item.name}</h3>
      <p>${item.description}</p>
      <div class="menu-card-footer">
        <span class="price">₹${formatCurrency(item.price)}</span>
        <button type="button">Add</button>
      </div>
    `;
    card.querySelector('button').addEventListener('click', () => addToCart(item));
    menuGrid.appendChild(card);
  }
}

async function loadMenu() {
  const response = await fetch('/api/menu');
  const data = await response.json();
  renderMenu(data.items);
}

orderForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (cart.size === 0) {
    orderMessage.textContent = 'Please add at least one item.';
    return;
  }

  const formData = new FormData(orderForm);
  const payload = {
    customerName: formData.get('customerName'),
    phone: formData.get('phone'),
    items: Array.from(cart.values()).map((item) => ({
      menuItemId: item.id,
      quantity: item.quantity
    }))
  };

  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const order = await response.json();

  if (!response.ok) {
    orderMessage.textContent = order.error || 'Unable to place order.';
    return;
  }

  cart.clear();
  renderCart();
  orderForm.reset();
  orderMessage.textContent = `Order #${order.id} received. Total ₹${formatCurrency(order.total)}.`;
});

renderCart();
loadMenu().catch(() => {
  menuGrid.innerHTML = '<p class="message">Unable to load menu. Please try again.</p>';
});
