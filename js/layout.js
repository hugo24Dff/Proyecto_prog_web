import { cerrarSesion, obtenerSesion, urlPagina } from './api.js';
import { abrirCarrito, actualizarBadgeCarrito, setUsuarioCarrito } from './cart.js';
import { mostrarToast } from './ui.js';

const CLAVE_FAVORITOS = 'tekhstore_favoritos';
const CLAVE_TEMA = 'tekhstore_tema';

export function leerJSONStorage(clave, valorInicial) {
  try {
    const guardado = localStorage.getItem(clave);
    return guardado ? JSON.parse(guardado) : valorInicial;
  } catch {
    return valorInicial;
  }
}

export function obtenerFavoritos() {
  const favs = leerJSONStorage(CLAVE_FAVORITOS, []);
  return Array.isArray(favs) ? favs : [];
}

export function guardarFavoritos(favoritos) {
  localStorage.setItem(CLAVE_FAVORITOS, JSON.stringify(favoritos));
  actualizarContadorFavoritos(favoritos);
}

export function actualizarContadorFavoritos(favoritos = obtenerFavoritos()) {
  const el = document.getElementById('contador-favoritos');
  if (el) {
    el.textContent = String(favoritos.length);
  }
}

export function aplicarTema(tema) {
  document.documentElement.dataset.theme = tema;
  const botonTema = document.getElementById('alternar-tema');
  if (botonTema) {
    botonTema.textContent = tema === 'dark' ? '☀️' : '🌙';
    botonTema.setAttribute(
      'aria-label',
      tema === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'
    );
  }
}

function renderizarZonaUsuario(usuario) {
  const acciones = document.querySelector('.nav__user-actions');
  if (!acciones) return;

  const existente = acciones.querySelector('#zona-sesion');
  if (existente) {
    existente.remove();
  }

  const navLinks = document.querySelector('.nav__links');
  if (navLinks) {
    const linkAdminExistente = navLinks.querySelector('#nav-admin-link');
    if (usuario?.rol === 'admin') {
      if (!linkAdminExistente) {
        const a = document.createElement('a');
        a.id = 'nav-admin-link';
        a.href = urlPagina('pages/admin.html');
        a.className = 'nav__link';
        if (window.location.pathname.endsWith('/pages/admin.html')) {
          a.classList.add('nav__link--active');
        }
        a.textContent = 'PANEL ADMIN';
        navLinks.appendChild(a);
      }
    } else if (linkAdminExistente) {
      linkAdminExistente.remove();
    }
  }

  const zona = document.createElement('div');
  zona.id = 'zona-sesion';
  zona.style.display = 'flex';
  zona.style.flexWrap = 'wrap';
  zona.style.alignItems = 'center';
  zona.style.gap = 'var(--spacing-sm)';

  if (usuario) {
    const perfilLink = document.createElement('a');
    perfilLink.href = urlPagina('pages/profile.html');
    perfilLink.className = 'user-profile';
    perfilLink.style.textDecoration = 'none';
    perfilLink.style.color = 'inherit';
    perfilLink.title = 'Ver mi perfil y pedidos';
    const avatarSpan = document.createElement('span');
    avatarSpan.className = 'user-profile__avatar';
    avatarSpan.setAttribute('aria-hidden', 'true');
    avatarSpan.textContent = '👤';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'user-profile__name';
    nameSpan.textContent = usuario.nombre;

    perfilLink.append(avatarSpan, nameSpan);

    const btnSalir = document.createElement('button');
    btnSalir.type = 'button';
    btnSalir.className = 'nav__link';
    btnSalir.textContent = 'Salir';
    btnSalir.addEventListener('click', async () => {
      try {
        await cerrarSesion();
        setUsuarioCarrito(null);
        renderizarZonaUsuario(null);
        mostrarToast('Sesión cerrada correctamente.', 'info');
        document.dispatchEvent(new CustomEvent('tekhstore:sesion', { detail: null }));
      } catch (err) {
        mostrarToast(err.message, 'error');
      }
    });

    zona.append(perfilLink, btnSalir);
  } else {
    const loginLink = document.createElement('a');
    loginLink.href = urlPagina('pages/registration.html');
    loginLink.className = 'nav__link';
    loginLink.textContent = 'Iniciar Sesión';
    zona.appendChild(loginLink);
  }

  acciones.appendChild(zona);
}

export async function inicializarLayout({ esCatalogo = false } = {}) {
  const temaGuardado = leerJSONStorage(CLAVE_TEMA, 'light');
  aplicarTema(temaGuardado === 'dark' ? 'dark' : 'light');

  const botonTema = document.getElementById('alternar-tema');
  if (botonTema) {
    botonTema.addEventListener('click', () => {
      const actual = document.documentElement.dataset.theme || 'light';
      const nuevo = actual === 'dark' ? 'light' : 'dark';
      aplicarTema(nuevo);
      try {
        localStorage.setItem(CLAVE_TEMA, JSON.stringify(nuevo));
      } catch {
        // Ignorar si localStorage no está disponible
      }
    });
  }

  actualizarContadorFavoritos();
  actualizarBadgeCarrito();

  const btnCarrito = document.getElementById('abrir-carrito');
  if (btnCarrito) {
    btnCarrito.addEventListener('click', abrirCarrito);
  }

  if (!esCatalogo) {
    const btnFavs = document.getElementById('ver-favoritos');
    if (btnFavs) {
      btnFavs.addEventListener('click', () => {
        window.location.href = `${urlPagina('index.html')}?favoritos=1`;
      });
    }

    const buscador = document.getElementById('buscador-juegos');
    if (buscador) {
      buscador.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          const q = buscador.value.trim();
          window.location.href = q
            ? `${urlPagina('index.html')}?buscar=${encodeURIComponent(q)}`
            : urlPagina('index.html');
        }
      });
    }
  }

  const btnMenu = document.getElementById('btn-menu-movil');
  const nav = document.querySelector('.site-nav');
  if (btnMenu && nav) {
    btnMenu.addEventListener('click', () => {
      const abierto = nav.classList.toggle('menu-abierto');
      btnMenu.textContent = abierto ? '✕' : '☰';
      btnMenu.setAttribute('aria-expanded', String(abierto));
      btnMenu.setAttribute('aria-label', abierto ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
    });
  }

  try {
    const { usuario } = await obtenerSesion();
    setUsuarioCarrito(usuario || null);
    renderizarZonaUsuario(usuario || null);
    document.dispatchEvent(new CustomEvent('tekhstore:sesion', { detail: usuario || null }));
    return usuario || null;
  } catch {
    setUsuarioCarrito(null);
    renderizarZonaUsuario(null);
    document.dispatchEvent(new CustomEvent('tekhstore:sesion', { detail: null }));
    return null;
  }
}
