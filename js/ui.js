export function formatearMoneda(valor) {
  const numero = Number(valor) || 0;
  return `$${numero.toFixed(2)} MXN`;
}

export function formatearFecha(fechaIso) {
  if (!fechaIso) return 'No especificada';
  const fecha = new Date(fechaIso.replace(' ', 'T'));
  if (Number.isNaN(fecha.getTime())) return fechaIso;
  return fecha.toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function asegurarContenedorToasts() {
  let cont = document.getElementById('tekh-toast-container');
  if (!cont) {
    cont = document.createElement('div');
    cont.id = 'tekh-toast-container';
    cont.className = 'toast-container';
    cont.setAttribute('aria-live', 'polite');
    document.body.appendChild(cont);
  }
  return cont;
}

export function mostrarToast(mensaje, tipo = 'info') {
  const cont = asegurarContenedorToasts();
  const item = document.createElement('div');
  item.className = 'toast-item';
  const prefijo = tipo === 'success' ? '✓ ' : tipo === 'error' ? '⚠ ' : 'ℹ ';
  item.textContent = `${prefijo}${mensaje}`;
  cont.appendChild(item);

  setTimeout(() => {
    item.remove();
  }, 3000);
}

function crearDialogoBase({ titulo, mensaje, botones }) {
  return new Promise((resolve) => {
    const focoPrevio = document.activeElement;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';

    const dialog = document.createElement('div');
    dialog.className = 'modal-dialog';
    dialog.setAttribute('role', 'alertdialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'tekh-modal-titulo');
    dialog.setAttribute('aria-describedby', 'tekh-modal-desc');

    const header = document.createElement('div');
    header.className = 'modal-header';
    const h2 = document.createElement('h2');
    h2.id = 'tekh-modal-titulo';
    h2.textContent = titulo;
    header.appendChild(h2);

    const body = document.createElement('div');
    body.className = 'modal-body';
    const p = document.createElement('p');
    p.id = 'tekh-modal-desc';
    p.textContent = mensaje;
    body.appendChild(p);

    const footer = document.createElement('div');
    footer.className = 'modal-footer modal-footer--row';

    const cerrar = (resultado) => {
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
      if (focoPrevio && typeof focoPrevio.focus === 'function') {
        focoPrevio.focus();
      }
      resolve(resultado);
    };

    const onKey = (ev) => {
      if (ev.key === 'Escape') {
        cerrar(false);
      }
    };
    document.addEventListener('keydown', onKey);

    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) {
        cerrar(false);
      }
    });

    botones.forEach((cfg, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = cfg.clase || 'btn-secundario';
      btn.textContent = cfg.texto;
      btn.addEventListener('click', () => cerrar(cfg.valor));
      footer.appendChild(btn);
      if (idx === 0) {
        setTimeout(() => btn.focus(), 0);
      }
    });

    dialog.append(header, body, footer);
    backdrop.appendChild(dialog);
    document.body.appendChild(backdrop);
  });
}

export function mostrarAlerta({ titulo, mensaje, tipo = 'info' }) {
  const prefijo = tipo === 'error' ? '⚠ ' : tipo === 'success' ? '✓ ' : '';
  return crearDialogoBase({
    titulo: `${prefijo}${titulo}`,
    mensaje,
    botones: [
      { texto: 'Entendido', clase: 'btn-primario', valor: true },
    ],
  });
}

export function confirmarAccion({
  titulo,
  mensaje,
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  peligroso = false,
}) {
  return crearDialogoBase({
    titulo,
    mensaje,
    botones: [
      { texto: textoCancelar, clase: 'btn-secundario', valor: false },
      {
        texto: textoConfirmar,
        clase: peligroso ? 'btn-peligro' : 'btn-primario',
        valor: true,
      },
    ],
  });
}
