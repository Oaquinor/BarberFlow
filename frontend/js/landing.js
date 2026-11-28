"use strict";
(() => {
  const views = {
    agenda: { title: 'Cada cliente, en su momento.', copy: 'Consulta las citas por llegar, la fila de espera y los servicios en atención. Las tarjetas reúnen estado, preferencias y acciones.', rows: [['Por llegar', 'Citas reservadas'], ['En espera', 'Llegadas registradas'], ['En atención', 'Servicio en curso']] },
    reservas: { title: 'Tu próximo cliente empieza en tu página.', copy: 'Publica servicios con fotos, duración y precio. El cliente elige un horario disponible y comparte sus preferencias antes de llegar.', rows: [['Servicio', 'Foto, precio y duración'], ['Preferencias', 'Preguntas de tu barbería'], ['Horario', 'Disponibilidad del equipo']] },
    caja: { title: 'Cierra el día con tus registros a mano.', copy: 'Consulta los cobros, registra gastos y revisa el efectivo esperado frente al declarado. El historial conserva los cierres anteriores.', rows: [['Cobros del día', 'Servicios y productos'], ['Movimientos', 'Gastos registrados'], ['Cierre', 'Esperado y declarado']] },
  };
  const buttons = [...document.querySelectorAll('[data-demo]')];
  const panel = document.getElementById('demo-panel');
  function select(button) {
    const view = views[button.dataset.demo];
    if (!view) return;
    buttons.forEach(item => {
      const active = item === button;
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
      item.classList.toggle('bg-stone-900', active);
      item.classList.toggle('text-white', active);
      item.classList.toggle('text-stone-700', !active);
    });
    panel.setAttribute('aria-labelledby', button.id);
    document.getElementById('demo-title').textContent = view.title;
    document.getElementById('demo-copy').textContent = view.copy;
    const preview = document.getElementById('demo-preview');
    preview.replaceChildren();
    view.rows.forEach(([name, detail], index) => {
      const row = document.createElement('div');
      row.className = ['flex flex-wrap justify-between gap-2 rounded-xl p-4', ['bg-white', 'bg-amber-100', 'bg-emerald-100'][index]].join(' ');
      const title = document.createElement('strong'); title.textContent = name;
      const text = document.createElement('span'); text.textContent = detail;
      row.append(title, text); preview.append(row);
    });
  }
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => select(button));
    button.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % buttons.length;
      if (event.key === 'ArrowLeft') next = (index - 1 + buttons.length) % buttons.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = buttons.length - 1;
      if (next === undefined) return;
      event.preventDefault(); select(buttons[next]); buttons[next].focus();
    });
  });
  const links = [...document.querySelectorAll('[data-register-link]')];
  async function registrationStatus() {
    try {
      const base = (window.KINGFLOW_CONFIG?.apiBaseUrl || window.location.origin).replace(/\/$/, '');
      const response = await fetch(`${base}/api/v1/saas/registration-status`);
      if (!response.ok) return;
      const status = await response.json();
      const note = document.getElementById('registration-note');
      if (status.registrations_enabled === false) {
        note.textContent = 'El registro de nuevas barberías está temporalmente cerrado. Si ya tienes cuenta, puedes iniciar sesión.';
        links.forEach(link => {
          link.setAttribute('aria-disabled', 'true'); link.tabIndex = -1;
          link.classList.add('opacity-60', 'cursor-not-allowed');
          link.addEventListener('click', event => event.preventDefault());
        });
      } else if (Number.isInteger(status.free_period_days) && status.free_period_days > 0) {
        note.textContent = `El registro activa el periodo gratuito configurado de ${status.free_period_days} ${status.free_period_days === 1 ? 'día' : 'días'}. Después, consulta y gestiona tu suscripción desde Plan y uso.`;
      }
    } catch (_) { /* Registration itself checks current availability and conditions. */ }
  }
  void registrationStatus();
})();
