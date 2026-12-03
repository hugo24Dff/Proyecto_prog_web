import { obtenerVideojuegos, urlPagina } from './api.js';
import { agregarAlCarrito } from './cart.js';
import { inicializarLayout } from './layout.js';
import { formatearMoneda } from './ui.js';

const cuerpo = document.getElementById('tabla-catalogo-body');
const estado = document.getElementById('estado-tabla');
const filtro = document.getElementById('filtro-tabla');

let juegos = [];

function renderizar() {
  const texto = (filtro?.value || '').trim().toLocaleLowerCase('es');
  const filtrados = juegos.filter((j) =>
    j.titulo.toLocaleLowerCase('es').includes(texto) ||
    j.genero.toLocaleLowerCase('es').includes(texto) ||
    j.plataforma.toLocaleLowerCase('es').includes(texto)
  );

  cuerpo.replaceChildren();
  if (filtrados.length === 0) {
    estado.textContent = 'No hay registros que coincidan con tu búsqueda.';
    return;
  }
  estado.textContent = `Mostrando ${filtrados.length} videojuegos.`;

  filtrados.forEach((j) => {
    const tr = document.createElement('tr');
    const urlDet = `${urlPagina('pages/detalle.html')}?id=${encodeURIComponent(j.id)}`;

    const tdTitulo = document.createElement('td');
    const strongTitulo = document.createElement('strong');
    const linkTitulo = document.createElement('a');
    linkTitulo.href = urlDet;
    linkTitulo.className = 'catalogo-card__titulo-link';
    linkTitulo.textContent = j.titulo;
    strongTitulo.appendChild(linkTitulo);
    tdTitulo.appendChild(strongTitulo);

    const tdGenero = document.createElement('td');
    tdGenero.textContent = j.genero;

    const tdPlat = document.createElement('td');
    tdPlat.textContent = j.plataforma;

    const tdPrecio = document.createElement('td');
    if (j.descuento > 0) {
      const orig = document.createElement('span');
      orig.className = 'precio-original';
      orig.textContent = formatearMoneda(j.precio);
      tdPrecio.append(orig, ' ');
    }
    const finalEl = document.createElement('strong');
    finalEl.textContent = formatearMoneda(j.precio_final);
    tdPrecio.appendChild(finalEl);

    const tdDesc = document.createElement('td');
    tdDesc.textContent = j.descuento > 0 ? `-${j.descuento}%` : '—';

    const tdStock = document.createElement('td');
    tdStock.textContent = j.stock > 0 ? `${j.stock} disp.` : 'Agotado';

    const tdAcc = document.createElement('td');
    tdAcc.className = 'admin-table__acciones';

    const btnVer = document.createElement('a');
    btnVer.href = urlDet;
    btnVer.className = 'btn-secundario';
    btnVer.textContent = 'Detalle';

    const btnAdd = document.createElement('button');
    btnAdd.type = 'button';
    btnAdd.className = 'btn-primario';
    btnAdd.disabled = j.stock <= 0;
    btnAdd.textContent = j.stock > 0 ? 'Agregar' : 'Agotado';
    btnAdd.addEventListener('click', () => agregarAlCarrito(j, 1));

    tdAcc.append(btnVer, btnAdd);
    tr.append(tdTitulo, tdGenero, tdPlat, tdPrecio, tdDesc, tdStock, tdAcc);
    cuerpo.appendChild(tr);
  });
}

async function cargar() {
  estado.textContent = 'Cargando catálogo...';
  try {
    juegos = await obtenerVideojuegos();
    renderizar();
  } catch (error) {
    estado.textContent = `⚠ ${error.message}`;
  }
}

filtro?.addEventListener('input', renderizar);
document.addEventListener('tekhstore:compra', cargar);
inicializarLayout();
cargar();
