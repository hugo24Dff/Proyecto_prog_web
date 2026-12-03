import { actualizarPerfil, obtenerMisPedidos, urlPagina } from './api.js';
import { inicializarLayout } from './layout.js';
import { formatearFecha, formatearMoneda, mostrarToast } from './ui.js';
import { validarContrasena, validarEdad, validarNombre, validarTelefono } from './validaciones.js';

const bloqueado = document.getElementById('perfil-bloqueado');
const contenido = document.getElementById('perfil-contenido');
const formPerfil = document.getElementById('form-perfil');
const estadoPedidos = document.getElementById('estado-pedidos');
const listaPedidos = document.getElementById('lista-mis-pedidos');

function llenarFormulario(usuario) {
  document.getElementById('perfil-correo').value = usuario.correo || '';
  document.getElementById('perfil-nombre').value = usuario.nombre || '';
  document.getElementById('perfil-telefono').value = usuario.telefono || '';
  document.getElementById('perfil-edad').value = usuario.edad ?? '';
  document.getElementById('perfil-password').value = '';
}

function renderizarPedidos(pedidos) {
  listaPedidos.replaceChildren();
  if (!Array.isArray(pedidos) || pedidos.length === 0) {
    estadoPedidos.textContent = 'Todavía no has realizado compras. Agrega videojuegos al carrito para obtener tus claves digitales.';
    return;
  }

  estadoPedidos.textContent = `Tienes ${pedidos.length} pedido(s) registrado(s).`;

  pedidos.forEach((pedido) => {
    const card = document.createElement('article');
    card.className = 'pedido-card';

    const top = document.createElement('div');
    top.className = 'pedido-card__top';

    const izq = document.createElement('div');
    const titulo = document.createElement('strong');
    titulo.textContent = `Pedido #${pedido.id} — ${pedido.estado.toUpperCase()}`;
    const fecha = document.createElement('p');
    fecha.className = 'field-hint';
    fecha.textContent = `${formatearFecha(pedido.creado_en)} • ${pedido.metodo_pago} (${pedido.referencia_pago})`;
    izq.append(titulo, fecha);

    const totalEl = document.createElement('strong');
    totalEl.className = 'precio-final';
    totalEl.textContent = formatearMoneda(pedido.total);

    top.append(izq, totalEl);
    card.appendChild(top);

    const ul = document.createElement('ul');
    ul.style.listStyle = 'none';
    ul.style.display = 'flex';
    ul.style.flexDirection = 'column';
    ul.style.gap = '8px';

    (pedido.items || []).forEach((item) => {
      const li = document.createElement('li');
      li.style.display = 'flex';
      li.style.flexWrap = 'wrap';
      li.style.justifyContent = 'space-between';
      li.style.gap = '8px';

      const link = document.createElement('a');
      link.href = `${urlPagina('pages/detalle.html')}?id=${encodeURIComponent(item.videojuego_id)}`;
      link.className = 'catalogo-card__titulo-link';
      link.textContent = `${item.titulo} (x${item.cantidad}) — ${formatearMoneda(item.precio_unitario)}`;

      const clave = document.createElement('span');
      clave.className = 'clave-digital';
      clave.textContent = `Clave: ${item.clave_digital || 'En proceso'}`;

      li.append(link, clave);
      ul.appendChild(li);
    });

    card.appendChild(ul);
    listaPedidos.appendChild(card);
  });
}

async function cargarPedidos() {
  estadoPedidos.textContent = 'Cargando tus pedidos...';
  try {
    const pedidos = await obtenerMisPedidos();
    renderizarPedidos(pedidos);
  } catch (error) {
    estadoPedidos.textContent = `⚠ ${error.message}`;
  }
}

formPerfil?.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const errNom = document.getElementById('err-perfil-nombre');
  const errTel = document.getElementById('err-perfil-telefono');
  const errEdad = document.getElementById('err-perfil-edad');
  const errPass = document.getElementById('err-perfil-password');
  const estado = document.getElementById('estado-perfil');

  [errNom, errTel, errEdad, errPass].forEach((el) => { el.textContent = ''; });
  estado.textContent = '';

  const datos = new FormData(formPerfil);
  const nombre = String(datos.get('nombre') || '');
  const telefono = String(datos.get('telefono') || '');
  const edad = String(datos.get('edad') || '');
  const password = String(datos.get('password') || '');

  const mNom = validarNombre(nombre);
  const mTel = validarTelefono(telefono);
  const mEdad = validarEdad(edad);
  const mPass = password ? validarContrasena(password) : '';

  if (mNom) errNom.textContent = `⚠ ${mNom}`;
  if (mTel) errTel.textContent = `⚠ ${mTel}`;
  if (mEdad) errEdad.textContent = `⚠ ${mEdad}`;
  if (mPass) errPass.textContent = `⚠ ${mPass}`;

  if (mNom || mTel || mEdad || mPass) return;

  const btn = formPerfil.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Guardando...';

  try {
    const res = await actualizarPerfil({
      nombre: nombre.trim(),
      telefono: telefono.trim(),
      edad: edad.trim() || null,
      password,
    });
    llenarFormulario(res.usuario);
    estado.textContent = '✓ Datos actualizados correctamente.';
    mostrarToast('Perfil actualizado.', 'success');
  } catch (error) {
    estado.textContent = `⚠ ${error.message}`;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Guardar cambios';
  }
});

document.addEventListener('tekhstore:compra', cargarPedidos);

document.addEventListener('tekhstore:sesion', (ev) => {
  const usuario = ev.detail;
  if (!usuario) {
    bloqueado.hidden = false;
    contenido.hidden = true;
  } else {
    bloqueado.hidden = true;
    contenido.hidden = false;
    llenarFormulario(usuario);
    cargarPedidos();
  }
});

inicializarLayout();
