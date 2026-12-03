import { crearPedido, resolverRuta, urlPagina } from './api.js';
import { confirmarAccion, formatearMoneda, mostrarAlerta, mostrarToast } from './ui.js';

const CLAVE_CARRITO = 'tekhstore_carrito';

let usuarioActual = null;
let focoPrevioDrawer = null;

export function setUsuarioCarrito(usuario) {
  usuarioActual = usuario;
  const drawer = document.getElementById('drawer-carrito');
  if (drawer && !drawer.hidden) {
    renderizarDrawer();
  }
}

export function obtenerCarrito() {
  try {
    const raw = localStorage.getItem(CLAVE_CARRITO);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function guardarCarrito(items) {
  localStorage.setItem(CLAVE_CARRITO, JSON.stringify(items));
  actualizarBadgeCarrito(items);
  document.dispatchEvent(new CustomEvent('tekhstore:carrito', { detail: items }));
}

export function contarItemsCarrito() {
  return obtenerCarrito().reduce((acc, item) => acc + (Number(item.cantidad) || 0), 0);
}

export function actualizarBadgeCarrito(items = obtenerCarrito()) {
  const badge = document.getElementById('contador-carrito');
  if (badge) {
    badge.textContent = String(items.reduce((acc, item) => acc + (Number(item.cantidad) || 0), 0));
  }
}

export function agregarAlCarrito(juego, cantidad = 1) {
  if (!juego || (Number(juego.stock) || 0) < 1) {
    mostrarAlerta({
      titulo: 'Producto agotado',
      mensaje: 'Este videojuego no tiene copias digitales disponibles en este momento.',
      tipo: 'error',
    });
    return false;
  }

  const carrito = obtenerCarrito();
  const existente = carrito.find((item) => item.id === juego.id);
  const stockMax = Number(juego.stock) || 1;
  const cantSolicitada = Math.max(1, Number(cantidad) || 1);

  if (existente) {
    const nuevaCant = existente.cantidad + cantSolicitada;
    if (nuevaCant > stockMax) {
      mostrarToast(`Solo hay ${stockMax} copias disponibles de ${juego.titulo}.`, 'error');
      return false;
    }
    existente.cantidad = nuevaCant;
    existente.precio_final = Number(juego.precio_final ?? juego.precio);
    existente.stock = stockMax;
  } else {
    carrito.push({
      id: juego.id,
      titulo: juego.titulo,
      imagen: juego.imagen,
      precio_final: Number(juego.precio_final ?? juego.precio),
      stock: stockMax,
      cantidad: Math.min(cantSolicitada, stockMax),
    });
  }

  guardarCarrito(carrito);
  mostrarToast(`${juego.titulo} agregado al carrito.`, 'success');
  return true;
}

function asegurarDrawer() {
  let backdrop = document.getElementById('drawer-carrito');
  if (backdrop) return backdrop;

  backdrop = document.createElement('div');
  backdrop.id = 'drawer-carrito';
  backdrop.className = 'drawer-backdrop';
  backdrop.hidden = true;
  backdrop.innerHTML = `
    <aside class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="carrito-titulo">
      <header class="drawer-header">
        <h2 id="carrito-titulo">Carrito de compras</h2>
        <button type="button" id="cerrar-carrito" class="icon-btn" aria-label="Cerrar carrito">✕</button>
      </header>
      <div id="carrito-cuerpo" class="drawer-body"></div>
      <footer id="carrito-pie" class="drawer-footer"></footer>
    </aside>
  `;

  document.body.appendChild(backdrop);

  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) cerrarCarrito();
  });

  backdrop.querySelector('#cerrar-carrito').addEventListener('click', cerrarCarrito);

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !backdrop.hidden) {
      cerrarCarrito();
    }
  });

  return backdrop;
}

export function abrirCarrito() {
  const backdrop = asegurarDrawer();
  focoPrevioDrawer = document.activeElement;
  renderizarDrawer();
  backdrop.hidden = false;
  backdrop.querySelector('#cerrar-carrito').focus();
}

export function cerrarCarrito() {
  const backdrop = document.getElementById('drawer-carrito');
  if (backdrop) {
    backdrop.hidden = true;
  }
  if (focoPrevioDrawer && typeof focoPrevioDrawer.focus === 'function') {
    focoPrevioDrawer.focus();
  }
}

function renderizarDrawer() {
  const cuerpo = document.getElementById('carrito-cuerpo');
  const pie = document.getElementById('carrito-pie');
  if (!cuerpo || !pie) return;

  const carrito = obtenerCarrito();
  cuerpo.replaceChildren();
  pie.replaceChildren();

  if (carrito.length === 0) {
    const vacio = document.createElement('p');
    vacio.textContent = 'Tu carrito está vacío. Explora el catálogo para agregar videojuegos.';
    cuerpo.appendChild(vacio);
    return;
  }

  let total = 0;

  carrito.forEach((item) => {
    total += item.precio_final * item.cantidad;

    const fila = document.createElement('div');
    fila.className = 'cart-item';

    const img = document.createElement('img');
    img.src = resolverRuta(item.imagen);
    img.alt = item.titulo;

    const info = document.createElement('div');
    const titulo = document.createElement('strong');
    titulo.textContent = item.titulo;
    const precio = document.createElement('p');
    precio.textContent = `${formatearMoneda(item.precio_final)} c/u`;

    const controles = document.createElement('div');
    controles.className = 'cart-item__controls';

    const btnMenos = document.createElement('button');
    btnMenos.type = 'button';
    btnMenos.className = 'cart-qty-btn';
    btnMenos.textContent = '−';
    btnMenos.setAttribute('aria-label', `Disminuir cantidad de ${item.titulo}`);
    btnMenos.addEventListener('click', () => {
      const actual = obtenerCarrito();
      const idx = actual.findIndex((i) => i.id === item.id);
      if (idx === -1) return;
      if (actual[idx].cantidad <= 1) {
        actual.splice(idx, 1);
      } else {
        actual[idx].cantidad -= 1;
      }
      guardarCarrito(actual);
      renderizarDrawer();
    });

    const cantTxt = document.createElement('span');
    cantTxt.textContent = `Cant: ${item.cantidad}`;

    const btnMas = document.createElement('button');
    btnMas.type = 'button';
    btnMas.className = 'cart-qty-btn';
    btnMas.textContent = '+';
    btnMas.setAttribute('aria-label', `Aumentar cantidad de ${item.titulo}`);
    btnMas.addEventListener('click', () => {
      const actual = obtenerCarrito();
      const target = actual.find((i) => i.id === item.id);
      if (!target) return;
      if (target.cantidad >= target.stock) {
        mostrarToast(`Máximo disponible: ${target.stock}.`, 'error');
        return;
      }
      target.cantidad += 1;
      guardarCarrito(actual);
      renderizarDrawer();
    });

    const btnQuitar = document.createElement('button');
    btnQuitar.type = 'button';
    btnQuitar.className = 'btn-peligro';
    btnQuitar.textContent = 'Quitar';
    btnQuitar.addEventListener('click', () => {
      const actual = obtenerCarrito().filter((i) => i.id !== item.id);
      guardarCarrito(actual);
      renderizarDrawer();
    });

    controles.append(btnMenos, cantTxt, btnMas, btnQuitar);
    info.append(titulo, precio, controles);
    fila.append(img, info);
    cuerpo.appendChild(fila);
  });

  const resumenTotal = document.createElement('div');
  resumenTotal.style.display = 'flex';
  resumenTotal.style.justifyContent = 'space-between';
  resumenTotal.style.fontWeight = '700';
  resumenTotal.innerHTML = `<span>Total a pagar:</span><span>${formatearMoneda(total)}</span>`;
  pie.appendChild(resumenTotal);

  if (!usuarioActual) {
    const aviso = document.createElement('p');
    aviso.className = 'field-hint';
    aviso.textContent = 'Inicia sesión para finalizar tu compra y recibir tus claves digitales. Tus artículos se conservarán en el carrito.';
    const linkLogin = document.createElement('a');
    linkLogin.className = 'btn-primario';
    linkLogin.href = `${urlPagina('pages/registration.html')}?redirect=${encodeURIComponent(window.location.href)}`;
    linkLogin.textContent = 'Iniciar sesión para comprar';
    pie.append(aviso, linkLogin);
  } else {
    const form = document.createElement('form');
    form.id = 'form-checkout';
    form.noValidate = true;

    const compradorInfo = document.createElement('p');
    compradorInfo.className = 'field-hint';
    compradorInfo.textContent = `Comprando como ${usuarioActual.nombre} (${usuarioActual.correo})`;

    const campos = document.createElement('div');
    campos.innerHTML = `
      <div class="form-group">
        <label for="chk-metodo">Método de pago</label>
        <select id="chk-metodo" name="metodo_pago" required>
          <option value="Tarjeta">Tarjeta de crédito / débito</option>
          <option value="Transferencia">Transferencia SPEI</option>
          <option value="PayPal">PayPal</option>
        </select>
      </div>
      <div class="form-group">
        <label for="chk-referencia">Últimos 4 dígitos o referencia</label>
        <input id="chk-referencia" name="referencia_pago" type="text" inputmode="numeric" maxlength="19" placeholder="Ej. 4242" required>
        <span class="field-hint">Ingresa al menos 4 dígitos (se cifra con AES en la base de datos).</span>
        <span id="err-chk-ref" class="error" aria-live="polite"></span>
      </div>
      <div class="form-group">
        <label for="chk-rfc">RFC de facturación (opcional)</label>
        <input id="chk-rfc" name="rfc" type="text" maxlength="13" placeholder="Ej. XAXX010101000">
        <span id="err-chk-rfc" class="error" aria-live="polite"></span>
      </div>
      <button type="submit" class="btn-primario" style="width: 100%;">Confirmar y pagar ${formatearMoneda(total)}</button>
    `;
    form.append(compradorInfo, campos);

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const errRef = form.querySelector('#err-chk-ref');
      const errRfc = form.querySelector('#err-chk-rfc');
      errRef.textContent = '';
      errRfc.textContent = '';

      const datos = new FormData(form);
      const referencia = String(datos.get('referencia_pago') || '').trim();
      const rfc = String(datos.get('rfc') || '').trim();
      const digitos = referencia.replace(/\D+/g, '');

      if (digitos.length < 4) {
        errRef.textContent = '⚠ Ingresa al menos 4 dígitos de tu tarjeta o referencia.';
        form.querySelector('#chk-referencia').focus();
        return;
      }

      if (rfc !== '' && !/^[A-Za-zÑñ&]{3,4}\d{6}[A-Za-z0-9]{3}$/.test(rfc)) {
        errRfc.textContent = '⚠ Formato inválido. Ejemplo: XAXX010101000.';
        form.querySelector('#chk-rfc').focus();
        return;
      }

      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Procesando compra...';

      try {
        const res = await crearPedido({
          metodo_pago: datos.get('metodo_pago'),
          referencia_pago: referencia,
          rfc,
          items: carrito.map((i) => ({ videojuego_id: i.id, cantidad: i.cantidad })),
        });

        guardarCarrito([]);
        cerrarCarrito();
        document.dispatchEvent(new CustomEvent('tekhstore:compra', { detail: res.pedido }));

        const claves = (res.pedido?.items || [])
          .map((it) => `${it.titulo}: ${it.clave_digital}`)
          .join(' | ');

        await mostrarAlerta({
          titulo: `Pedido #${res.pedido?.id ?? ''} confirmado`,
          mensaje: `${res.mensaje} Claves generadas: ${claves}. Puedes consultarlas siempre en Mi Perfil.`,
          tipo: 'success',
        });
      } catch (error) {
        await mostrarAlerta({
          titulo: 'No se pudo completar el pedido',
          mensaje: error.message,
          tipo: 'error',
        });
      } finally {
        btn.disabled = false;
        btn.textContent = `Confirmar y pagar ${formatearMoneda(total)}`;
      }
    });

    pie.appendChild(form);
  }

  const btnVaciar = document.createElement('button');
  btnVaciar.type = 'button';
  btnVaciar.className = 'btn-peligro';
  btnVaciar.textContent = 'Vaciar carrito';
  btnVaciar.addEventListener('click', async () => {
    const ok = await confirmarAccion({
      titulo: '¿Vaciar carrito?',
      mensaje: 'Se quitarán todos los videojuegos del carrito actual.',
      textoConfirmar: 'Vaciar',
      peligroso: true,
    });
    if (ok) {
      guardarCarrito([]);
      renderizarDrawer();
    }
  });
  pie.appendChild(btnVaciar);
}
