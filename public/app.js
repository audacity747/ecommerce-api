const $ = (id) => document.getElementById(id);
const rupees = (paise) => `₹${(paise / 100).toLocaleString('en-IN')}`;
const show = (text) => ($('message').textContent = text);

// Create an element with some text and a class
function el(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

// Show the login form OR the logout button
function updateHeader() {
  const loggedIn = Boolean(localStorage.getItem('token'));
  $('authForm').hidden = loggedIn;
  $('logout').hidden = !loggedIn;
}

async function api(path, method = 'GET', body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('token');
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(path, { method, headers, body: body && JSON.stringify(body) });
  const data = await res.json();
  if (res.status === 401 && token) {   // login expired
    localStorage.removeItem('token');
    updateHeader();
  }
  if (!res.ok) throw new Error(data.error);
  return data;
}

async function run(action) {
  try {
    show('');
    await action();
  } catch (err) {
    show(err.message);
  }
}

function button(label, className, onClick) {
  const node = el('button', label, className);
  node.onclick = () => run(onClick);
  return node;
}

async function loadProducts() {
  const search = encodeURIComponent($('search').value);
  const { products } = await api(`/products?search=${search}`);

  const cards = products.map((p) => {
    const card = el('article', '', 'card');
    const add = button(p.stock > 0 ? 'Add to cart' : 'Sold out', 'secondary', async () => {
      await api('/cart', 'POST', { productId: p._id });
      await loadCart();
      show(`${p.name} added to cart`);
    });
    add.disabled = p.stock === 0;
    card.append(
      el('h3', p.name),
      el('p', p.description, 'muted'),
      el('div', rupees(p.price), 'price'),
      el('p', `${p.stock} in stock`, 'muted'),
      add
    );
    return card;
  });

  $('products').replaceChildren(...(cards.length ? cards : [el('p', 'No products found.', 'muted')]));
}

async function loadCart() {
  $('checkout').disabled = true;
  if (!localStorage.getItem('token')) {
    $('cart').replaceChildren(el('p', 'Log in to see your cart.', 'muted'));
    return;
  }

  const { items, total } = await api('/cart');
  if (!items.length) {
    $('cart').replaceChildren(el('p', 'Your cart is empty.', 'muted'));
    return;
  }

  const lines = items.map(({ product, quantity }) => {
    const line = el('div', '', 'line');
    line.append(
      el('span', `${product.name} × ${quantity}`),
      button('Remove', 'link', async () => {
        await api(`/cart/${product._id}`, 'DELETE');
        await loadCart();
      })
    );
    return line;
  });

  const sum = el('p', '', 'total');
  sum.append(el('span', 'Total'), el('span', rupees(total)));
  $('cart').replaceChildren(...lines, sum);
  $('checkout').disabled = false;
}

$('authForm').onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    const { token } = await api(`/auth/${e.submitter.value}`, 'POST', {
      name: $('name').value,
      email: $('email').value,
      password: $('password').value,
    });
    localStorage.setItem('token', token);
    $('authForm').reset();
    updateHeader();
    await loadCart();
    show('You are logged in');
  });
};

$('logout').onclick = () => run(async () => {
  localStorage.removeItem('token');
  updateHeader();
  await loadCart();
  show('Logged out');
});

$('searchForm').onsubmit = (e) => {
  e.preventDefault();
  run(loadProducts);
};

$('checkout').onclick = () => run(async () => {
  $('checkout').disabled = true; // stops double clicks
  const order = await api('/orders/checkout', 'POST');
  await api(`/orders/${order._id}/pay`, 'POST');
  await loadCart();
  await loadProducts();
  show(`Payment done. You paid ${rupees(order.total)}`);
});

updateHeader();
run(loadProducts);
run(loadCart);