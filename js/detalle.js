import { obtenerVideojuego, obtenerVideojuegos, resolverRuta, urlPagina } from './api.js';
import { actualizarBotonFavorito, alternarFavorito, crearTarjetaVideojuego } from './cards.js';
import { agregarAlCarrito } from './cart.js';
import { inicializarLayout, obtenerFavoritos } from './layout.js';
import { formatearFecha, formatearMoneda } from './ui.js';

const estado = document.getElementById('estado-detalle');
const contenedor = document.getElementById('detalle-contenedor');
const breadcrumbTitulo = document.getElementById('breadcrumb-titulo');
const relacionadosCont = document.getElementById('juegos-relacionados');
const seccionRelacionados = document.getElementById('seccion-relacionados');

let juegoActual = null;

function renderizarDetalle(juego) {
  juegoActual = juego;
  document.title = `${juego.titulo} | TEKHSTORE`;
  if (breadcrumbTitulo) breadcrumbTitulo.textContent = juego.titulo;

  const esFav = obtenerFavoritos().includes(juego.id);
  const enStock = juego.stock > 0;

  contenedor.innerHTML = '';

  const card = document.createElement('article');
  card.className = 'detalle-card';

  const imgWrap = document.createElement('div');
  const img = document.createElement('img');
  img.className = 'detalle-imagen';
  img.src = resolverRuta(juego.imagen);
  img.alt = juego.titulo;
  imgWrap.appendChild(img);

  const info = document.createElement('div');
  info.className = 'detalle-info';

  const h1 = document.createElement('h1');
  h1.textContent = juego.titulo;

  const precios = document.createElement('div');
  precios.className = 'catalogo-card__precio-wrap';
  if (juego.descuento > 0) {
    const badge = document.createElement('span');
    badge.className = 'noticia-card__cat';
    badge.textContent = `Ahorra ${juego.descuento}%`;
    const orig = document.createElement('span');
    orig.className = 'precio-original';
    orig.textContent = formatearMoneda(juego.precio);
    precios.append(badge, orig);
  }
  const finalPrecio = document.createElement('span');
  finalPrecio.className = 'precio-final';
  finalPrecio.style.fontSize = '1.5rem';
  finalPrecio.textContent = formatearMoneda(juego.precio_final ?? juego.precio);
  precios.appendChild(finalPrecio);

  const specs = document.createElement('div');
  specs.className = 'detalle-specs';
  const specItems = [
    ['GÉNERO', juego.genero],
    ['PLATAFORMA', juego.plataforma],
    ['DESARROLLADOR', juego.desarrollador],
    ['LANZAMIENTO', formatearFecha(juego.fecha_lanzamiento)],
    ['DISPONIBILIDAD', enStock ? `${juego.stock} claves digitales` : 'Agotado'],
    ['VENTAS', `${juego.total_vendidos} copias`],
  ];
  specItems.forEach(([label, valor]) => {
    const item = document.createElement('div');
    item.className = 'detalle-spec';
    const st = document.createElement('strong');
    st.textContent = label;
    const sp = document.createElement('span');
    sp.textContent = valor;
    item.append(st, sp);
    specs.appendChild(item);
  });

  const desc = document.createElement('p');
  desc.className = 'detalle-descripcion';
  desc.textContent = juego.descripcion;

  const compra = document.createElement('div');
  compra.className = 'detalle-compra';

  const cantWrap = document.createElement('div');
  cantWrap.className = 'detalle-cantidad';
  const cantLabel = document.createElement('label');
  cantLabel.htmlFor = 'detalle-cant';
  cantLabel.textContent = 'Cantidad';
  const cantInput = document.createElement('input');
  cantInput.id = 'detalle-cant';
  cantInput.type = 'number';
  cantInput.inputMode = 'numeric';
  cantInput.min = '1';
  cantInput.max = String(Math.max(1, juego.stock));
  cantInput.value = '1';
  cantInput.disabled = !enStock;
  cantWrap.append(cantLabel, cantInput);

  const btnCarrito = document.createElement('button');
  btnCarrito.type = 'button';
  btnCarrito.className = 'btn-primario';
  btnCarrito.disabled = !enStock;
  btnCarrito.textContent = enStock ? '🛒 Agregar al carrito' : 'Producto agotado';
  btnCarrito.addEventListener('click', () => {
    const cant = Math.max(1, Math.min(juego.stock, Number(cantInput.value) || 1));
    agregarAlCarrito(juego, cant);
  });

  const btnFav = document.createElement('button');
  btnFav.type = 'button';
  btnFav.className = 'btn-secundario';
  actualizarBotonFavorito(btnFav, esFav);
  btnFav.addEventListener('click', () => alternarFavorito(juego, btnFav));

  const btnVolver = document.createElement('a');
  btnVolver.href = urlPagina('index.html');
  btnVolver.className = 'btn-secundario';
  btnVolver.textContent = '← Volver al catálogo';

  compra.append(cantWrap, btnCarrito, btnFav, btnVolver);
  info.append(h1, precios, specs, desc, compra);
  card.append(imgWrap, info);
  contenedor.appendChild(card);
}

async function cargarRelacionados(juego) {
  if (!relacionadosCont || !seccionRelacionados) return;
  try {
    const todos = await obtenerVideojuegos({ genero: juego.genero });
    const otros = todos.filter((item) => item.id !== juego.id).slice(0, 3);
    if (otros.length === 0) {
      seccionRelacionados.hidden = true;
      return;
    }
    seccionRelacionados.hidden = false;
    relacionadosCont.replaceChildren(...otros.map((item) => crearTarjetaVideojuego(item)));
  } catch {
    seccionRelacionados.hidden = true;
  }
}

async function cargarDetalle() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  if (!id || !/^\d+$/.test(id)) {
    estado.textContent = '⚠ No se indicó un identificador de videojuego válido.';
    return;
  }

  estado.textContent = 'Cargando información del videojuego...';

  try {
    const juego = await obtenerVideojuego(id);
    estado.textContent = '';
    renderizarDetalle(juego);
    cargarRelacionados(juego);
  } catch (error) {
    estado.textContent = `⚠ ${error.message}`;
  }
}

document.addEventListener('tekhstore:compra', () => {
  if (juegoActual) {
    cargarDetalle();
  }
});

inicializarLayout();
cargarDetalle();
