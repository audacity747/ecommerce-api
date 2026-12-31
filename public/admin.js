const $ = (id) => document.getElementById(id);
const show = (text) => ($('message').textContent = text);
let page = 1;

async function api(path, method = 'GET', body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('token');
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(path, { method, headers, body: body && JSON.stringify(body) });
  const data = await res.json();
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

// Read the role inside the token (the server still does the real check)
function isAdmin() {
  try {
    const part = localStorage.getItem('token').split('.')[1];
    const data = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
    return data.role === 'admin' && data.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

function input(value, label, type = 'text') {
  const node = document.createElement('input');
  node.type = type;
  node.value = value;
  node.setAttribute('aria-label', label);
  node.title = label;
  return node;
}

function button(label, className, onClick) {
  const node = document.createElement('button');
  node.textContent = label;
  node.className = className;
  node.onclick = () => run(onClick);
  return node;
}

async function loadProducts() {
  const data = await api(`/products?page=${page}`);

  const rows = data.products.map((p) => {
    const row = document.createElement('div');
    row.className = 'edit-row';
    const name = input(p.name, 'Name');
    const price = input(p.price / 100, 'Price in ₹', 'number');
    const stock = input(p.stock, 'Stock', 'number');

    row.append(
      name, price, stock,
      button('Save', 'secondary', async () => {
        if (price.value === '' || stock.value === '') throw new Error('Price and stock are required');
        await api(`/products/${p._id}`, 'PATCH', {
          name: name.value,
          price: Math.round(Number(price.value) * 100),
          stock: Number(stock.value),
        });
        show('Saved');
      }),
      button('Delete', 'link', async () => {
        if (!confirm(`Delete ${p.name}?`)) return;
        await api(`/products/${p._id}`, 'DELETE');
        await loadProducts();
        show('Deleted');
      })
    );
    return row;
  });

  $('list').replaceChildren(...rows);
  $('pageInfo').textContent = `Page ${page} of ${data.totalPages || 1}`;
  $('prev').disabled = page <= 1;
  $('next').disabled = page >= data.totalPages;
}

async function start() {
  const admin = isAdmin();
  $('loginForm').hidden = admin;
  $('logout').hidden = !admin;
  $('panel').hidden = !admin;
  if (admin) await loadProducts();
}

$('loginForm').onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    const { token } = await api('/auth/login', 'POST', {
      email: $('email').value,
      password: $('password').value,
    });
    localStorage.setItem('token', token);
    await start();
    if (!isAdmin()) show('This account is not an admin');
  });
};

$('addForm').onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    const data = Object.fromEntries(new FormData($('addForm')));
    data.price = Math.round(Number(data.price) * 100);
    data.stock = Number(data.stock);
    if (!data.category) delete data.category;

    await api('/products', 'POST', data);
    $('addForm').reset();
    page = 1;
    await loadProducts();
    show('Product added');
  });
};

$('logout').onclick = () => run(async () => {
  localStorage.removeItem('token');
  await start();
});

$('prev').onclick = () => run(async () => { page--; await loadProducts(); });
$('next').onclick = () => run(async () => { page++; await loadProducts(); });

run(start);