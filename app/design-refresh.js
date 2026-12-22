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
    if (radio) main.append(radio);
    const labels = {louvor:'Louvor',comunicacao:'Comunicação',ebd:'EBD',som:'Som',pastoral:'Pastoral'};
    ministries.querySelectorAll('button:not([data-short])').forEach(button => {
      const title = button.querySelector('strong');
      const label = labels[button.dataset.min] || (button.hasAttribute('data-ebd') ? 'EBD' : '');
      if (title && label && !title.children.length) {
        button.title = title.textContent;
        title.textContent = label;
        button.dataset.short = 'true';
      }
    });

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

    // Modo simples mobile (UX 22/12/2026): mesma home, ordem por papel.
    // Nada é removido: a grade de ministérios fica atrás de um toque.
    const profile = typeof userProfile !== 'undefined' ? userProfile : null;
    const chosen = new Set(typeof accountList === 'function' ? accountList(profile?.ministries) : []);
    if (!chosen.size && profile?.ministry) chosen.add(profile.ministry);
    const manager = typeof isRegistrationManager === 'function' && isRegistrationManager();
    const leader = !manager && ((typeof isMinistryLeader === 'function' && isMinistryLeader()) ||
      profile?.ministryLeader === 'sim' || profile?.cellLeader === 'sim');
    const teen = !manager && !leader &&
      ['adolescentes','juniores','jovens'].some(k => chosen.has(k));
    page.dataset.uxRole = manager ? 'gestor' : leader ? 'lider' : teen ? 'adolescente' : 'membro';
    if (grid && reading && next) {
      // Adolescente: devocional primeiro. Membro: escala, devocional, avisos.
      const order = teen ? [reading, next, notices] : [next, reading, notices];
      order.filter(Boolean).forEach(card => grid.append(card));
    }
    if (leader) {
      const heading = aside.querySelector('.design-ministry-heading');
      if (heading) heading.textContent = 'Meu ministério';
    }
    if (!manager && !leader) {
      let all = layout.querySelector(':scope > .ux-all-ministries');
      if (!all) {
        all = document.createElement('details');
        all.className = 'ux-all-ministries';
        const summary = document.createElement('summary');
        summary.textContent = 'Ver ministérios e tudo mais';
        all.append(summary);
        layout.append(all);
      }
      if (aside.parentElement !== all) all.append(aside);
    }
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

  function disclosure(className, label) {
    const details = document.createElement('details');
    details.className = className;
    const summary = document.createElement('summary');
    summary.textContent = label;
    details.append(summary);
    return details;
  }

  function ebd(page) {
    const active = typeof churchArea !== 'undefined' && churchArea === 'ebd';
    page.classList.toggle('design-ebd', active);
    if (!active) return;
    const reader = page.querySelector(':scope > .ebd-reader');
    if (reader) {
      const article = reader.querySelector('.ebd-lesson-text');
      const resources = [...reader.children].filter(node => node.matches('details.ebd-highlight'));
      if (article && resources.length) {
        let tools = reader.querySelector('.design-study-tools');
        if (!tools) {
          tools = disclosure('design-study-tools', 'Recursos para o professor');
          article.before(tools);
        }
        resources.forEach(node => tools.append(node));
      }
      return;
    }
    const content = page.querySelector('#ebdContent');
    if (!content) return;
    // This remains the original devotional button and its original handler.
    const devotional = [...page.children].find(node => node.tagName === 'BUTTON' &&
      node.textContent.trim() === 'Devocionais da juventude');
    if (devotional) {
      devotional.classList.add('design-ebd-devotional');
      if (content.nextElementSibling !== devotional) content.after(devotional);
    }
    content.querySelectorAll('.ebd-class').forEach((button, index) => {
      if (button.querySelector('.design-class-icon')) return;
      const mark = document.createElement('span');
      mark.className = 'design-class-icon design-class-' + index;
      mark.setAttribute('aria-hidden', 'true');
      mark.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/></svg>';
      button.prepend(mark);
    });
    const list = content.querySelector('.ebd-lesson-list');
    if (!list) return; // Wait for the existing authorized request to finish.
    const schedule = content.querySelector('.ebd-schedule');
    const roster = content.querySelector('.ebd-teacher-line');
    const actions = [...content.children].filter(node => node.tagName === 'BUTTON' &&
      (node.textContent.trim() === 'Professores da turma' || /Nova lição$/.test(node.textContent.trim())));
    let controls = content.querySelector('.design-ebd-controls');
    if (!controls && (schedule || actions.length)) {
      controls = document.createElement('div');
      controls.className = 'design-ebd-controls';
      list.before(controls);
    }
    if (schedule && controls && schedule.parentElement !== controls) controls.append(schedule);
    if (roster && schedule && roster.parentElement !== schedule) schedule.querySelector('summary').after(roster);
    if (actions.length && controls) {
      let management = controls.querySelector('.design-ebd-management');
      if (!management) {
        management = disclosure('design-ebd-management', 'Gerenciar turma');
        controls.append(management);
      }
      actions.forEach(button => management.append(button));
    }
    content.querySelectorAll('.ebd-highlight').forEach(card => {
      if (card.querySelector('h2')?.textContent !== 'Próxima aula') return;
      card.classList.add('design-next-lesson');
      const button = card.querySelector('button');
      if (button) { button.classList.remove('ghost'); button.classList.add('p'); }
      const info = card.querySelector('p');
      if (!info || info.querySelector('.design-next-title')) return;
      const parts = info.textContent.split(' · ');
      if (parts.length < 3) return;
      const nextItem = [...list.querySelectorAll('.ebd-lesson-button')].find(item =>
        item.querySelector('time')?.textContent === parts[0]);
      if (!nextItem) return;
      // Preserve the source button for deep links and teacher updates.
      nextItem.classList.add('featured-copy');
      list.classList.toggle('only-featured', !list.querySelector('.ebd-lesson-button:not(.featured-copy)'));
      const date = document.createElement('span');
      date.className = 'design-next-date'; date.textContent = parts[0];
      const teacher = document.createElement('span');
      teacher.className = 'design-next-teacher';
      teacher.textContent = info.textContent.endsWith(' · Você dá esta aula') ? 'Você dá esta aula' :
        nextItem.querySelector('.ebd-assigned-teacher')?.textContent || parts.slice(2).join(' · ');
      const title = document.createElement('strong');
      title.className = 'design-next-title'; title.textContent = nextItem.querySelector('strong')?.textContent || parts[1];
      info.replaceChildren(date, title, teacher);
    });
  }

  function library(page) {
    if (!page) return;
    page.classList.add('design-library');
    const title = page.querySelector('h2');
    if (title && !title.closest('.design-library-heading')) {
      const existing = title.parentElement?.matches('.music-head') ? title.parentElement : null;
      const heading = existing || document.createElement('header');
      heading.classList.add('design-library-heading');
      if (!existing) { title.before(heading); heading.append(title); }
      const add = page.querySelector('.list-create-action');
      if (add && add.parentElement !== heading) heading.append(add);
    }
    // Never move, replace or refocus the search input: typing may be in progress.
    const filters = page.querySelector('.organized-filters');
    const assistant = page.querySelector('.assistant-library');
    if (filters && assistant && !filters.closest('.design-library-tools')) {
      const existing = filters.parentElement?.matches('.music-tools') &&
        filters.parentElement === assistant.parentElement ? filters.parentElement : null;
      const tools = existing || document.createElement('div');
      tools.classList.add('design-library-tools');
      if (!existing) { filters.before(tools); tools.append(filters, assistant); }
    }
  }

  function profile(page) {
    if (!page) return;
    const account = page.querySelector('.profile-account');
    if (!account) return;
    page.classList.add('design-profile');
    let layout = page.querySelector('.design-profile-layout');
    if (!layout) {
      layout = document.createElement('div'); layout.className = 'design-profile-layout';
      const main = document.createElement('div'); main.className = 'design-profile-main';
      const side = document.createElement('div'); side.className = 'design-profile-side';
      layout.append(main, side); account.before(layout);
    }
    const main = layout.querySelector('.design-profile-main');
    const side = layout.querySelector('.design-profile-side');
    if (account.parentElement !== main) main.prepend(account);
    for (const section of page.querySelectorAll('.profile-section')) {
      const actions = [...section.querySelectorAll('button')].map(b => b.getAttribute('onclick') || '');
      if (actions.some(action => action.startsWith('toggleDark('))) {
        if (section.parentElement !== main) main.append(section);
      } else if (section.querySelector('#offlinePrepare')) {
        section.classList.add('design-offline-section');
        if (section.parentElement !== main) main.append(section);
      } else {
        const manager = section.classList.contains('profile-management');
        const help = section.dataset.connectionCheck === 'true' || actions.some(action => action.startsWith("go('sobre')"));
        const name = manager ? 'management' : help ? 'help' : 'tools';
        let group = side.querySelector('[data-profile-group="' + name + '"]');
        if (!group) {
          group = disclosure('design-profile-group', manager ? 'Ferramentas de gestão' : help ? 'Ajuda e aplicativo' : 'Ferramentas e equipe');
          group.dataset.profileGroup = name; side.append(group);
        }
        if (section.parentElement !== group) group.append(section);
      }
    }
    // Async connection/offline decorators can append later; keep a stable order.
    const order = ['tools', 'management', 'help'];
    order.forEach((name, index) => {
      const group = side.querySelector('[data-profile-group="' + name + '"]');
      const before = [...side.children].find(node => order.indexOf(node.dataset.profileGroup) > index);
      if (group && before && group.nextElementSibling !== before) side.insertBefore(group, before);
    });
  }

  function cellSections(page) {
    // Style prepared HTML as well as fresh PDF/OCR renders. Keep all text and links intact.
    for (const block of page.querySelectorAll('.cell-reader-text>p,.cell-reader-text>h3')) {
      if (block.dataset.cellSection) continue;
      const label = (block.querySelector(':scope>strong')?.textContent || block.textContent || '')
        .normalize('NFD').replace(/\p{M}/gu, '').trim();
      const match = label.match(/^(?:(?:\d{1,2}|[ivx]+)[.)\s–—-]+)?(louvor(?:\s+e\s+adoracao)?|quebra[\s‐‑–—-]*gelo)\s*(?:\([^)]{0,40}\))?\s*(?::|[–—-]|$)/i);
      if (!match) continue;
      block.classList.add('cell-ask');
      block.dataset.cellSection = /^louvor/i.test(match[1]) ? 'worship' : 'icebreaker';
    }
  }

  function navigation(page) {
    const root = document.getElementById('app');
    if (!root || typeof mobileIcon !== 'function') return;
    let nav = root.querySelector('#interlagosNav');
    const enabled = typeof currentUser !== 'undefined' && currentUser &&
      typeof churchArea !== 'undefined' && typeof route !== 'undefined' &&
      !(typeof ebdOnlyAccount !== 'undefined' && ebdOnlyAccount) &&
      !(typeof sharedSetlistId !== 'undefined' && sharedSetlistId) &&
      !document.body.classList.contains('teen-reference-active') && churchArea !== 'devotionals';
    if (!enabled) {
      nav?.remove();
      root.classList.remove('has-rail');
      return;
    }
    const profile = typeof userProfile !== 'undefined' ? userProfile : null;
    const chosen = new Set(typeof accountList === 'function' ? accountList(profile?.ministries) : []);
    if (!chosen.size && profile?.ministry) chosen.add(profile.ministry);
    const manager = typeof isRegistrationManager === 'function' && isRegistrationManager();
    const worship = manager || chosen.has('louvor') || churchArea === 'worship';
    const school = manager || ['ebd','adolescentes','juniores','jovens'].some(k => chosen.has(k));
    const homeActive = churchArea === 'church' && route === 'inicio';
    const key = [churchArea,route,worship,school,manager].join('/');
    if (nav?.dataset.key === key) return;
    if (!nav) {
      nav = document.createElement('nav');
      nav.id = 'interlagosNav';
      nav.setAttribute('aria-label','Navegação principal');
      root.append(nav);
    }
    root.classList.add('has-rail');
    nav.dataset.key = key;
    nav.classList.toggle('home-dock',homeActive);
    nav.replaceChildren();
    function item(label, icon, action, active, desktop) {
      const b = document.createElement('button');
      b.type = 'button';
      b.title = label;
      b.setAttribute('aria-label',label);
      const glyph = icon === 'file' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14"/></svg>' : mobileIcon(icon);
      b.innerHTML = glyph+'<span>'+label+'</span>';
      if (desktop) b.className = 'rail-only';
      if (active) b.setAttribute('aria-current','page');
      b.onclick = action;
      nav.append(b);
      return b;
    }
    const toggle = item('IEB Interlagos','home',() => {
      root.classList.toggle('rail-mini');
      toggle.setAttribute('aria-expanded',String(!root.classList.contains('rail-mini')));
    },false,true);
    toggle.innerHTML = '<img alt="" src="/iebi-symbol-192-v397.png"><span>IEB Interlagos</span>';
    toggle.title = 'Recolher ou expandir menu';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.setAttribute('aria-expanded',String(!root.classList.contains('rail-mini')));
    const start = () => { if (homeActive) root.querySelector('.pages')?.scrollTo(0,0); else churchOpen('church'); };
    item('Início','home',start,homeActive);
    if (worship) {
      const open = dest => { if (churchArea !== 'worship') churchOpen('worship'); go(dest); };
      item('Agenda','cultos',()=>open('cultos'),route==='cultos');
      item('Músicas','music',()=>open('biblioteca'),route==='biblioteca');
    }
    const modules = () => {
      start();
      requestAnimationFrame(()=> {
        const list = page.querySelector('.church-ministries');
        const fold = list?.closest('details.ux-all-ministries');
        if (fold) fold.open = true;
        list?.scrollIntoView({block:'center'});
        list?.querySelector('button:not([hidden]):not(.design-duplicate-reading)')?.focus({preventScroll:true});
      });
    };
    item('Ministérios','team',modules,false,true);
    if (school) item('EBD','file',()=>ebdOpen(),churchArea==='ebd');
    item('Devocionais','star',()=>devotionalOpen(),false,true);
    item('Rádio 70×7','music',()=>radioOpen(),churchArea==='radio',true);
    if (manager) item('Gestão','account',()=>churchOpen('admin'),churchArea==='admin',true);
    item('Minha conta','account',()=>modalAccount(),route==='conta',true);
    item('Mais','team',modules).className='dock-only';
  }
  function paint() {
    const page = document.getElementById('pg-inicio');
    if (page) { home(page); navigation(page); ebd(page); cellSections(page); }
    service(document.getElementById('pg-service'));
    library(document.getElementById('pg-biblioteca'));
    profile(document.getElementById('pg-conta'));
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
