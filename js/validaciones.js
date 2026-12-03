export function validarNombre(nombre) {
  const limpio = String(nombre || '').trim();
  if (!limpio) {
    return 'El nombre de usuario es obligatorio.';
  }
  if (limpio.length < 3 || limpio.length > 80) {
    return 'El nombre debe tener entre 3 y 80 caracteres.';
  }
  return '';
}

export function validarCorreo(correo) {
  const limpio = String(correo || '').trim();
  if (!limpio) {
    return 'El correo electrónico es obligatorio.';
  }
  const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!formatoCorreo.test(limpio)) {
    return 'Ingresa un correo electrónico válido (ej. usuario@dominio.com).';
  }
  return '';
}

export function validarTelefono(telefono) {
  const limpio = String(telefono || '').trim();
  if (!limpio) {
    return '';
  }
  if (!/^\d{10}$/.test(limpio)) {
    return 'El teléfono debe contener exactamente 10 dígitos sin espacios.';
  }
  return '';
}

export function validarEdad(edad) {
  const limpio = String(edad || '').trim();
  if (!limpio) {
    return '';
  }
  const numero = Number(limpio);
  if (!Number.isInteger(numero) || numero < 18 || numero > 99) {
    return 'La edad debe ser un número entero entre 18 y 99 años.';
  }
  return '';
}

export function validarContrasena(contrasena) {
  const valor = String(contrasena || '');
  if (!valor) {
    return 'La contraseña es obligatoria.';
  }
  if (valor.length < 8 || valor.length > 72) {
    return 'La contraseña debe tener entre 8 y 72 caracteres.';
  }
  return '';
}

export function validarConfirmacion(contrasena, confirmacion) {
  if (!confirmacion) {
    return 'Confirma tu contraseña.';
  }
  if (contrasena !== confirmacion) {
    return 'Las contraseñas no coinciden.';
  }
  return '';
}

export function validarTerminos(aceptados) {
  if (!aceptados) {
    return 'Debes aceptar los términos y condiciones para continuar.';
  }
  return '';
}
