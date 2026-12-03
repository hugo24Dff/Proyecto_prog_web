import {
  actualizarEstadoPedido,
  actualizarNoticia,
  actualizarUsuarioAdmin,
  actualizarVideojuego,
  aplicarDescuentoGenero,
  crearNoticia,
  crearVideojuego,
  eliminarNoticia,
  eliminarUsuario,
  eliminarVideojuego,
  obtenerNoticias,
  obtenerResumenAdmin,
  obtenerTodosPedidos,
  obtenerUsuarios,
  obtenerVideojuegos,
  urlPagina,
} from './api.js';
import { inicializarLayout } from './layout.js';
import { confirmarAccion, formatearFecha, formatearMoneda, mostrarToast } from './ui.js';

const bloqueado = document.getElementById('admin-bloqueado');
const bloqueadoMsg = document.getElementById('admin-bloqueado-msg');
const contenido = document.getElementById('admin-contenido');
const statsCont = document.getElementById('admin-stats');

let usuarioAdmin = null;
let juegosCache = [];
let noticiasCache = [];

// Navegación de pestañas
const tabs = document.querySelectorAll('.admin-tab');
const panels = {
  juegos: document.getElementById('tab-juegos'),
  noticias: document.getElementById('tab-noticias'),
  usuarios: document.getElementById('tab-usuarios'),
  pedidos: document.getElementById('tab-pedidos'),
  bitacora: document.getElementById('tab-bitacora'),
};

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((t) => t.setAttribute('aria-selected', 'false'));
    tab.setAttribute('aria-selected', 'true');
    const target = tab.dataset.tab;
    Object.entries(panels).forEach(([key, panel]) => {
      panel.hidden = key !== target;
    });
  });
});

// --- RESUMEN Y BITÁCORA ---
async function cargarResumenYBitacora() {
  const data = await obtenerResumenAdmin();
  const r = data.resumen;

  const tarjetas = [
    ['Videojuegos totales', r.total_videojuegos],
    ['En oferta', r.juegos_en_oferta],
    ['Sin stock', r.juegos_sin_stock],
    ['Usuarios activos', r.usuarios_activos],
    ['Pedidos totales', r.total_pedidos],
    ['Ingresos acumulados', formatearMoneda(r.ingresos_totales)],
  ];

  statsCont.replaceChildren();
  tarjetas.forEach(([label, val]) => {
    const card = document.createElement('div');
    card.className = 'stat-card';
    const l = document.createElement('p');
    l.className = 'stat-card__label';
    l.textContent = label;
    const v = document.createElement('p');
    v.className = 'stat-card__value';
    v.textContent = String(val);
    card.append(l, v);
    statsCont.appendChild(card);
  });

  const tbodyBit = document.getElementById('admin-tabla-bitacora');
  tbodyBit.replaceChildren();
  (data.bitacora || []).forEach((b) => {
    const tr = document.createElement('tr');
    [formatearFecha(b.fecha), b.accion, b.videojuego_id ?? '—', b.detalle].forEach((txt) => {
      const td = document.createElement('td');
      td.textContent = String(txt);
      tr.appendChild(td);
    });
    tbodyBit.appendChild(tr);
  });
}

// --- VIDEOJUEGOS ---
const formJuego = document.getElementById('admin-form-juego');
const btnCancelarJuego = document.getElementById('btn-cancelar-juego');
const estadoFormJuego = document.getElementById('estado-form-juego');

function limpiarEdicionJuego() {
  formJuego.reset();
  document.getElementById('juego-id').value = '';
  document.getElementById('juego-plataforma').value = 'PC / Steam';
  document.getElementById('juego-stock').value = '25';
  document.getElementById('juego-descuento').value = '0';
  document.getElementById('form-juego-titulo').textContent = 'Registrar videojuego';
  document.getElementById('btn-guardar-juego').textContent = 'Guardar videojuego';
  btnCancelarJuego.hidden = true;
  estadoFormJuego.textContent = '';
}

function editarJuego(juego) {
  document.getElementById('juego-id').value = juego.id;
  document.getElementById('juego-titulo').value = juego.titulo;
  document.getElementById('juego-genero').value = juego.genero;
  document.getElementById('juego-plataforma').value = juego.plataforma;
  document.getElementById('juego-dev').value = juego.desarrollador;
  document.getElementById('juego-precio').value = juego.precio;
  document.getElementById('juego-descuento').value = juego.descuento;
  document.getElementById('juego-stock').value = juego.stock;
  document.getElementById('juego-fecha').value = juego.fecha_lanzamiento || '';
  document.getElementById('juego-imagen').value = juego.imagen;
  document.getElementById('juego-descripcion').value = juego.descripcion;
  document.getElementById('juego-destacado').checked = Boolean(juego.destacado);

  document.getElementById('form-juego-titulo').textContent = `Editando: ${juego.titulo}`;
  document.getElementById('btn-guardar-juego').textContent = 'Actualizar videojuego';
  btnCancelarJuego.hidden = false;
  estadoFormJuego.textContent = '';
  formJuego.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

btnCancelarJuego.addEventListener('click', limpiarEdicionJuego);

async function cargarJuegos() {
  juegosCache = await obtenerVideojuegos();

  const selectNoticia = document.getElementById('noticia-juego');
  if (selectNoticia) {
    const prev = selectNoticia.value;
    selectNoticia.replaceChildren(new Option('Ninguno', ''));
    juegosCache.forEach((j) => selectNoticia.appendChild(new Option(j.titulo, String(j.id))));
    selectNoticia.value = prev;
  }

  const tbody = document.getElementById('admin-tabla-juegos');
  tbody.replaceChildren();

  juegosCache.forEach((j) => {
    const tr = document.createElement('tr');
    [j.id, j.titulo, j.genero, formatearMoneda(j.precio), `${j.descuento}%`, j.stock].forEach((val) => {
      const td = document.createElement('td');
      td.textContent = String(val);
      tr.appendChild(td);
    });

    const tdAcc = document.createElement('td');
    tdAcc.className = 'admin-table__acciones';

    const linkVer = document.createElement('a');
    linkVer.href = `${urlPagina('pages/detalle.html')}?id=${encodeURIComponent(j.id)}`;
    linkVer.className = 'btn-secundario';
    linkVer.textContent = 'Ver';

    const btnEdit = document.createElement('button');
    btnEdit.type = 'button';
    btnEdit.className = 'btn-secundario';
    btnEdit.textContent = 'Editar';
    btnEdit.addEventListener('click', () => editarJuego(j));

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'btn-peligro';
    btnDel.textContent = 'Eliminar';
    btnDel.addEventListener('click', async () => {
      const ok = await confirmarAccion({
        titulo: `¿Eliminar "${j.titulo}"?`,
        mensaje: 'Esta acción eliminará el videojuego del catálogo y quedará registrada en la bitácora.',
        textoConfirmar: 'Eliminar videojuego',
        peligroso: true,
      });
      if (!ok) return;

      try {
        await eliminarVideojuego(j.id);
        mostrarToast(`${j.titulo} eliminado.`, 'success');
        await recargarTodo();
      } catch (error) {
        mostrarToast(error.message, 'error');
      }
    });

    tdAcc.append(linkVer, btnEdit, btnDel);
    tr.appendChild(tdAcc);
    tbody.appendChild(tr);
  });
}

formJuego.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  estadoFormJuego.textContent = '';

  const datos = new FormData(formJuego);
  const id = String(datos.get('id') || '').trim();
  const payload = {
    titulo: String(datos.get('titulo') || '').trim(),
    genero: String(datos.get('genero') || '').trim(),
    plataforma: String(datos.get('plataforma') || '').trim(),
    desarrollador: String(datos.get('desarrollador') || '').trim(),
    precio: Number(datos.get('precio')),
    descuento: Number(datos.get('descuento') || 0),
    stock: Number(datos.get('stock') || 0),
    fecha_lanzamiento: String(datos.get('fecha_lanzamiento') || '').trim(),
    imagen: String(datos.get('imagen') || '').trim(),
    descripcion: String(datos.get('descripcion') || '').trim(),
    destacado: document.getElementById('juego-destacado').checked,
  };

  if (payload.titulo.length < 3) {
    estadoFormJuego.textContent = '⚠ El título debe tener al menos 3 caracteres.';
    return;
  }
  if (payload.descripcion.length < 10) {
    estadoFormJuego.textContent = '⚠ La descripción debe tener al menos 10 caracteres.';
    return;
  }

  const btn = document.getElementById('btn-guardar-juego');
  btn.disabled = true;

  try {
    if (id) {
      await actualizarVideojuego(id, payload);
      mostrarToast('Videojuego actualizado correctamente.', 'success');
    } else {
      await crearVideojuego(payload);
      mostrarToast('Videojuego registrado correctamente.', 'success');
    }
    limpiarEdicionJuego();
    await recargarTodo();
  } catch (error) {
    estadoFormJuego.textContent = `⚠ ${error.message}`;
  } finally {
    btn.disabled = false;
  }
});

document.getElementById('form-descuento-genero').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const genero = document.getElementById('promo-genero').value.trim();
  const descuento = Number(document.getElementById('promo-descuento').value);
  if (!genero) return;

  try {
    const res = await aplicarDescuentoGenero(genero, descuento);
    mostrarToast(`${res.mensaje} (${res.afectados} afectados)`, 'success');
    await recargarTodo();
  } catch (error) {
    mostrarToast(error.message, 'error');
  }
});

// --- NOTICIAS ---
const formNoticia = document.getElementById('admin-form-noticia');
const btnCancelarNoticia = document.getElementById('btn-cancelar-noticia');
const estadoFormNoticia = document.getElementById('estado-form-noticia');

function limpiarEdicionNoticia() {
  formNoticia.reset();
  document.getElementById('noticia-id').value = '';
  document.getElementById('noticia-categoria').value = 'Lanzamiento';
  document.getElementById('noticia-imagen').value = 'assets/img/star-wars-battlefront-2.jpg';
  document.getElementById('noticia-publicado').checked = true;
  document.getElementById('form-noticia-titulo').textContent = 'Publicar noticia o novedad';
  document.getElementById('btn-guardar-noticia').textContent = 'Guardar noticia';
  btnCancelarNoticia.hidden = true;
  estadoFormNoticia.textContent = '';
}

function editarNoticia(n) {
  document.getElementById('noticia-id').value = n.id;
  document.getElementById('noticia-titulo').value = n.titulo;
  document.getElementById('noticia-categoria').value = n.categoria;
  document.getElementById('noticia-juego').value = n.videojuego_id ? String(n.videojuego_id) : '';
  document.getElementById('noticia-imagen').value = n.imagen;
  document.getElementById('noticia-resumen').value = n.resumen;
  document.getElementById('noticia-contenido').value = n.contenido;
  document.getElementById('noticia-publicado').checked = Boolean(n.publicado);

  document.getElementById('form-noticia-titulo').textContent = `Editando noticia: ${n.titulo}`;
  document.getElementById('btn-guardar-noticia').textContent = 'Actualizar noticia';
  btnCancelarNoticia.hidden = false;
  estadoFormNoticia.textContent = '';
}

btnCancelarNoticia.addEventListener('click', limpiarEdicionNoticia);

async function cargarNoticias() {
  noticiasCache = await obtenerNoticias(true);
  const tbody = document.getElementById('admin-tabla-noticias');
  tbody.replaceChildren();

  noticiasCache.forEach((n) => {
    const tr = document.createElement('tr');
    [n.id, n.titulo, n.categoria, n.publicado ? 'Publicada' : 'Borrador'].forEach((val) => {
      const td = document.createElement('td');
      td.textContent = String(val);
      tr.appendChild(td);
    });

    const tdAcc = document.createElement('td');
    tdAcc.className = 'admin-table__acciones';

    const btnEdit = document.createElement('button');
    btnEdit.type = 'button';
    btnEdit.className = 'btn-secundario';
    btnEdit.textContent = 'Editar';
    btnEdit.addEventListener('click', () => editarNoticia(n));

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'btn-peligro';
    btnDel.textContent = 'Eliminar';
    btnDel.addEventListener('click', async () => {
      const ok = await confirmarAccion({
        titulo: `¿Eliminar la noticia "${n.titulo}"?`,
        mensaje: 'Dejará de mostrarse en el portal.',
        textoConfirmar: 'Eliminar noticia',
        peligroso: true,
      });
      if (!ok) return;

      try {
        await eliminarNoticia(n.id);
        mostrarToast('Noticia eliminada.', 'success');
        await recargarTodo();
      } catch (error) {
        mostrarToast(error.message, 'error');
      }
    });

    tdAcc.append(btnEdit, btnDel);
    tr.appendChild(tdAcc);
    tbody.appendChild(tr);
  });
}

formNoticia.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  estadoFormNoticia.textContent = '';

  const datos = new FormData(formNoticia);
  const id = String(datos.get('id') || '').trim();
  const payload = {
    titulo: String(datos.get('titulo') || '').trim(),
    categoria: String(datos.get('categoria') || '').trim(),
    videojuego_id: String(datos.get('videojuego_id') || '').trim() || null,
    imagen: String(datos.get('imagen') || '').trim(),
    resumen: String(datos.get('resumen') || '').trim(),
    contenido: String(datos.get('contenido') || '').trim(),
    publicado: document.getElementById('noticia-publicado').checked,
  };

  try {
    if (id) {
      await actualizarNoticia(id, payload);
      mostrarToast('Noticia actualizada.', 'success');
    } else {
      await crearNoticia(payload);
      mostrarToast('Noticia publicada.', 'success');
    }
    limpiarEdicionNoticia();
    await recargarTodo();
  } catch (error) {
    estadoFormNoticia.textContent = `⚠ ${error.message}`;
  }
});

// --- USUARIOS ---
async function cargarUsuarios() {
  const usuarios = await obtenerUsuarios();
  const tbody = document.getElementById('admin-tabla-usuarios');
  tbody.replaceChildren();

  usuarios.forEach((u) => {
    const tr = document.createElement('tr');

    const tdId = document.createElement('td');
    tdId.textContent = String(u.id);
    const tdNom = document.createElement('td');
    tdNom.textContent = u.nombre;
    const tdCor = document.createElement('td');
    tdCor.textContent = u.correo;
    const tdPed = document.createElement('td');
    tdPed.textContent = String(u.total_pedidos ?? 0);

    const tdRol = document.createElement('td');
    const selRol = document.createElement('select');
    selRol.setAttribute('aria-label', `Rol de ${u.nombre}`);
    selRol.append(new Option('cliente', 'cliente'), new Option('admin', 'admin'));
    selRol.value = u.rol;
    tdRol.appendChild(selRol);

    const tdEst = document.createElement('td');
    const selEst = document.createElement('select');
    selEst.setAttribute('aria-label', `Estado de ${u.nombre}`);
    selEst.append(new Option('Activo', '1'), new Option('Inactivo', '0'));
    selEst.value = u.activo ? '1' : '0';
    tdEst.appendChild(selEst);

    const tdAcc = document.createElement('td');
    tdAcc.className = 'admin-table__acciones';

    const btnSave = document.createElement('button');
    btnSave.type = 'button';
    btnSave.className = 'btn-secundario';
    btnSave.textContent = 'Guardar';
    btnSave.addEventListener('click', async () => {
      try {
        await actualizarUsuarioAdmin(u.id, {
          nombre: u.nombre,
          telefono: u.telefono || '',
          rol: selRol.value,
          activo: selEst.value === '1',
        });
        mostrarToast(`Usuario ${u.nombre} actualizado.`, 'success');
        await recargarTodo();
      } catch (error) {
        mostrarToast(error.message, 'error');
      }
    });

    tdAcc.appendChild(btnSave);

    if (usuarioAdmin && u.id !== usuarioAdmin.id) {
      const btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'btn-peligro';
      btnDel.textContent = 'Eliminar';
      btnDel.addEventListener('click', async () => {
        const ok = await confirmarAccion({
          titulo: `¿Eliminar a "${u.nombre}"?`,
          mensaje: 'Esta acción eliminará la cuenta permanentemente.',
          textoConfirmar: 'Eliminar usuario',
          peligroso: true,
        });
        if (!ok) return;

        try {
          await eliminarUsuario(u.id);
          mostrarToast(`Usuario ${u.nombre} eliminado.`, 'success');
          await recargarTodo();
        } catch (error) {
          mostrarToast(error.message, 'error');
        }
      });
      tdAcc.appendChild(btnDel);
    }

    tr.append(tdId, tdNom, tdCor, tdPed, tdRol, tdEst, tdAcc);
    tbody.appendChild(tr);
  });
}

// --- PEDIDOS ---
async function cargarPedidos() {
  const pedidos = await obtenerTodosPedidos();
  const tbody = document.getElementById('admin-tabla-pedidos');
  tbody.replaceChildren();

  pedidos.forEach((p) => {
    const tr = document.createElement('tr');
    [
      `#${p.id}`,
      `${p.usuario_nombre} (${p.usuario_correo})`,
      `${p.metodo_pago} ${p.referencia_pago}`,
      formatearMoneda(p.total),
      formatearFecha(p.creado_en),
    ].forEach((val) => {
      const td = document.createElement('td');
      td.textContent = String(val);
      tr.appendChild(td);
    });

    const tdEst = document.createElement('td');
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', `Estado del pedido ${p.id}`);
    ['pagado', 'entregado', 'cancelado'].forEach((est) => sel.appendChild(new Option(est, est)));
    sel.value = p.estado;
    tdEst.appendChild(sel);

    const tdAcc = document.createElement('td');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-secundario';
    btn.textContent = 'Actualizar';
    btn.addEventListener('click', async () => {
      try {
        await actualizarEstadoPedido(p.id, sel.value);
        mostrarToast(`Pedido #${p.id} actualizado a ${sel.value}.`, 'success');
        await recargarTodo();
      } catch (error) {
        mostrarToast(error.message, 'error');
      }
    });
    tdAcc.appendChild(btn);

    tr.append(tdEst, tdAcc);
    tbody.appendChild(tr);
  });
}

async function recargarTodo() {
  await Promise.all([
    cargarResumenYBitacora(),
    cargarJuegos(),
    cargarNoticias(),
    cargarUsuarios(),
    cargarPedidos(),
  ]);
}

document.addEventListener('tekhstore:sesion', async (ev) => {
  usuarioAdmin = ev.detail;
  if (!usuarioAdmin) {
    bloqueadoMsg.textContent = 'Debes iniciar sesión con una cuenta de administrador para acceder a este panel.';
    bloqueado.hidden = false;
    contenido.hidden = true;
    return;
  }
  if (usuarioAdmin.rol !== 'admin') {
    bloqueadoMsg.textContent = `Tu cuenta (${usuarioAdmin.correo}) tiene rol de cliente. Solo los administradores pueden gestionar el panel.`;
    bloqueado.hidden = false;
    contenido.hidden = true;
    return;
  }

  bloqueado.hidden = true;
  contenido.hidden = false;

  try {
    await recargarTodo();
  } catch (error) {
    mostrarToast(error.message, 'error');
  }
});

inicializarLayout();
