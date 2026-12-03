import { obtenerNoticias, obtenerVideojuegos, resolverRuta, urlPagina } from './api.js';
import { crearTarjetaVideojuego } from './cards.js';
import { inicializarLayout } from './layout.js';
import { formatearFecha } from './ui.js';

const listaJuegos = document.getElementById('lista-recomendados');
const estadoJuegos = document.getElementById('estado-recomendados');
const listaNoticias = document.getElementById('lista-noticias-completas');
const estadoNoticias = document.getElementById('estado-noticias-completas');

async function cargar() {
  try {
    const juegos = await obtenerVideojuegos({ destacados: 1, orden: 'destacados' });
    listaJuegos.replaceChildren();
    if (juegos.length === 0) {
      estadoJuegos.textContent = 'No hay recomendaciones destacadas en este momento.';
    } else {
      estadoJuegos.textContent = `${juegos.length} títulos recomendados por TEKHSTORE.`;
      listaJuegos.append(...juegos.map((j) => crearTarjetaVideojuego(j)));
    }
  } catch (error) {
    estadoJuegos.textContent = `⚠ ${error.message}`;
  }

  try {
    const noticias = await obtenerNoticias();
    listaNoticias.replaceChildren();
    if (noticias.length === 0) {
      estadoNoticias.textContent = 'No hay noticias publicadas.';
    } else {
      estadoNoticias.textContent = '';
      noticias.forEach((n) => {
        const card = document.createElement('article');
        card.className = 'noticia-card';

        const img = document.createElement('img');
        img.className = 'noticia-card__img';
        img.src = resolverRuta(n.imagen);
        img.alt = n.titulo;
        img.loading = 'lazy';

        const cat = document.createElement('span');
        cat.className = 'noticia-card__cat';
        cat.textContent = `${n.categoria} • ${formatearFecha(n.creado_en)}`;

        const h3 = document.createElement('h3');
        h3.textContent = n.titulo;

        const contenido = document.createElement('p');
        contenido.textContent = n.contenido;

        card.append(img, cat, h3, contenido);

        if (n.videojuego_id) {
          const link = document.createElement('a');
          link.href = `${urlPagina('pages/detalle.html')}?id=${encodeURIComponent(n.videojuego_id)}`;
          link.className = 'btn-primario';
          link.textContent = `Explorar ${n.videojuego_titulo || 'juego'}`;
          card.appendChild(link);
        }

        listaNoticias.appendChild(card);
      });
    }
  } catch (error) {
    estadoNoticias.textContent = `⚠ ${error.message}`;
  }
}

document.addEventListener('tekhstore:compra', cargar);
inicializarLayout();
cargar();
