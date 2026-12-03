import { resolverRuta, urlPagina } from './api.js';
import { agregarAlCarrito } from './cart.js';
import { guardarFavoritos, obtenerFavoritos } from './layout.js';
import { confirmarAccion, formatearMoneda, mostrarToast } from './ui.js';

export function actualizarBotonFavorito(boton, seleccionado) {
  boton.textContent = seleccionado ? '❤️ En favoritos' : '🤍 Favorito';
  boton.setAttribute('aria-pressed', String(seleccionado));
}

export async function alternarFavorito(juego, boton, alCambiar = null) {
  const favoritos = obtenerFavoritos();
  const quitar = favoritos.includes(juego.id);

  if (quitar) {
    const ok = await confirmarAccion({
      titulo: `¿Quitar ${juego.titulo} de favoritos?`,
      mensaje: 'Podrás volver a agregarlo cuando quieras desde el catálogo.',
      textoConfirmar: 'Quitar',
      textoCancelar: 'Conservar',
      peligroso: true,
    });
    if (!ok) return false;
  }

  try {
    const actuales = obtenerFavoritos();
    const nuevos = quitar
      ? actuales.filter((id) => id !== juego.id)
      : [...new Set([...actuales, juego.id])];
    guardarFavoritos(nuevos);
  } catch {
    mostrarToast('No se pudo actualizar favoritos en tu navegador.', 'error');
    return false;
  }

  actualizarBotonFavorito(boton, !quitar);
  mostrarToast(
    quitar ? 'Eliminado de favoritos.' : 'Agregado a favoritos.',
    'success'
  );

  if (typeof alCambiar === 'function') {
    alCambiar(!quitar);
  }
  return true;
}

export function crearTarjetaVideojuego(juego, { alCambiarFavorito = null } = {}) {
  const esFavorito = obtenerFavoritos().includes(juego.id);
  const urlDetalle = `${urlPagina('pages/detalle.html')}?id=${encodeURIComponent(juego.id)}`;

  const tarjeta = document.createElement('article');
  tarjeta.className = 'game-card catalogo-card';
  if (juego.destacado) {
    tarjeta.classList.add('game-card--featured');
  }

  const mediaLink = document.createElement('a');
  mediaLink.href = urlDetalle;
  mediaLink.className = 'catalogo-card__media';
  mediaLink.setAttribute('aria-label', `Ver detalles de ${juego.titulo}`);

  const imagen = document.createElement('img');
  imagen.className = 'game-card__image';
  imagen.src = resolverRuta(juego.imagen);
  imagen.alt = juego.titulo;
  imagen.loading = 'lazy';
  imagen.onerror = () => {
    imagen.alt = `Imagen no disponible: ${juego.titulo}`;
  };
  mediaLink.appendChild(imagen);

  if (juego.stock <= 0) {
    const badge = document.createElement('span');
    badge.className = 'badge-flotante badge-agotado';
    badge.textContent = 'Agotado';
    mediaLink.appendChild(badge);
  } else if (juego.descuento > 0) {
    const badge = document.createElement('span');
    badge.className = 'badge-flotante';
    badge.textContent = `-${juego.descuento}%`;
    mediaLink.appendChild(badge);
  }

  const contenido = document.createElement('div');
  contenido.className = 'catalogo-card__contenido';

  const titulo = document.createElement('h3');
  const tituloLink = document.createElement('a');
  tituloLink.href = urlDetalle;
  tituloLink.className = 'catalogo-card__titulo-link';
  tituloLink.textContent = juego.titulo;
  titulo.appendChild(tituloLink);

  const meta = document.createElement('p');
  meta.className = 'catalogo-card__meta';
  meta.textContent = `${juego.genero} • ${juego.plataforma}`;

  const descripcion = document.createElement('p');
  descripcion.textContent = juego.descripcion;

  const precioWrap = document.createElement('div');
  precioWrap.className = 'catalogo-card__precio-wrap';
  if (juego.descuento > 0) {
    const orig = document.createElement('span');
    orig.className = 'precio-original';
    orig.textContent = formatearMoneda(juego.precio);
    precioWrap.appendChild(orig);
  }
  const precioFinal = document.createElement('span');
  precioFinal.className = 'precio-final';
  precioFinal.textContent = formatearMoneda(juego.precio_final ?? juego.precio);
  precioWrap.appendChild(precioFinal);

  const acciones = document.createElement('div');
  acciones.className = 'catalogo-card__acciones';

  const btnCarrito = document.createElement('button');
  btnCarrito.type = 'button';
  btnCarrito.className = 'btn-primario';
  btnCarrito.disabled = juego.stock <= 0;
  btnCarrito.textContent = juego.stock > 0 ? '🛒 Agregar al carrito' : 'Sin stock disponible';
  btnCarrito.addEventListener('click', () => agregarAlCarrito(juego, 1));

  const filaSecundaria = document.createElement('div');
  filaSecundaria.className = 'catalogo-card__acciones-fila';

  const linkDetalle = document.createElement('a');
  linkDetalle.href = urlDetalle;
  linkDetalle.className = 'btn-secundario';
  linkDetalle.textContent = 'Ver detalle';

  const btnFavorito = document.createElement('button');
  btnFavorito.type = 'button';
  btnFavorito.className = 'btn-secundario';
  actualizarBotonFavorito(btnFavorito, esFavorito);
  btnFavorito.addEventListener('click', () => {
    alternarFavorito(juego, btnFavorito, alCambiarFavorito);
  });

  filaSecundaria.append(linkDetalle, btnFavorito);
  acciones.append(btnCarrito, filaSecundaria);

  contenido.append(titulo, meta, descripcion, precioWrap, acciones);
  tarjeta.append(mediaLink, contenido);

  return tarjeta;
}
