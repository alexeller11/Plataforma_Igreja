/* Presentation only. Keep the original controls, closures and permission checks. */
(function () {
  'use strict';
  document.body.classList.add('design-refresh');

  function home(page) {
    const active = typeof churchArea !== 'undefined' && churchArea === 'church' &&
      typeof route !== 'undefined' && route === 'inicio' && typeof currentUser !== 'undefined' && !!currentUser;
    page.classList.toggle('design-home', active);
    if (!active) return;
    const personal = page.querySelector('#workspacePersonal');
    const ministries = page.querySelector('.church-ministries');
    if (!personal || !ministries) return;

    let layout = page.querySelector('.design-home-layout');
    if (!layout) {
      layout = document.createElement('div');
      layout.className = 'design-home-layout';
      const main = document.createElement('div');
      main.className = 'design-home-main';
      const aside = document.createElement('div');
      aside.className = 'design-home-aside';
      layout.append(main, aside);
      personal.before(layout);
    }
    const main = layout.querySelector('.design-home-main');
    const aside = layout.querySelector('.design-home-aside');
    if (personal.parentElement !== main) main.append(personal);
    if (ministries.parentElement !== aside) aside.append(ministries);
    const radio = ministries.querySelector('[data-radio]');
    if (radio) ministries.before(radio);

    if (!aside.querySelector('.design-ministry-heading')) {
      const heading = document.createElement('h2');
      heading.className = 'design-ministry-heading';
      heading.textContent = 'Seus ministérios';
      ministries.before(heading);
    }
    if (!aside.querySelector('.design-ai-entry')) {
      const ai = document.createElement('button');
      ai.type = 'button';
      ai.className = 'design-ai-entry';
      ai.innerHTML = '<span aria-hidden="true">✦</span><span><strong>Converse com a IA</strong><small>Uma ajuda para o seu dia na igreja</small></span><span aria-hidden="true">›</span>';
      ai.onclick = () => document.getElementById('aiTopBtn')?.click();
      ministries.after(ai);
    }
    const management = page.querySelector('.workspace-management');
    if (management && management.parentElement !== aside) aside.append(management);

    const next = personal.querySelector('.workspace-next-service');
    if (next && !next.querySelector('.design-date')) {
      const event = typeof workspaceMyNext === 'function' ? workspaceMyNext() : null;
      const day = event?.date ? new Date(event.date + 'T12:00:00') : null;
      if (day && !Number.isNaN(day.getTime())) {
        const date = document.createElement('span');
        date.className = 'design-date';
        date.setAttribute('aria-hidden', 'true');
        const number = document.createElement('strong');
        number.textContent = String(day.getDate()).padStart(2, '0');
        const month = document.createElement('small');
        month.textContent = day.toLocaleDateString('pt-BR', {month:'short'}).replace('.', '');
        date.append(number, month);
        next.prepend(date);
      }
    }
    const reading = personal.querySelector('.workspace-next-reading');
    ministries.querySelector('[data-devotionals]')?.classList.toggle('design-duplicate-reading', !!reading);
    // Reorder the existing cards; their live listeners and identity stay intact.
    const grid = personal.querySelector('.workspace-personal-grid');
    const notices = grid?.querySelector('.workspace-my-notices');
    if (grid && notices && next && next.nextElementSibling !== notices) next.after(notices);
  }

  function service(page) {
    if (!page) return;
    const repertoire = page.querySelector('.service-repertoire');
    if (!repertoire) return;
    page.classList.add('design-service');
    for (const row of repertoire.querySelectorAll('.song-item')) {
      if (row.querySelector('.design-song-menu')) continue;
      const actions = row.querySelector('.song-acts');
      const remove = row.querySelector('.service-remove-song');
      const extra = row.querySelector('.organized-song-more');
      if (!actions?.querySelector('button') && !remove && !extra?.querySelector('button')) continue;
      const menu = document.createElement('details');
      menu.className = 'design-song-menu';
      const summary = document.createElement('summary');
      summary.textContent = '⋯';
      summary.setAttribute('aria-label', 'Opções de ' + (row.querySelector('.s-title')?.textContent || 'música'));
      const panel = document.createElement('div');
      panel.className = 'design-song-actions';
      if (actions) panel.append(actions);
      if (remove && !panel.contains(remove)) panel.append(remove);
      if (extra) {
        for (const button of [...extra.querySelectorAll('button')]) panel.append(button);
        extra.remove();
      }
      for (const button of panel.querySelectorAll('button')) {
        const action = button.getAttribute('onclick') || '';
        let label = button.classList.contains('service-remove-song') ? 'Remover do culto' :
          button.classList.contains('assign-lead') ? 'Definir quem canta' :
          /openApresMode|openPerf/.test(action) ? 'Abrir no palco' :
          button.getAttribute('title') || button.getAttribute('aria-label');
        if (label && !button.hasAttribute('aria-label')) button.setAttribute('aria-label', label);
        if (label && button.textContent.trim().length < 4 && !button.querySelector('.design-action-label')) {
          const text = document.createElement('span');
          text.className = 'design-action-label';
          text.textContent = label;
          button.append(text);
        }
      }
      menu.append(summary, panel);
      row.append(menu);
      // A menu is a separate control from the row's "open cifra" action.
      menu.addEventListener('click', event => event.stopPropagation());
      menu.addEventListener('toggle', () => {
        if (menu.open) {
          page.querySelectorAll('.design-song-menu[open]').forEach(other => {
            if (other !== menu) other.open = false;
          });
          menu.classList.remove('design-menu-up');
          menu.classList.toggle('design-menu-up', panel.getBoundingClientRect().bottom > window.innerHeight - 110);
        }
      });
      panel.addEventListener('click', event => {
        if (event.target.closest('button')) menu.open = false;
      });
    }
  }

  function paint() {
    const page = document.getElementById('pg-inicio');
    if (page) home(page);
    service(document.getElementById('pg-service'));
  }
  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      paint();
    });
  }
  // Observe structural renders only. Never replace an input or repaint a form.
  const observer = new MutationObserver(schedule);
  observer.observe(document.getElementById('app') || document.body, {childList:true, subtree:true});
  document.addEventListener('click', event => {
    document.querySelectorAll('.design-song-menu[open]').forEach(menu => {
      if (!menu.contains(event.target)) menu.open = false;
    });
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    document.querySelectorAll('.design-song-menu[open]').forEach(menu => {
      menu.open = false;
      menu.querySelector('summary')?.focus();
    });
  });
  paint();
})();
