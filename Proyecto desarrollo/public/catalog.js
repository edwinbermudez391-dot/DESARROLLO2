const form = document.querySelector('#product');
const title = document.querySelector('#form-title');
const cancel = document.querySelector('#cancel');
const status = document.querySelector('#status');
const products = document.querySelector('#products');
const count = document.querySelector('#count');
let editingId = null;

async function request(path = '', method = 'GET', data) {
  const response = await fetch('/api/products' + path, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : undefined,
    body: data ? JSON.stringify(data) : undefined
  });
  if (response.status === 204) return;
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function resetForm() {
  editingId = null;
  form.reset();
  title.textContent = 'Agregar producto';
  cancel.hidden = true;
}

async function refresh() {
  const rows = await request();
  count.textContent = rows.length + (rows.length === 1 ? ' producto' : ' productos');
  count.hidden = false;
  products.replaceChildren();
  if (!rows.length) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    const icon = document.createElement('span');
    icon.className = 'empty-mark';
    icon.setAttribute('aria-hidden', 'true');
    const heading = document.createElement('strong');
    heading.textContent = 'Todavía no hay productos';
    const hint = document.createElement('p');
    hint.textContent = 'Agrega tu primer producto con el formulario.';
    empty.append(icon, heading, hint);
    products.append(empty);
    return;
  }

  for (const product of rows) {
    const item = document.createElement('li');
    const name = document.createElement('strong');
    name.textContent = product.name;
    const detail = document.createElement('p');
    detail.textContent = [product.description, 'Precio: ' + product.price,
      'Existencias: ' + product.stock].filter(Boolean).join(' · ');

    const edit = document.createElement('button');
    edit.type = 'button';
    edit.textContent = 'Editar';
    edit.addEventListener('click', () => {
      editingId = product.id;
      for (const key of ['name', 'description', 'price', 'stock']) {
        form.elements.namedItem(key).value = product[key];
      }
      title.textContent = 'Editar producto';
      cancel.hidden = false;
      form.elements.namedItem('name').focus();
    });

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Eliminar';
    remove.addEventListener('click', async () => {
      if (!window.confirm('¿Eliminar «' + product.name + '»?')) return;
      remove.disabled = true;
      try {
        await request('/' + product.id, 'DELETE');
        if (editingId === product.id) resetForm();
        status.textContent = 'Producto eliminado.';
        await refresh();
      } catch (error) {
        status.textContent = error.message;
      } finally {
        remove.disabled = false;
      }
    });

    const actions = document.createElement('div');
    actions.className = 'product-actions';
    actions.append(edit, remove);
    item.append(name, detail, actions);
    products.append(item);
  }
}

cancel.addEventListener('click', resetForm);
form.addEventListener('submit', async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  data.stock = Number(data.stock);
  event.submitter.disabled = true;
  try {
    await request(editingId ? '/' + editingId : '', editingId ? 'PUT' : 'POST', data);
    resetForm();
    status.textContent = 'Producto guardado.';
    await refresh();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    event.submitter.disabled = false;
  }
});

refresh().catch(error => { status.textContent = error.message; });
