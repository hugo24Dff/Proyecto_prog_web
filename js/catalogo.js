import { obtenerNoticias, obtenerVideojuegos, resolverRuta, urlPagina } from './api.js';
import { crearTarjetaVideojuego } from './cards.js';
import { inicializarLayout, obtenerFavoritos } from './layout.js';
import { formatearFecha } from './ui.js';

const contenedor = document.getElementById('lista-videojuegos');
const estado = document.getElementById('estado-catalogo');
const buscador = document.getElementById('buscador-juegos');
const filtroGenero = document.getElementById('filtro-genero');
const ordenCatalogo = document.getElementById('orden-catalogo');
const botonOfertas = document.getElementById('filtrar-ofertas');
const botonFavoritos = document.getElementById('ver-favoritos');
const botonLimpiar = document.getElementById('limpiar-filtro');
const botonReintentar = document.getElementById('reintentar-catalogo');
const listaNoticias = document.getElementById('lista-noticias');
const estadoNoticias = document.getElementById('estado-noticias');

let videojuegos = [];
let soloFavoritos = false;
let soloOfertas = false;

function aplicarOrden(lista) {
  const orden = ordenCatalogo?.value || 'destacados';
  const copia = [...lista];
  if (orden === 'precio_asc') {
    copia.sort((a, b) => a.precio_final - b.precio_final);
  } else if (orden === 'precio_desc') {
    copia.sort((a, b) => b.precio_final - a.precio_final);
  } else if (orden === 'titulo_asc') {
    copia.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
  } else {
    copia.sort((a, b) => Number(b.destacado) - Number(a.destacado) || a.id - b.id);
  }
  return copia;
}

function renderizarCatalogo() {
  const texto = (buscador?.value || '').trim().toLocaleLowerCase('es');
  const generoSeleccionado = filtroGenero?.value || 'todos';
  const favoritos = obtenerFavoritos();

  const filtrados = videojuegos.filter((juego) => {
    const coincideTexto =
      juego.titulo.toLocaleLowerCase('es').includes(texto) ||
      juego.genero.toLocaleLowerCase('es').includes(texto) ||
      (juego.desarrollador || '').toLocaleLowerCase('es').includes(texto);
    const coincideGenero = generoSeleccionado === 'todos' || juego.genero === generoSeleccionado;
    const coincideFavorito = !soloFavoritos || favoritos.includes(juego.id);
    const coincideOferta = !soloOfertas || juego.descuento > 0;
    return coincideTexto && coincideGenero && coincideFavorito && coincideOferta;
  });

  const ordenados = aplicarOrden(filtrados);
  contenedor.replaceChildren();

  if (ordenados.length === 0) {
    if (videojuegos.length === 0) {
      estado.textContent = 'El catálogo está vacío en este momento.';
    } else if (soloFavoritos && favoritos.length === 0) {
      estado.textContent = 'Todavía no tienes videojuegos guardados en favoritos.';
    } else {
      estado.textContent = 'No se encontraron videojuegos con los filtros seleccionados.';
    }
    return;
  }

  estado.textContent = ordenados.length === 1
    ? '1 videojuego encontrado.'
    : `${ordenados.length} videojuegos encontrados.`;

  contenedor.append(
    ...ordenados.map((juego) =>
      crearTarjetaVideojuego(juego, {
        alCambiarFavorito: (seleccionado) => {
          if (soloFavoritos && !seleccionado) {
            renderizarCatalogo();
          }
        },
      })
    )
  );
}

async function cargarVideojuegos() {
  estado.textContent = 'Cargando catálogo de videojuegos...';
  botonReintentar.hidden = true;
  contenedor.replaceChildren();

  try {
    const datos = await obtenerVideojuegos();
    if (!Array.isArray(datos)) {
      throw new Error('La respuesta del catálogo no tiene el formato esperado.');
    }

    videojuegos = datos;

    const seleccionPrevia = filtroGenero.value;
    filtroGenero.replaceChildren(new Option('Todos los géneros', 'todos'));
    const generos = [...new Set(videojuegos.map((j) => j.genero))].sort((a, b) =>
      a.localeCompare(b, 'es')
    );
    generos.forEach((genero) => {
      filtroGenero.appendChild(new Option(genero, genero));
    });
    if (generos.includes(seleccionPrevia)) {
      filtroGenero.value = seleccionPrevia;
    }

    renderizarCatalogo();
  } catch (error) {
    estado.textContent = `⚠ ${error.message}`;
    botonReintentar.hidden = false;
  }
}

async function cargarNoticias() {
  if (!listaNoticias || !estadoNoticias) return;
  estadoNoticias.textContent = 'Cargando novedades...';

  try {
    const noticias = await obtenerNoticias();
    listaNoticias.replaceChildren();

    if (!Array.isArray(noticias) || noticias.length === 0) {
      estadoNoticias.textContent = 'No hay noticias publicadas por ahora.';
      return;
    }

    estadoNoticias.textContent = '';
    noticias.slice(0, 3).forEach((noticia) => {
      const card = document.createElement('article');
      card.className = 'noticia-card';

      const img = document.createElement('img');
      img.className = 'noticia-card__img';
      img.src = resolverRuta(noticia.imagen);
      img.alt = noticia.titulo;
      img.loading = 'lazy';

      const cat = document.createElement('span');
      cat.className = 'noticia-card__cat';
      cat.textContent = `${noticia.categoria} • ${formatearFecha(noticia.creado_en)}`;

      const h3 = document.createElement('h3');
      h3.textContent = noticia.titulo;

      const p = document.createElement('p');
      p.textContent = noticia.resumen;

      card.append(img, cat, h3, p);

      if (noticia.videojuego_id) {
        const link = document.createElement('a');
        link.href = `${urlPagina('pages/detalle.html')}?id=${encodeURIComponent(noticia.videojuego_id)}`;
        link.className = 'btn-secundario';
        link.textContent = `Ver ${noticia.videojuego_titulo || 'videojuego'}`;
        card.appendChild(link);
      }

      listaNoticias.appendChild(card);
    });
  } catch {
    estadoNoticias.textContent = 'No se pudieron cargar las noticias en este momento.';
  }
}

buscador?.addEventListener('input', renderizarCatalogo);
filtroGenero?.addEventListener('change', renderizarCatalogo);
ordenCatalogo?.addEventListener('change', renderizarCatalogo);

botonOfertas?.addEventListener('click', () => {
  soloOfertas = !soloOfertas;
  botonOfertas.setAttribute('aria-pressed', String(soloOfertas));
  botonOfertas.textContent = soloOfertas ? '🔥 Solo ofertas (activo)' : '🔥 Solo ofertas';
  renderizarCatalogo();
});

botonFavoritos?.addEventListener('click', () => {
  soloFavoritos = !soloFavoritos;
  botonFavoritos.setAttribute('aria-pressed', String(soloFavoritos));
  renderizarCatalogo();
});

botonLimpiar?.addEventListener('click', () => {
  buscador.value = '';
  filtroGenero.value = 'todos';
  if (ordenCatalogo) ordenCatalogo.value = 'destacados';
  soloFavoritos = false;
  soloOfertas = false;
  botonFavoritos?.setAttribute('aria-pressed', 'false');
  if (botonOfertas) {
    botonOfertas.setAttribute('aria-pressed', 'false');
    botonOfertas.textContent = '🔥 Solo ofertas';
  }
  renderizarCatalogo();
});

botonReintentar?.addEventListener('click', cargarVideojuegos);
document.addEventListener('tekhstore:compra', cargarVideojuegos);

const params = new URLSearchParams(window.location.search);
if (params.get('buscar') && buscador) {
  buscador.value = params.get('buscar');
}
if (params.get('favoritos') === '1') {
  soloFavoritos = true;
  botonFavoritos?.setAttribute('aria-pressed', 'true');
}

inicializarLayout({ esCatalogo: true });
cargarVideojuegos();
cargarNoticias();
