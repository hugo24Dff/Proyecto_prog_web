import { iniciarSesion, obtenerSesion, registrarUsuario, urlPagina } from './api.js';
import { aplicarTema, leerJSONStorage } from './layout.js';
import {
  validarConfirmacion,
  validarContrasena,
  validarCorreo,
  validarEdad,
  validarNombre,
  validarTelefono,
  validarTerminos,
} from './validaciones.js';

const temaGuardado = leerJSONStorage('tekhstore_tema', 'light');
aplicarTema(temaGuardado === 'dark' ? 'dark' : 'light');

const tabLogin = document.getElementById('tab-login');
const tabRegistro = document.getElementById('tab-registro');
const panelLogin = document.getElementById('panel-login');
const panelRegistro = document.getElementById('panel-registro');
const formLogin = document.getElementById('form-login');
const formRegistro = document.getElementById('form-registro');

function activarTab(modo) {
  const esLogin = modo === 'login';
  tabLogin.setAttribute('aria-selected', String(esLogin));
  tabRegistro.setAttribute('aria-selected', String(!esLogin));
  panelLogin.hidden = !esLogin;
  panelRegistro.hidden = esLogin;
}

tabLogin.addEventListener('click', () => activarTab('login'));
tabRegistro.addEventListener('click', () => activarTab('registro'));

document.querySelectorAll('.btn-toggle-pass').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.target);
    if (!target) return;
    const oculto = target.type === 'password';
    target.type = oculto ? 'text' : 'password';
    btn.textContent = oculto ? '🙈' : '👁';
    btn.setAttribute('aria-label', oculto ? 'Ocultar contraseña' : 'Mostrar contraseña');
  });
});

function setErrorCampo(inputId, errorId, mensaje) {
  const errEl = document.getElementById(errorId);
  const inpEl = document.getElementById(inputId);
  if (errEl) {
    errEl.textContent = mensaje ? `⚠ ${mensaje}` : '';
  }
  if (inpEl) {
    inpEl.setAttribute('aria-invalid', mensaje ? 'true' : 'false');
  }
}

function obtenerDestinoPostLogin(usuario) {
  const params = new URLSearchParams(window.location.search);
  const redirect = params.get('redirect');
  if (redirect && !redirect.toLowerCase().startsWith('javascript:')) {
    return redirect;
  }
  if (usuario?.rol === 'admin') {
    return urlPagina('pages/admin.html');
  }
  return urlPagina('index.html');
}

formLogin.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  setErrorCampo('login-email', 'err-login-email', '');
  setErrorCampo('login-password', 'err-login-password', '');
  const estadoLogin = document.getElementById('estado-login');
  estadoLogin.textContent = '';

  const datos = new FormData(formLogin);
  const correo = String(datos.get('correo') || '');
  const password = String(datos.get('password') || '');

  const errCorreo = validarCorreo(correo);
  const errPass = password ? '' : 'Ingresa tu contraseña.';

  setErrorCampo('login-email', 'err-login-email', errCorreo);
  setErrorCampo('login-password', 'err-login-password', errPass);

  if (errCorreo) {
    document.getElementById('login-email').focus();
    return;
  }
  if (errPass) {
    document.getElementById('login-password').focus();
    return;
  }

  const btn = formLogin.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Verificando...';

  try {
    const res = await iniciarSesion({ correo, password });
    estadoLogin.textContent = `✓ ${res.mensaje} Redirigiendo...`;
    window.location.href = obtenerDestinoPostLogin(res.usuario);
  } catch (error) {
    estadoLogin.textContent = '';
    setErrorCampo('login-password', 'err-login-password', error.message);
    document.getElementById('login-password').focus();
  } finally {
    btn.disabled = false;
    btn.textContent = 'Entrar a mi cuenta';
  }
});

formRegistro.addEventListener('submit', async (ev) => {
  ev.preventDefault();

  const mensajeExito = document.getElementById('mensaje-exito');
  mensajeExito.textContent = '';

  const datos = new FormData(formRegistro);
  const nombre = String(datos.get('user_name') || '');
  const correo = String(datos.get('user_email') || '');
  const telefono = String(datos.get('phone') || '');
  const edad = String(datos.get('age') || '');
  const password = String(datos.get('contrasena') || '');
  const confirmacion = String(datos.get('confirmar_contrasena') || '');
  const terminos = datos.get('terminos') === 'aceptado';

  const validaciones = [
    ['inp-user', 'error-user', validarNombre(nombre)],
    ['inp-email', 'error-email', validarCorreo(correo)],
    ['inp-phone', 'error-phone', validarTelefono(telefono)],
    ['inp-age', 'error-age', validarEdad(edad)],
    ['password', 'error-password', validarContrasena(password)],
    ['confirm-password', 'error-confirm-password', validarConfirmacion(password, confirmacion)],
    ['chk-terminos', 'error-terminos', validarTerminos(terminos)],
  ];

  validaciones.forEach(([inp, err, msg]) => setErrorCampo(inp, err, msg));

  const primerError = validaciones.find(([, , msg]) => msg !== '');
  if (primerError) {
    document.getElementById(primerError[0]).focus();
    return;
  }

  const btn = formRegistro.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Creando cuenta...';

  try {
    const res = await registrarUsuario({
      nombre: nombre.trim(),
      correo: correo.trim(),
      telefono: telefono.trim(),
      edad: edad.trim() || null,
      password,
      terminos,
    });
    mensajeExito.textContent = `✓ ${res.mensaje} Redirigiendo...`;
    window.location.href = obtenerDestinoPostLogin(res.usuario);
  } catch (error) {
    setErrorCampo('inp-email', 'error-email', error.message);
    document.getElementById('inp-email').focus();
  } finally {
    btn.disabled = false;
    btn.textContent = 'Crear cuenta';
  }
});

const params = new URLSearchParams(window.location.search);
if (params.get('tab') === 'registro') {
  activarTab('registro');
} else {
  activarTab('login');
}

obtenerSesion()
  .then(({ usuario }) => {
    if (usuario) {
      const aviso = document.getElementById('aviso-sesion-activa');
      if (aviso) {
        aviso.hidden = false;
        const nombreEl = document.getElementById('sesion-activa-nombre');
        if (nombreEl) nombreEl.textContent = usuario.nombre;
      }
    }
  })
  .catch(() => {});
