import { obtenerVideojuegos } from './api.js';
import { crearTarjetaVideojuego } from './cards.js';
import { inicializarLayout } from './layout.js';

const lista = document.getElementById('lista-ofertas');
const estado = document.getElementById('estado-ofertas');
const orden = document.getElementById('orden-ofertas');
const btnReintentar = document.getElementById('reintentar-ofertas');

let ofertas = [];

function renderizar() {
  const copia = [...ofertas];
  if (orden.value === 'descuento_desc') {
    copia.sort((a, b) => b.descuento - a.descuento);
  } else if (orden.value === 'precio_asc') {
    copia.sort((a, b) => a.precio_final - b.precio_final);
  }

  lista.replaceChildren();
  if (copia.length === 0) {
    estado.textContent = 'Actualmente no hay videojuegos en oferta.';
    return;
  }
  estado.textContent = `${copia.length} ofertas disponibles ahora.`;
  lista.append(...copia.map((j) => crearTarjetaVideojuego(j)));
}

async function cargar() {
  estado.textContent = 'Cargando ofertas...';
  btnReintentar.hidden = true;
  try {
    ofertas = await obtenerVideojuegos({ ofertas: 1 });
    renderizar();
  } catch (error) {
    estado.textContent = `⚠ ${error.message}`;
    btnReintentar.hidden = false;
  }
}

orden?.addEventListener('change', renderizar);
btnReintentar?.addEventListener('click', cargar);
document.addEventListener('tekhstore:compra', cargar);

inicializarLayout();
cargar();
