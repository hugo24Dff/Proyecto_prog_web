const PROJECT_ROOT = new URL('../', import.meta.url).href;

export function resolverRuta(ruta) {
  if (!ruta) {
    return new URL('assets/img/star-wars-battlefront-2.jpg', PROJECT_ROOT).href;
  }
  if (/^https?:\/\//i.test(ruta) || ruta.startsWith('data:')) {
    return ruta;
  }
  const limpia = ruta.replace(/^\/+/, '');
  return new URL(limpia, PROJECT_ROOT).href;
}

export function urlPagina(rutaRelativa) {
  return new URL(rutaRelativa.replace(/^\/+/, ''), PROJECT_ROOT).href;
}

function urlApi(archivo, params = {}) {
  const url = new URL(`api/${archivo}`, PROJECT_ROOT);
  Object.entries(params).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') {
      url.searchParams.set(clave, String(valor));
    }
  });
  return url.href;
}

async function realizarPeticion(url, opciones = {}) {
  let respuesta;

  try {
    respuesta = await fetch(url, {
      credentials: 'same-origin',
      ...opciones,
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Verifica que Apache/PHP y MySQL estén activos.');
  }

  if (respuesta.status === 204) {
    return null;
  }

  const texto = await respuesta.text();
  let datos = null;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch {
    throw new Error('El servidor devolvió una respuesta inesperada. Revisa la configuración de PHP y MySQL.');
  }

  if (!respuesta.ok) {
    throw new Error(datos?.error || 'No se pudo completar la operación solicitada.');
  }

  return datos;
}

function opcionesJson(metodo, cuerpo) {
  return {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  };
}

// --- VIDEOJUEGOS ---
export function obtenerVideojuegos(filtros = {}) {
  return realizarPeticion(urlApi('videojuegos.php', filtros));
}

export function obtenerVideojuego(id) {
  return realizarPeticion(urlApi('videojuegos.php', { id }));
}

export function crearVideojuego(videojuego) {
  return realizarPeticion(urlApi('videojuegos.php'), opcionesJson('POST', videojuego));
}

export function actualizarVideojuego(id, videojuego) {
  return realizarPeticion(urlApi('videojuegos.php', { id }), opcionesJson('PUT', videojuego));
}

export function aplicarDescuentoGenero(genero, descuento) {
  return realizarPeticion(urlApi('videojuegos.php'), opcionesJson('PATCH', { genero, descuento }));
}

export function eliminarVideojuego(id) {
  return realizarPeticion(urlApi('videojuegos.php', { id }), { method: 'DELETE' });
}

// --- AUTENTICACIÓN ---
export function obtenerSesion() {
  return realizarPeticion(urlApi('auth.php', { action: 'me' }));
}

export function iniciarSesion(credenciales) {
  return realizarPeticion(urlApi('auth.php', { action: 'login' }), opcionesJson('POST', credenciales));
}

export function registrarUsuario(datos) {
  return realizarPeticion(urlApi('auth.php', { action: 'register' }), opcionesJson('POST', datos));
}

export function cerrarSesion() {
  return realizarPeticion(urlApi('auth.php', { action: 'logout' }), { method: 'POST' });
}

// --- USUARIOS ---
export function obtenerUsuarios() {
  return realizarPeticion(urlApi('usuarios.php'));
}

export function actualizarPerfil(datos) {
  return realizarPeticion(urlApi('usuarios.php', { perfil: 1 }), opcionesJson('PUT', datos));
}

export function actualizarUsuarioAdmin(id, datos) {
  return realizarPeticion(urlApi('usuarios.php', { id }), opcionesJson('PUT', datos));
}

export function eliminarUsuario(id) {
  return realizarPeticion(urlApi('usuarios.php', { id }), { method: 'DELETE' });
}

// --- PEDIDOS ---
export function crearPedido(datos) {
  return realizarPeticion(urlApi('pedidos.php'), opcionesJson('POST', datos));
}

export function obtenerMisPedidos() {
  return realizarPeticion(urlApi('pedidos.php'));
}

export function obtenerTodosPedidos() {
  return realizarPeticion(urlApi('pedidos.php', { todos: 1 }));
}

export function actualizarEstadoPedido(id, estado) {
  return realizarPeticion(urlApi('pedidos.php', { id }), opcionesJson('PUT', { estado }));
}

// --- NOTICIAS ---
export function obtenerNoticias(todas = false) {
  return realizarPeticion(urlApi('noticias.php', todas ? { todas: 1 } : {}));
}

export function crearNoticia(datos) {
  return realizarPeticion(urlApi('noticias.php'), opcionesJson('POST', datos));
}

export function actualizarNoticia(id, datos) {
  return realizarPeticion(urlApi('noticias.php', { id }), opcionesJson('PUT', datos));
}

export function eliminarNoticia(id) {
  return realizarPeticion(urlApi('noticias.php', { id }), { method: 'DELETE' });
}

// --- ADMIN ---
export function obtenerResumenAdmin() {
  return realizarPeticion(urlApi('admin.php'));
}
