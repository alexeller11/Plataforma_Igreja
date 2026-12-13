const ebdClasses = {adultos:'Adultos', jovens:'Jovens', adolescentes:'Adolescentes'};
let ebdGroup = '', ebdRequest = 0;

function ebdLessonText(content) {
  const headings = /^(?:leitura bíblica|a mensagem|devocional|objetivos?|ei professor!?|ponto de partida|vamos descobrir|hora de aprender|conclusão|vamos praticar|pense nisso|[IVX]+\s*[–—-]\s*\S.*)[:.!]?$/i;
  return content.split(/\r\n|\r|\n/).map(line => {
    if (!line.trim()) return '<br>';
    return headings.test(line.trim()) && line.length < 140
      ? `<h3>${esc(line)}</h3>`
      : `<p>${esc(line)}</p>`;
  }).join('');
}

function ebdOpen(group = '') {
  lessonToRestore = "";
  ebdGroup = ebdOnlyAccount ? 'adolescentes' : group;
  document.querySelector('#pg-inicio > .ebd-reader')?.remove();
  if (churchArea !== 'ebd') churchOpen('ebd');
  else { churchRender(); recordAppLocation(); }
}

async function ebdApi(group, data, method = data ? 'POST' : 'GET') {
  const token = await currentUser.getIdToken();
  const response = await fetch('/api/ebd?turma='+encodeURIComponent(group), {
    method,
    headers: {Authorization:'Bearer '+token, 'Content-Type':'application/json'},
    body: data ? JSON.stringify(data) : undefined
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
}

function ebdRender(page) {
  const group = ebdGroup;
  const reader = page.querySelector(':scope > .ebd-reader');
  if (reader && currentUser && reader.dataset.owner === currentUser.uid && reader.dataset.group === group) return;
  const back = group ? "ebdOpen()" : "churchOpen('church')";
  page.innerHTML = `<button ${ebdOnlyAccount ? "hidden" : ""} class="btn ghost church-back" onclick="${back}">‹ ${group?'Turmas':'Ministérios'}</button>
    <header class="church-heading"><h1>${group ? ebdClasses[group] : 'Escola Bíblica Dominical'}</h1>
    <p>${group ? 'Lições de domingo' : 'Escolha sua turma para consultar as lições'}</p></header>
    <div id="ebdContent" aria-live="polite"></div>`;
  const container = page.querySelector('#ebdContent');
  if (!group) {
    container.className = 'church-ministries';
    container.innerHTML = Object.entries(ebdClasses).map(([id, name]) =>
      `<button class="church-ministry ebd-class" onclick="ebdOpen(${jsArg(id)})"><strong>${name}</strong><span aria-hidden="true">›</span></button>`).join('');
    return;
  }
  if (!currentUser) {
    container.innerHTML = '<button class="btn p full" onclick="modalAccount()">Entre para consultar as lições</button>';
    return;
  }
  const request = ++ebdRequest;
  container.textContent = 'Carregando lições…';
  ebdApi(group).then(({lessons, teachers, teacherNames, schedule, scheduleOptions, scheduleDates, myTeacherName}) => {
    if (request !== ebdRequest || !container.isConnected) return;
    container.textContent = '';
    const roster = document.createElement('p');
    roster.className = 'ebd-teacher-line';
    roster.textContent = teacherNames?.length ? 'Professores da turma · '+teacherNames.join(' · ') : 'Nome do professor ainda não informado';
    container.append(roster);
    const assigned = new Map((schedule || []).map(({date,teacher}) => [date,teacher]));
    const teacherLabels = new Map();
    if (schedule) ebdRenderSchedule(container, group, lessons, assigned, scheduleOptions, scheduleDates, teacherLabels, refresh);
    if (isRegistrationManager()) {
      const assignments = document.createElement('button');
      assignments.className = 'btn ghost full';
      assignments.textContent = 'Professores da turma';
      assignments.onclick = () => ebdTeachers(group, teachers || []);
      container.append(assignments);
      const add = document.createElement('button');
      add.className = 'btn p full';
      add.textContent = '＋ Nova lição';
      add.onclick = () => ebdEditor(group);
      container.append(add);
    }
    if (!lessons.length) container.insertAdjacentHTML('beforeend','<p class="hint">Ainda não há lições cadastradas para esta turma.</p>');
    const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'America/Sao_Paulo'}).format(new Date());
    const upcoming = lessons.filter(lesson => lesson.date >= today).reverse();
    const highlights = document.createElement('div');
    container.prepend(highlights);
    const teacherKey = name => String(name || "").normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
    const isMine = name => Boolean(myTeacherName && name && teacherKey(name) === teacherKey(myTeacherName));
    function refresh() {
      highlights.replaceChildren();
      const next = upcoming.find(lesson => !lesson.given);
      const add = (heading, entries, label) => {
        const card = document.createElement('section');
        card.className = 'card ebd-highlight';
        card.innerHTML = '<h2>'+heading+'</h2>';
        for (const lesson of entries) {
          const button = document.createElement('button');
          button.className = 'btn ghost full';
          button.textContent = label(lesson);
          button.onclick = () => ebdReader(page, group, lesson, assigned, button, lessons);
          card.append(button);
        }
        highlights.append(card);
        return card;
      };
      if (next) {
        const teacher = assigned.get(next.date);
        const card = add('Próxima aula', [next], () => 'Abrir lição');
        const info = document.createElement('p');
        info.textContent = fmtDate(next.date).full+' · '+next.title+' · '+(isMine(teacher) ? 'Você dá esta aula' : ebdTeacherLabel(teacher));
        card.querySelector('button').before(info);
      }
      if (myTeacherName && schedule) {
        const mine = upcoming.filter(lesson => !lesson.given && isMine(assigned.get(lesson.date)));
        const card = add('Minhas aulas', mine, lesson => fmtDate(lesson.date).full+' · '+lesson.title);
        if (!mine.length) card.insertAdjacentHTML('beforeend', '<p>Você ainda não tem aulas nas próximas datas.</p>');
      }
    }
    refresh();
    const history = lessons.filter(lesson => lesson.date < today);
    const list = document.createElement('section');
    list.className = 'ebd-lesson-list';
    if (upcoming.length) list.innerHTML = '<h2>Próximas lições</h2>';
    container.append(list);
    const archive = document.createElement('details');
    archive.className = 'card ebd-history';
    archive.innerHTML = '<summary>Histórico de lições</summary>';
    if (history.length) container.append(archive);
    const restoreDate = lessonToRestore;
    lessonToRestore = "";
    let restoreButton;
    for (const lesson of [...upcoming, ...history]) {
      const item = document.createElement('button');
      item.className = 'ebd-lesson-button';
      item.type = 'button';
      item.innerHTML = `<time datetime="${esc(lesson.date)}">${esc(fmtDate(lesson.date).full)}</time>
        <strong>${esc(lesson.title)}</strong>${lesson.given ? '<span class="hint">Aula já dada</span>' : ''}`;
      const label = document.createElement('span');
      label.className = 'ebd-assigned-teacher';
      label.textContent = ebdTeacherLabel(assigned.get(lesson.date));
      teacherLabels.set(lesson.date, label);
      item.append(label);
      item.onclick = () => ebdReader(page, group, lesson, assigned, item, lessons);
      (lesson.date < today ? archive : list).append(item);
      if (lesson.date === restoreDate) restoreButton = item;
    }
    restoreButton?.click();
  }).catch(error => {
    if (request === ebdRequest && container.isConnected) {
      container.innerHTML = `<p role="alert">${esc(error.message)}</p><button class="btn ghost" onclick="churchRender()">Tentar novamente</button>`;
    }
  });
}

function ebdTeacherLabel(teacher) {
  return teacher ? 'Professor · '+teacher : 'Sem professor';
}

function ebdPreviousLesson(lessons, lesson) {
  return (lessons || []).filter(previous => previous && /^\d{4}-\d{2}-\d{2}$/.test(previous.date) && previous.date < lesson.date)
    .reduce((latest, previous) => !latest || previous.date > latest.date ? previous : latest, null);
}

function ebdRecapModel(lesson) {
  const normalize = text => String(text || '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
  const clip = (text, limit) => {
    text = String(text || '').replace(/\s+/g, ' ').trim();
    if (text.length <= limit) return text;
    const part = text.slice(0, limit - 1), space = part.lastIndexOf(' ');
    return part.slice(0, space > limit * .6 ? space : part.length).trimEnd() + '…';
  };
  const excerpt = (text, limit = 240) => {
    text = String(text || '').replace(/\s+/g, ' ').trim();
    const sentences = typeof Intl.Segmenter === 'function'
      ? [...new Intl.Segmenter('pt-BR', {granularity:'sentence'}).segment(text)].map(part => part.segment.trim())
      : text.match(/[^.!?]+(?:[.!?]+|$)/g) || [];
    let result = '';
    for (const sentence of sentences.slice(0, 2)) {
      if (result && result.length + sentence.length + 1 > limit) break;
      result += (result ? ' ' : '') + sentence;
    }
    return clip(result || text, limit);
  };
  const blocks = [];
  let block = {title:'', lines:[], main:false};
  const flush = () => { if (block.title || block.lines.length) blocks.push(block); };
  for (const raw of String(lesson.content || '').slice(0, 25000).split(/\r\n|\r|\n/)) {
    const line = raw.trim();
    if (!line) { if (block.lines.length && block.lines.at(-1) !== '') block.lines.push(''); continue; }
    const name = normalize(line).replace(/[:.!]+$/, '');
    const roman = line.match(/^[IVX]+\s*[.)–—-]\s*(\S.*)$/);
    const known = /^(?:conclusao|objetivos?|a mensagem|verdade pratica|sintese|resumo|introducao|leitura biblica|texto aureo|ei professor!?|ponto de partida|vamos descobrir|hora de aprender|vamos praticar|pense nisso)$/.test(name);
    const heading = line.length <= 140 && (known || roman || /[A-ZÀ-Ý]{3}/.test(line) && line === line.toLocaleUpperCase('pt-BR') && !/[.!?]$/.test(line));
    if (heading) {
      flush();
      block = {title:line, lines:[], main:Boolean(roman && !/auxilio/.test(normalize(roman[1])))};
    } else if (!/^https?:\/\//i.test(line)) block.lines.push(line);
  }
  flush();
  const hasText = entry => entry.lines.some(line => /\p{L}/u.test(line));
  const paragraph = entry => entry.lines.join('\n').trim().split(/\n\s*\n/)[0] || '';
  const conclusion = blocks.find(entry => /^(?:conclusao|sintese|resumo)[:.!]?$/.test(normalize(entry.title)) && hasText(entry));
  const central = blocks.find(entry => /^(?:verdade pratica|a mensagem)[:.!]?$/.test(normalize(entry.title)) && hasText(entry));
  const main = blocks.filter(entry => entry.main && hasText(entry));
  const goals = blocks.find(entry => /^objetivos?[:.!]?$/.test(normalize(entry.title)) && hasText(entry));
  const seen = new Set();
  const points = main.slice(0, 3).map(entry => ({title:entry.title, text:excerpt(paragraph(entry))}));
  const intro = blocks.find(entry => /^(?:introducao|hora de aprender|vamos descobrir)[:.!]?$/.test(normalize(entry.title)) && hasText(entry));
  const fallback = !points.length && !goals && blocks.find(entry => hasText(entry) && !/auxilio|professor|devocional|leitura biblica|texto aureo/.test(normalize(entry.title)));
  const leadBlock = conclusion || central || intro || fallback;
  const lead = leadBlock ? excerpt(paragraph(leadBlock), 380) : '';
  if (!points.length && goals) for (const line of goals.lines) {
    const text = excerpt(line);
    if (text && text !== lead && !seen.has(normalize(text))) { points.push({title:'', text}); seen.add(normalize(text)); }
    if (points.length === 3) break;
  }
  return {lead, points};
}

function ebdRenderRecap(reader, lesson, assigned, lessons) {
  const previous = ebdPreviousLesson(lessons, lesson);
  if (!previous) return; // The first registered lesson has no earlier material to recap.
  const model = ebdRecapModel(previous), teacher = assigned.get(previous.date);
  const section = document.createElement('section');
  section.className = 'ebd-recap';
  section.setAttribute('aria-labelledby', 'ebd-recap-title');
  section.dataset.date = previous.date;
  section.innerHTML = `<p class="ebd-recap-kicker">RETOME EM 2 MINUTOS</p>
    <h2 id="ebd-recap-title">Relembrando a lição anterior</h2>
    <p class="ebd-recap-source"><time datetime="${esc(previous.date)}">${esc(fmtDate(previous.date).full)}</time><br><strong>${esc(previous.title)}</strong>${teacher ? '<br>'+esc(ebdTeacherLabel(teacher)) : ''}</p>
    ${model.lead ? `<p class="ebd-recap-lead">${esc(model.lead)}</p>` : ''}
    ${model.points.length ? `<ul>${model.points.map(point => `<li>${point.title ? '<strong>'+esc(point.title)+'</strong> ' : ''}${esc(point.text)}</li>`).join('')}</ul>` : ''}
    ${!model.lead && !model.points.length ? '<p>O texto da lição anterior ainda não está disponível para preparar o resumo.</p>' : '<p class="ebd-recap-note">Resumo de apoio com trechos do texto cadastrado. Confirme com a turma o que foi trabalhado.</p>'}
    <div class="ebd-recap-question"><strong>Para abrir a conversa</strong><p>O que vocês lembram dessa lição? Conseguiram colocar algo em prática durante a semana?</p></div>`;
  reader.querySelector('header').after(section);
}

function ebdTripGuide(reader, group, lesson) {
  if (group !== 'adolescentes' || lesson.date !== '2026-12-13' ||
      !ebdSearchText(lesson.title).includes('segunda viagem missionaria')) return;
  const guide = document.createElement('section');
  guide.className = 'ebd-trip';
  guide.setAttribute('aria-label', 'Guia do professor');
  guide.innerHTML = `    <div class="trip-tabs" role="tablist" aria-label="Lição 07">
      <button type="button" role="tab" id="tab-study" aria-controls="panel-study" aria-selected="true">Estudar a lição</button>
      <button type="button" role="tab" id="tab-teach" aria-controls="panel-teach" aria-selected="false" tabindex="-1">Dar a aula</button>
      <button type="button" role="tab" id="tab-source" aria-controls="panel-source" aria-selected="false" tabindex="-1">Lição original</button>
    </div>
    <div role="tabpanel" tabindex="0" id="panel-study" aria-labelledby="tab-study">
    <div class="trip-bible"><b>Leitura bíblica principal</b>Atos 15.36–41 e 16.6–10</div>
    <nav><button type="button" data-jump=".ebd-recap">Relembrar a lição anterior</button></nav>
    <h2 class="trip-study">A viagem de Paulo em cinco etapas</h2>
    <p><b>O que vale guardar?</b> Paulo sai para rever pessoas que já conhecia e acaba levando o evangelho a gente que nunca tinha visto. A cada mudança, pergunte quem precisava de cuidado e como a equipe respondeu.</p>
    <h3>1. Uma carta e uma visita</h3><div class="trip-bible"><b>Leitura bíblica</b>Atos 15.1–11, 22–36 e 16.4–5</div>
    <p>Na aula passada, a igreja enfrentou uma pergunta que afetava gente de verdade. Imagine alguém que ouviu falar de Jesus, creu e depois escutou de outro cristão que ainda faltava cumprir um costume judaico para ser salvo. Como essa pessoa se sentiria ao chegar à reunião?</p>
    <p>Era essa a discussão sobre a circuncisão. No Concílio de Jerusalém, Pedro lembrou que judeus e gentios são salvos pela graça do Senhor Jesus. Gentios eram os povos que não eram judeus. Os apóstolos e presbíteros enviaram uma carta com orientações. Em Antioquia, a comunidade se alegrou ao ouvi-la.</p>
    <p>Agora leia o versículo 36. Paulo propõe a Barnabé que voltem às cidades onde anunciaram a Palavra para saber como os irmãos estão. A primeira viagem tinha terminado, mas a responsabilidade por aquelas pessoas continuava. No capítulo 16, a equipe entrega as decisões de Jerusalém e as igrejas são fortalecidas.</p>
    <p class="trip-say"><b>Para explicar à turma</b> “Qual é a diferença entre mandar no grupo ‘sejam bem-vindos’ e procurar, na semana seguinte, quem veio pela primeira vez? O que a gente descobre quando volta?”</p>
    <p class="trip-ask"><b>Resposta possível.</b> Uma mensagem dá boas-vindas. Ao procurar a pessoa depois, descobrimos se alguém conversou com ela, se ficou com dúvidas e se precisa de companhia para voltar.</p>
    <h3>2. Dois amigos discordam sobre Marcos</h3><div class="trip-bible"><b>Leitura bíblica</b>Atos 13.13 e 15.37–41 · 2 Timóteo 4.11</div>
    <p>Barnabé quer levar João Marcos. Para entender a reação de Paulo, volte a Perge, na primeira viagem. Ali Marcos deixou a equipe e voltou a Jerusalém. Lucas conta que ele saiu, sem explicar o motivo. Evite chamá-lo de preguiçoso ou medroso. A turma pode imaginar possibilidades, desde que perceba a diferença entre hipótese e relato.</p>
    <p>Paulo leva a saída anterior a sério. Barnabé quer dar a Marcos outra oportunidade. Tente defender os dois pontos de vista. Quem parte para uma viagem difícil precisa contar com a equipe. Quem falhou precisa encontrar um caminho para voltar a contribuir. O desacordo é tão forte que Barnabé embarca com Marcos para Chipre e Paulo segue com Silas pela Síria e pela Cilícia.</p>
    <p>O texto não diz que Deus mandou os dois brigarem. Compare essa cena com as proibições explícitas do Espírito no capítulo 16. Mais tarde, Paulo pede que Marcos venha ajudá-lo, pois o considera útil ao ministério. Isso nos permite falar de restauração sem inventar como os dois se acertaram.</p>
    <p class="trip-say"><b>Se perguntarem quem tinha razão, devolva a pergunta</b> “Que risco Paulo enxergava? Que oportunidade Barnabé enxergava? Como vocês dariam uma nova responsabilidade a Marcos sem abandonar o restante da equipe?”</p>
    <p class="trip-ask"><b>Exemplo de resposta.</b> “Eu convidaria Marcos para assumir uma tarefa junto com alguém experiente. Assim ele teria apoio e a equipe saberia com quem contar.” Essa é uma aplicação para a turma.</p>
    <h3>3. Duas rotas fechadas e um pedido de ajuda</h3><div class="trip-bible"><b>Leitura bíblica</b>Atos 16.1–10</div>
    <p>Paulo passa por Derbe e Listra. Em Listra, encontra Timóteo, discípulo bem recomendado pelos irmãos da região, e o convida para viajar. A equipe já está formando outra geração de colaboradores enquanto visita as igrejas.</p>
    <p>Se surgir uma dúvida sobre a circuncisão de Timóteo, releia o versículo 3. A mãe dele era judia e o pai, grego. Paulo toma essa decisão por causa dos judeus daquela região. Logo em seguida, entrega as decisões do concílio. Ajude a turma a distinguir uma escolha para facilitar a convivência de uma condição imposta para alguém ser salvo.</p>
    <p>Agora acompanhe os verbos dos versículos 6 a 10. A equipe atravessa a região da Frígia e da Galácia. O Espírito Santo impede a pregação na Ásia, nome de uma província romana naquela época. Ao chegarem perto da Mísia, tentam seguir para a Bitínia. O Espírito de Jesus não permite. Eles continuam até o porto de Trôade.</p>
    <p>Ali, durante a noite, Paulo tem uma visão. Um macedônio pede que atravessem para ajudá-los. Repare na mudança de singular para plural. Paulo vê. O grupo conclui que Deus os chamou para anunciar o evangelho na Macedônia e procura partir. O pedido de ajuda ganha uma resposta concreta.</p>
    <p class="trip-ask"><b>“Como saber se Deus está me dizendo não?”</b> Lucas identifica a ação do Espírito, mas não explica como a equipe percebeu cada impedimento. Se a inscrição num curso deu errado, por exemplo, confira o que aconteceu, ore, examine suas motivações à luz da Bíblia e peça conselho a alguém maduro. Uma falha no site, sozinha, não resolve a decisão.</p>
    <h3>4. A resposta começa à beira de um rio</h3><div class="trip-bible"><b>Leitura bíblica</b>Atos 16.11–15, 22–34 e 40</div>
    <p>Saindo de Trôade, eles passam pela ilha de Samotrácia, chegam ao porto de Neápolis e seguem para Filipos, uma colônia romana na Macedônia. Para explicar a geografia, diga que Macedônia é a região e Filipos é uma das cidades dela. É nessa região da Europa que Lucas narra o encontro com Lídia.</p>
    <p>Na visão, um homem pedia ajuda. Em Filipos, o primeiro encontro narrado é com mulheres reunidas no sábado perto de um rio. A equipe se assenta e conversa com elas. Lídia, comerciante de tecidos de púrpura, escuta. O Senhor abre seu coração para acolher o que Paulo diz. Ela e sua casa são batizadas, e Lídia insiste em hospedar os visitantes.</p>
    <p>Quem foi até lá para ajudar acaba recebendo ajuda. Depois da prisão, Paulo e Silas voltam à casa de Lídia, encontram os irmãos e os encorajam. Quando a turma pensar em missão como algo que só acontece com microfone e palco, lembre a conversa à beira do rio e a porta que Lídia abriu.</p>
    <h3>5. Como falar com pessoas tão diferentes?</h3><div class="trip-bible"><b>Leitura bíblica</b>Atos 17.1–34 e 18.1–22</div>
    <p><b>Tessalônica e Bereia.</b> Na sinagoga, Paulo usa as Escrituras para explicar o sofrimento e a ressurreição do Cristo. Em Bereia, os ouvintes recebem a mensagem com interesse e conferem diariamente o que está escrito. Pergunte como um adolescente poderia fazer isso ao receber um vídeo com um versículo isolado.</p>
    <p class="trip-ask"><b>Resposta possível.</b> Antes de compartilhar o vídeo, abrir a Bíblia, ler o trecho inteiro e verificar se a explicação respeita o que o autor estava dizendo.</p>
    <p><b>Atenas.</b> Ao ver a cidade cheia de ídolos, Paulo fica indignado. Ainda assim, observa o que os moradores conhecem. No Areópago, parte de um altar dedicado a um deus desconhecido para falar do Criador, do arrependimento e da ressurreição. Alguns zombam, outros querem ouvir de novo e outros creem. A reação da plateia varia até quando Paulo prega.</p>
    <p><b>Corinto e a volta.</b> Paulo trabalha fazendo tendas com Áquila e Priscila. Diante da oposição, o Senhor o encoraja a continuar falando. Ele permanece ali um ano e meio ensinando. Depois embarca em Cencreia, passa por Éfeso, chega a Cesareia, saúda a igreja e retorna a Antioquia.</p>
    <p><b>Compare Trôade com Corinto.</b> Em um lugar, a equipe muda de direção. Em outro, Paulo recebe ânimo para permanecer mesmo enfrentando oposição. É por isso que “ficou difícil, então tenho que desistir” seria uma conclusão pobre para a aula.</p>
    <p class="trip-ask"><b>Feche o material por um minuto.</b> Tente explicar de memória por que Paulo partiu, por que mudou de rota e o que aconteceu na casa de Lídia. Se travar, volte só à cena correspondente.</p>
    <nav><button type="button" data-jump=".trip-tabs">Voltar às abas</button></nav></div>
    <div role="tabpanel" tabindex="0" id="panel-teach" aria-labelledby="tab-teach" hidden>
    <h2 class="trip-plan">Roteiro de 45 minutos</h2>
    <div class="trip-bible"><b>Marque antes da aula</b>Atos 15.36–41 · Atos 16.6–10 · Atos 16.11–15</div>
    <nav><button type="button" data-jump=".trip-game">Ir à dinâmica · 12 min</button></nav>
    <p>A dinâmica já está incluída nos 45 minutos. Em lilás, sugestões de fala. Em verde, respostas de apoio para você.</p>
    <h3>1. Você daria outra chance?</h3><small>Primeiros 5 minutos</small>
    <p class="trip-say"><b>Conte à turma</b>“Imaginem que vocês têm um trabalho em grupo. Na última apresentação, um colega faltou sem avisar. Vocês tiveram que apresentar a parte dele de improviso. Hoje ele pediu para entrar no grupo de novo. O que vocês responderiam?”</p>
    <p><b>Ouça duas respostas.</b> Pergunte a cada aluno o motivo da escolha. Use só o exemplo inventado, sem citar colegas da sala.</p>
    <p class="trip-ask"><b>Resposta possível.</b> “Eu aceitaria o colega de volta, mas combinaria um ensaio antes da apresentação.” Se alguém preferir esperar, pergunte o que ajudaria a recuperar a confiança. Aqui cabem opiniões diferentes.</p>
    <p><b>Se ninguém responder,</b> comece com a sua dúvida. “Eu ia querer saber por que ele faltou. O que vocês perguntariam a ele?”</p>
    <p class="trip-say"><b>Faça a ponte</b>“Agora imaginem que um de vocês quer dar outra chance e o outro tem medo de ficar na mão de novo. Paulo e Barnabé enfrentaram uma decisão parecida. Vamos descobrir o que aconteceu.”</p>
    <h3>2. Por que a equipe se dividiu?</h3><small>Do minuto 5 ao 12</small><div class="trip-bible"><b>Leitura bíblica</b>Atos 15.36–41</div>
    <p class="trip-say"><b>Relembre a aula anterior</b>“No domingo passado, vimos que os povos que não eram judeus também recebiam a salvação pela graça de Jesus. A igreja enviou uma carta para tranquilizar os irmãos. Agora Paulo quer visitá-los. Escutem o versículo 36 e descubram o motivo.”</p>
    <p><b>Leia os versículos 36 a 41.</b> Espere que alguém diga que Paulo queria saber como os irmãos estavam. Depois identifique João Marcos como a pessoa que já tinha deixado a equipe em outra viagem.</p>
    <p class="trip-say"><b>Pergunte</b>“O que preocupava Paulo? E o que Barnabé queria fazer por Marcos?”</p>
    <p><b>Dê um minuto às duplas.</b> Um explica a preocupação de Paulo e o outro tenta explicar a decisão de Barnabé. Peça a uma dupla que compartilhe as duas ideias.</p>
    <p class="trip-ask"><b>Confira com a turma.</b> Paulo se lembrava da saída de Marcos. Barnabé queria levá-lo outra vez. Barnabé e Marcos foram para Chipre. Paulo viajou com Silas. Não sabemos por que Marcos saiu. A falta sem aviso fazia parte apenas do exemplo da escola.</p>
    <div class="trip-bible"><b>Leia para encerrar a conversa</b>2 Timóteo 4.11</div>
    <p> Pergunte que opinião Paulo expressou sobre Marcos anos depois.</p>
    <p class="trip-ask"><b>Resposta.</b> Paulo pediu que trouxessem Marcos porque o considerava útil para o ministério. A saída na primeira viagem não definiu o restante da vida dele.</p>
    <h3>3. Para onde eles vão agora?</h3><small>Do minuto 12 ao 20</small><div class="trip-bible"><b>Leitura bíblica</b>Atos 16.6–10</div>
    <p class="trip-say"><b>Introduza a leitura</b>“Paulo saiu com Silas e, em Listra, Timóteo se juntou a eles. Agora ouçam a história. Cada vez que perceberem que a equipe precisou mudar o caminho, levantem a mão.”</p>
    <p><b>Leia devagar.</b> Pare depois do versículo 7. Confira quais foram os dois impedimentos. Explique que a Ásia mencionada aqui era uma província romana. A outra região era a Bitínia.</p>
    <p><b>Leia os versículos 8 a 10.</b> Dê um minuto para cada dupla encontrar as respostas na Bíblia. Faça uma pergunta por vez.</p>
    <p class="trip-say"><b>Pergunte</b>“Onde Paulo estava quando teve a visão?”<br>“O que o homem pediu?”<br>“Que decisão a equipe tomou?”</p>
    <p class="trip-ask"><b>Respostas.</b> Em Trôade, Paulo viu um macedônio pedindo ajuda. A equipe entendeu que Deus a chamava para anunciar o evangelho na Macedônia e procurou partir para lá.</p>
    <p><b>Aprofunde.</b> Peça que comparem quem viu a visão no versículo 9 com quem decidiu viajar no 10. O texto passa de Paulo para o grupo. Se perguntarem como o Espírito os impediu de seguir antes, explique que Lucas não dá esse detalhe.</p>
    <section class="trip-game" aria-labelledby="trip-game-title">
    <h2 id="trip-game-title">4. Dinâmica · Mudou a rota!</h2>
    <small>Do minuto 20 ao 32 · 12 minutos · Sem material</small>
    <p><b>Forme duplas.</b> Um aluno recebe um visitante e o outro interpreta o visitante. Mantenha os papéis até o fim. Revele uma novidade de cada vez.</p>
    <h3>Primeiro convite · 2 min</h3>
    <p class="trip-say"><b>Diga à turma</b>“É o primeiro domingo de um visitante na EBD. Ele está sozinho na saída. Convide-o para jogar bola com a turma na quadra.”</p>
    <p>Peça que encenem o convite e a resposta. Se precisarem de um começo, sugira “Oi, eu sou o Lucas. A gente vai jogar bola. Quer ir com a gente?”.</p>
    <h3>Uma surpresa · 2 min</h3>
    <p class="trip-say"><b>Anuncie</b>“A quadra está fechada. Vocês têm dez minutos juntos antes de ir embora. Como vão incluir o visitante agora?”</p>
    <p>Dê um minuto para pensarem e ouça duas propostas. Guarde a próxima pista até ouvirem as sugestões.</p>
    <h3>A vez do visitante · 3 min</h3>
    <p class="trip-say"><b>Peça ao visitante que diga</b>“Fico com vergonha quando todo mundo olha para mim. Eu gosto de desenhar.”</p>
    <p>Quem fez o convite tenta de novo, levando em conta o que acabou de ouvir. O visitante pode recusar. Se a dupla travar, sugira “Quer sentar aqui comigo? Se quiser, você pode me mostrar um desenho seu”.</p>
    <h3>Conversa com a turma · 3 min</h3>
    <p>Convide uma dupla para repetir o primeiro e o último convite. Pergunte primeiro ao visitante e depois ao restante da turma.</p>
    <p class="trip-say"><b>Pergunte</b>“Em que momento você se sentiu mais à vontade?”<br>“O que mudou depois que vocês ouviram o visitante?”</p>
    <h3>Volta à Bíblia · 2 min</h3>
    <p class="trip-say"><b>Conclua</b>“O plano era jogar bola. O objetivo era acolher alguém. A quadra fechou e ainda dava para acolher. Na viagem de Paulo, o caminho também mudou. Qual era a missão que continuou?”</p>
    <p class="trip-ask"><b>Retome Atos 16.10.</b> A equipe continuou anunciando o evangelho. A quadra fechada ilustra uma mudança de planos. Só esse contratempo não nos permite afirmar que Deus proibiu o jogo.</p>
    <p class="trip-ask"><b>Se a turma precisar de um exemplo,</b> o visitante poderia dizer “Gostei mais do segundo convite porque me perguntaram o que eu queria fazer”. O ponto é perceber a pessoa antes de escolher a atividade.</p>
    <p><b>Turma pequena ou tímida?</b> Nesse caso, faça você o papel do visitante. Um aluno sugere o convite, você revela cada pista e a turma melhora a frase em conjunto. Ninguém precisa encenar na frente dos colegas.</p></section>
    <h3>5. Quem ajudou quem em Filipos?</h3><small>Do minuto 32 ao 39</small><div class="trip-bible"><b>Leitura bíblica</b>Atos 16.11–15</div>
    <p class="trip-say"><b>Conte</b>“Na visão, um homem pediu ajuda. Agora vamos conhecer a primeira pessoa que Lucas destaca quando os missionários chegam a Filipos, uma cidade da Macedônia.”</p>
    <p><b>Leia a passagem.</b> Peça que um aluno descreva o lugar, outro diga quem estava lá e outro conte o que Lídia fez.</p>
    <p class="trip-say"><b>Pergunte</b>“O Senhor abriu o coração de Lídia. E que porta ela abriu para os missionários?”</p>
    <p class="trip-ask"><b>Resposta.</b> Lídia abriu a porta de casa e ofereceu hospedagem. Quem chegou para ajudar também recebeu ajuda. Pergunte que contribuição um visitante poderia trazer para a turma já no primeiro dia.</p>
    <p><b>Complete a viagem.</b> Conte que em Bereia os ouvintes conferiram as Escrituras. Em Atenas, Paulo partiu de um altar conhecido para falar do Criador. Em Corinto, permaneceu um ano e meio ensinando antes de seguir viagem e voltar a Antioquia. Se der tempo, compare Atos 16.7 com 18.9–11. Em um momento Paulo mudou de caminho. Em outro, recebeu coragem para ficar.</p>
    <p class="trip-ask"><b>Por que seguir em um lugar e ficar em outro?</b> Perto da Bitínia, o Espírito impediu a equipe de prosseguir naquela direção. Em Corinto, o Senhor animou Paulo a continuar ensinando apesar da oposição. A dificuldade, por si só, não dizia qual decisão tomar.</p>
    <h3>6. O que vamos levar para a semana?</h3><small>Do minuto 39 ao 45</small>
    <p><b>Reconte em duplas · 2 min.</b> Um aluno explica a viagem até Trôade. O outro conta o encontro em Filipos. Se precisarem de ajuda, lembre-os de Silas, do pedido na visão e da comerciante à beira do rio.</p>
    <p class="trip-ask"><b>Exemplo de reconto.</b> “Paulo saiu com Silas para visitar as igrejas. Em Trôade, teve uma visão e a equipe seguiu para a Macedônia. Em Filipos, Lídia ouviu a mensagem de Jesus e recebeu os missionários em casa.”</p>
    <p class="trip-say"><b>Proponha um desafio · 2 min</b>“Pense em alguém que você cumprimentou uma vez e nunca mais procurou. Sem falar o nome, escolha uma atitude para esta semana. Pode ser uma mensagem simples. ‘Senti sua falta domingo. Como você está?’”</p>
    <p class="trip-say"><b>Encerre em oração · 2 min</b>“Senhor, ajuda a gente a perceber quem precisa de companhia. Dá-nos sabedoria para ouvir, coragem para mudar de caminho e perseverança quando precisamos ficar. Em nome de Jesus, amém.”</p>
    <h3>Se sobrar tempo · A prisão em Filipos</h3><small>Mais 8 a 10 minutos</small><div class="trip-bible"><b>Leitura bíblica</b>Atos 16.16–34</div>
    <p>Conte que, depois de Paulo libertar uma jovem de um espírito, os homens que lucravam com ela perderam sua fonte de renda. Paulo e Silas foram acusados, açoitados e presos. Leia os versículos 25 e 26 e pare quando as portas se abrirem.</p>
    <p>“Se a história acabasse aqui, o que vocês acham que aconteceria?” Ouça duas versões. Depois leia os versículos 27 a 34 e compare as previsões com a decisão de Paulo de avisar que todos continuavam lá. Pergunte o que teria acontecido com o carcereiro se Paulo só tivesse pensado em sair.</p>
    <p>Peça que encontrem dois gestos de cuidado. O que as casas de Lídia e do carcereiro têm em comum?</p>
    <p class="trip-ask"><b>Resposta.</b> Paulo protege a vida do carcereiro. Depois o carcereiro lava as feridas dos prisioneiros e lhes oferece comida. Nas duas casas, a fé se expressa em hospitalidade.</p>
    <nav><button type="button" data-jump=".trip-tabs">Voltar às abas</button></nav></div>
    <div role="tabpanel" tabindex="0" id="panel-source" aria-labelledby="tab-source" hidden>
      <div class="trip-bible"><b>Leitura bíblica principal</b>Atos 15.36–41 e 16.6–10</div>
    </div>`;
  const recap = reader.querySelector('.ebd-recap');
  if (recap) guide.querySelector('#panel-study').append(recap);
  else guide.querySelector('[data-jump=".ebd-recap"]').closest('nav').remove();
  guide.querySelector('#panel-source').append(reader.querySelector('.ebd-lesson-text'));
  reader.querySelector('header').after(guide);
  const tabs = [...guide.querySelectorAll('[role="tab"]')];
  function selectTab(active) {
    for (const tab of tabs) {
      const selected = tab === active;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      guide.querySelector('#' + tab.getAttribute('aria-controls')).hidden = !selected;
    }
    active.focus({preventScroll:true});
  }
  tabs.forEach((tab, index) => {
    tab.onclick = () => selectTab(tab);
    tab.onkeydown = event => {
      const next = {ArrowRight:(index+1)%tabs.length, ArrowLeft:(index+tabs.length-1)%tabs.length, Home:0, End:tabs.length-1}[event.key];
      if (!Number.isInteger(next)) return;
      event.preventDefault();
      selectTab(tabs[next]);
    };
  });
  for (const button of guide.querySelectorAll('[data-jump]')) button.onclick = () => {
    const target = guide.querySelector(button.dataset.jump);
    if (!target) return;
    const focus = target.querySelector('[aria-selected="true"]') || target;
    if (focus === target) focus.tabIndex = -1;
    focus.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  };
}

function ebdReader(page, group, lesson, assigned, opener, lessons = []) {
  const list = document.createElement('div');
  while (page.firstChild) list.append(page.firstChild);
  const scroll = page.closest('.pages');
  const position = scroll?.scrollTop || 0;
  page.innerHTML = `<div class="ebd-reader"><button class="btn ghost ebd-reader-back">‹ Voltar às lições</button>
    <header><p>EBD · ${esc(ebdClasses[group])}</p><h1 tabindex="-1">${esc(lesson.title)}</h1>
      <time datetime="${esc(lesson.date)}">${esc(fmtDate(lesson.date).full)}</time>
      <p>${esc(ebdTeacherLabel(assigned.get(lesson.date)))}</p></header>
    <article class="ebd-lesson-text">${ebdLessonText(lesson.content)}</article></div>`;
  const item = page.querySelector('.ebd-reader');
  item.dataset.owner = currentUser.uid;
  item.dataset.group = group;
  item.dataset.date = lesson.date;
  recordAppLocation();
  let stopSaving = () => {};
  item.querySelector('button').onclick = () => {
    stopSaving();
    page.replaceChildren(...list.childNodes);
    if (scroll) scroll.scrollTop = position;
    opener.focus({preventScroll:true});
    if (!restoringNavigation && history.state?.louvor?.screen?.lesson === lesson.date) history.back();
  };
  ebdPrepareLesson(item, group, lesson);
  ebdVisualGuide(item, group, lesson);
  ebdRenderRecap(item, lesson, assigned, lessons);
  const headings = [...item.querySelectorAll('article h3')];
  if (headings.length > 1) {
    const toc = document.createElement('details');
    toc.className = 'card ebd-highlight';
    toc.innerHTML = '<summary>Sumário da lição</summary>';
    for (const heading of headings) {
      heading.tabIndex = -1;
      const button = document.createElement('button');
      button.className = 'btn ghost full';
      button.textContent = heading.textContent;
      button.onclick = () => {
        heading.focus({preventScroll:true});
        heading.scrollIntoView({block:'start'});
      };
      toc.append(button);
    }
    item.querySelector('article').before(toc);
  }
  ebdTripGuide(item, group, lesson);
  if (scroll) {
    const key = JSON.stringify(['ebd-reading', currentUser.uid, group, lesson.date, lesson.revision || 0,
      ...(item.querySelector('.ebd-trip') ? ['trip-tabs-v1'] : [])]);
    scroll.scrollTop = 0;
    const tabs = item.querySelector('.trip-tabs');
    try {
      if (tabs) {
        const saved = JSON.parse(localStorage.getItem(key));
        if (saved) {
          [...tabs.children].find(tab => tab.id === saved.tab)?.click();
          scroll.scrollTop = Number(saved.top) || 0;
        }
      } else scroll.scrollTop = Number(localStorage.getItem(key)) || 0;
    } catch {}
    const save = () => {
      if (!item.isConnected) {
        scroll.removeEventListener('scroll', save);
        return;
      }
      try {
        const top = scroll.scrollTop;
        localStorage.setItem(key, tabs ? JSON.stringify({tab:tabs.querySelector('[aria-selected="true"]').id,top}) : String(top));
      } catch {}
    };
    tabs?.addEventListener('click', save);
    tabs?.addEventListener('keydown', save);
    scroll.addEventListener('scroll', save, {passive:true});
    stopSaving = () => {
      save();
      scroll.removeEventListener('scroll', save);
    };
  }
  item.querySelector('h1').focus({preventScroll:true});
      if (lesson.sourceUrl) {
        const source = document.createElement('a');
        source.className = 'btn ghost';
        source.href = lesson.sourceUrl;
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
        source.textContent = 'Abrir lição original';
        item.append(source);
      }
      if (isRegistrationManager()) {
        const edit = document.createElement('button');
        edit.className = 'btn ghost';
        edit.textContent = 'Editar lição';
        edit.onclick = () => ebdEditor(group, lesson);
        item.append(edit);
      }
}

function ebdRenderSchedule(container, group, lessons, assigned, options, dates, labels, refresh) {
  const section = document.createElement('details');
  section.className = 'card ebd-schedule';
  section.innerHTML = '<summary>Escala de professores</summary>';
  for (const lesson of [...lessons].reverse()) {
    const row = document.createElement('div');
    row.className = 'ebd-schedule-row';
    const date = fmtDate(lesson.date).full;
    const teacher = assigned.get(lesson.date) || '';
    row.innerHTML = `<strong>${esc(date)}</strong><p>${esc(lesson.title)}</p>`;
    if (options && dates?.includes(lesson.date)) {
      row.insertAdjacentHTML('beforeend', `<details><summary>${esc(teacher || "Sem professor")}</summary><form><label for="ebdTeacher-${esc(lesson.date)}">Professor</label>
        <select id="ebdTeacher-${esc(lesson.date)}" aria-label="Professor de ${esc(date)}">
        <option value="">Sem professor</option>${options.map(name => `<option ${name===teacher?'selected':''}>${esc(name)}</option>`).join('')}</select>
        <button type="submit" class="btn ghost">Salvar</button><span role="status"></span></form></details>`);
      const form = row.querySelector('form');
      form.onsubmit = async event => {
        event.preventDefault();
        const button = form.querySelector('button');
        const status = form.querySelector('[role="status"]');
        button.disabled = true;
        status.textContent = 'Salvando…';
        try {
          const teacher = form.querySelector('select').value;
          await ebdApi(group, {date:lesson.date,teacher}, 'PATCH');
          assigned.set(lesson.date, teacher);
          const label = labels.get(lesson.date);
          if (label) label.textContent = ebdTeacherLabel(teacher);
          row.querySelector('summary').textContent = teacher || 'Sem professor';
          refresh();
          status.textContent = 'Professor salvo.';
        } catch (error) {
          status.textContent = error.message;
        } finally {
          button.disabled = false;
        }
      };
    } else {
      row.insertAdjacentHTML('beforeend', `<p>${esc(ebdTeacherLabel(teacher))}</p>`);
    }
    section.append(row);
  }
  container.append(section);
}

function ebdTeachers(group, teachers) {
  if (!isRegistrationManager()) return;
  flowSheet('Professores · '+ebdClasses[group], `<form id="ebdTeachersForm">
    <p class="hint">Use uma linha por professor, no formato Nome | e-mail da conta.</p>
    <div class="field"><label for="ebdEmails">Nomes e e-mails dos professores</label>
    <textarea id="ebdEmails" rows="5" placeholder="Nome do professor | contact@example.invalid">${esc(teachers.map(({name,email})=>name ? name+' | '+email : email).join('\n'))}</textarea></div>
    <button class="btn p full" type="submit">Salvar professores</button><p role="status"></p></form>`);
  const form = document.getElementById('ebdTeachersForm');
  form.onsubmit = async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    const status = form.querySelector('[role="status"]');
    const names = Object.create(null);
    const emails = form.querySelector('#ebdEmails').value.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
      const separator = line.indexOf('|');
      if (separator < 0) return line.toLowerCase();
      const email = line.slice(separator+1).trim().toLowerCase();
      names[email] = line.slice(0,separator).trim();
      return email;
    });
    button.disabled = true;
    status.textContent = 'Salvando…';
    try {
      await ebdApi(group, {emails,names}, 'PUT');
      if (form.isConnected) closeModal();
      if (churchArea === 'ebd' && ebdGroup === group) churchRender();
      mobileNotice('Professores atualizados.');
    } catch (error) {
      status.textContent = error.message;
      button.disabled = false;
    }
  };
}

function ebdEditor(group, lesson) {
  if (!isRegistrationManager()) return;
  flowSheet(lesson ? 'Editar lição' : 'Nova lição', `<form id="ebdForm">
    <div class="field"><label for="ebdDate">Domingo da lição</label>
    <input id="ebdDate" type="date" value="${esc(lesson?.date || '')}" required ${lesson?'readonly':''}></div>
    <div class="field"><label for="ebdTitle">Título</label>
    <input id="ebdTitle" maxlength="160" value="${esc(lesson?.title || '')}" required></div>
    <div class="field"><label for="ebdText">Texto da lição</label>
    <textarea id="ebdText" maxlength="25000" rows="10" required>${esc(lesson?.content || '')}</textarea></div>
    <button class="btn p full" type="submit">Salvar lição</button><p role="status"></p></form>`);
  const form = document.getElementById('ebdForm');
  form.onsubmit = async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    const status = form.querySelector('[role="status"]');
    button.disabled = true;
    status.textContent = 'Salvando…';
    try {
      await ebdApi(group, {date:form.querySelector('#ebdDate').value,
        title:form.querySelector('#ebdTitle').value, content:form.querySelector('#ebdText').value,
        revision:lesson?.revision || ''});
      if (form.isConnected) closeModal();
      if (churchArea === 'ebd' && ebdGroup === group) ebdOpen(group);
      mobileNotice('Lição salva.');
    } catch (error) {
      status.textContent = error.message;
      button.disabled = false;
    }
  };
}


function ebdSearchText(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function ebdPrepareLesson(reader, group, lesson) {
  const panel = document.createElement('details');
  panel.className = 'card ebd-highlight ebd-prepare';
  panel.innerHTML = `<summary>Preparar aula</summary>
    <form>
      <label for="ebd-study-search">Buscar nesta lição</label>
      <input id="ebd-study-search" type="search" maxlength="160" required placeholder="Ex.: Concílio de Jerusalém">
      <button class="btn ghost" type="submit">Buscar</button>
    </form>
    <div aria-live="polite"></div>
    <label for="ebd-study-template">Modelo de preparação</label>
    <select id="ebd-study-template">
      <option value="">Escolha um modelo</option>
      <option value="roteiro">Roteiro de 40 minutos</option>
      <option value="perguntas">Perguntas para a turma</option>
      <option value="dinamica">Planejar uma dinâmica</option>
    </select>
    <label for="ebd-study-notes">Meu planejamento</label>
    <textarea id="ebd-study-notes" rows="7" placeholder="Escreva suas ideias aqui"></textarea>
    <small role="status">Salvo neste aparelho ao digitar.</small>`;
  reader.querySelector('header').after(panel);
  const paragraphs = [...reader.querySelectorAll('article h3, article p')].map(node => ({
    node, text:node.textContent, normalized:ebdSearchText(node.textContent)
  }));
  const search = panel.querySelector('form');
  const results = panel.querySelector('[aria-live]');
  search.onsubmit = event => {
    event.preventDefault();
    const query = ebdSearchText(search.querySelector('input').value.trim());
    const terms = [...new Set((query.match(/[a-z0-9]+/g) || []).filter(word =>
      word.length > 2 && !['como','qual','quais','onde','para','uma','sobre','fala','licao'].includes(word)))];
    results.replaceChildren();
    const matches = query && (terms.length || query.length >= 2) ? paragraphs.map(entry => ({
      ...entry, score: (entry.normalized.includes(query) ? 4 : 0) +
        terms.filter(term => entry.normalized.includes(term)).length
    })).filter(entry => entry.score > 0).sort((a,b) => b.score-a.score).slice(0,5) : [];
    if (!matches.length) results.textContent = 'Nenhum trecho encontrado. Tente uma palavra do tema.';
    for (const {node,text} of matches) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn ghost full';
      button.textContent = text.length > 200 ? text.slice(0,197)+'…' : text;
      button.onclick = () => {
        node.tabIndex = -1;
        node.focus({preventScroll:true});
        node.scrollIntoView({block:'start'});
      };
      results.append(button);
    }
  };
  const templates = {
    roteiro: 'Abertura e pergunta inicial (5 min):\nLeitura bíblica e contexto (10 min):\nDiscussão com a turma (15 min):\nAplicação e encerramento (10 min):',
    perguntas: 'O que acontece no trecho bíblico?\nQual escolha do personagem merece atenção?\nComo essa situação se relaciona com a nossa semana?\nMinha pergunta sobre o tema da lição:',
    dinamica: 'Objetivo ligado à lição:\nMateriais e tempo:\nComo apresentar e conduzir:\nPergunta para fechar a atividade:'
  };
  const select = panel.querySelector('select');
  const notes = panel.querySelector('textarea');
  const status = panel.querySelector('[role=status]');
  const key = JSON.stringify(['ebd-preparation', currentUser.uid, group, lesson.date]);
  try { notes.value = localStorage.getItem(key) || ''; } catch { status.textContent = 'O armazenamento deste aparelho está indisponível.'; }
  const save = () => {
    try {
      localStorage.setItem(key, notes.value);
      status.textContent = 'Planejamento salvo neste aparelho.';
    } catch { status.textContent = 'Não foi possível salvar neste aparelho.'; }
  };
  notes.addEventListener('input',save);
  select.onchange = () => {
    const template = templates[select.value];
    if (!template) return;
    notes.value = notes.value.trim() ? notes.value+'\n\n'+template : template;
    select.value = '';
    save();
    notes.focus();
  };
}


const ebdVisualGuides = {
  "2026-11-01": [
    "O mundo de Paulo",
    "Antes das viagens",
    "Tarso|Jerusalém|Igreja primitiva",
    "Atos 21:39; 22:3",
    "O que a origem e a formação de Paulo ajudam a entender sobre sua história?"
  ],
  "2026-11-08": [
    "De perseguidor a perseguido",
    "Antes e depois",
    "Persegue a igreja|Encontra Jesus|Passa a anunciar Jesus",
    "Atos 9:1–25",
    "Divida uma folha em antes e depois. Que atitudes mudam na história de Paulo?"
  ],
  "2026-11-15": [
    "Os primeiros passos de Paulo",
    "Linha do tempo",
    "Ananias acolhe Saulo|Saulo anuncia Jesus em Damasco|Barnabé o apresenta em Jerusalém",
    "Atos 9:10–28",
    "O que Ananias e Barnabé fizeram para acolher Paulo? Como a turma pode acolher alguém nesta semana?"
  ],
  "2026-11-22": [
    "Primeira viagem missionária",
    "Rota simplificada",
    "Antioquia da Síria|Chipre|Sul da atual Turquia|Retorno a Antioquia",
    "Atos 13–14",
    "Em duplas, escolham uma parada e contem o que aconteceu ali."
  ],
  "2026-11-29": [
    "Primeiro diário de viagem",
    "Diário ilustrado",
    "Partida|Desafios|Retorno e relato",
    "Atos 13–14",
    "Escrevam três linhas de diário imaginando como seria relatar uma etapa da viagem."
  ],
  "2026-12-06": [
    "Concílio de Jerusalém",
    "Como a igreja decidiu",
    "Uma questão surge|A igreja ouve e debate|A decisão é comunicada",
    "Atos 15:1–35",
    "Peça à turma para identificar a pergunta, quem foi ouvido e como a resposta chegou às igrejas."
  ],
  "2026-12-13": [
    "Segunda viagem missionária",
    "Rota simplificada",
    "Antioquia|Trôade|Filipos|Corinto",
    "Atos 15:36–18:22",
    "Por que a passagem de Trôade para a Macedônia muda a rota da viagem?"
  ],
  "2026-12-20": [
    "Segundo diário de viagem",
    "Três cenas",
    "Filipos: oração e prisão|Atenas: diálogo|Corinto: trabalho e ensino",
    "Atos 16–18",
    "Escolham uma cena e contem como Paulo se comunica com as pessoas daquele lugar."
  ],
  "2026-12-27": [
    "Terceira viagem missionária",
    "Rota simplificada",
    "Galácia e Frígia|Éfeso|Macedônia e Grécia|Mileto",
    "Atos 18:23–20:38",
    "Localizem a parada em Éfeso e a despedida em Mileto. O que Paulo deixa para a igreja?"
  ],
  "2027-01-03": [
    "Terceiro diário de viagem",
    "Três momentos",
    "Ensino em Éfeso|Encontro em Trôade|Despedida em Mileto",
    "Atos 19–20",
    "Cada grupo escolhe um momento e escreve uma manchete que descreva o que aconteceu."
  ],
  "2027-01-10": [
    "Prisão e julgamento de Paulo",
    "Linha do tempo",
    "Preso em Jerusalém|Defesas em Cesareia|Apelo a César",
    "Atos 21–26",
    "Compare duas defesas de Paulo. Que parte da sua história ele usa para explicar sua fé?"
  ],
  "2027-01-17": [
    "Amigos e cooperadores",
    "Pessoas e contribuições",
    "Barnabé: acolhimento|Silas: parceria de viagem|Priscila e Áquila: trabalho e ensino",
    "Atos 9:27; 15:40; 18:1–3,24–26",
    "Divida a turma em grupos e peça um exemplo prático de cada tipo de ajuda."
  ],
  "2027-01-24": [
    "A partida e o legado de Paulo",
    "Legado em três partes",
    "Viagens|Cartas|Pessoas preparadas para continuar",
    "Atos 28:30–31; 2 Timóteo 2:2; 4:6–8",
    "Que parte do legado de Paulo aparece na igreja hoje? Dê um exemplo concreto."
  ]
};

function ebdVisualGuide(reader, group, lesson) {
  const guide = group === 'adolescentes' && ebdVisualGuides[lesson.date];
  if (!guide) return;
  const [title, format, points, reference, prompt] = guide;
  const details = document.createElement('details');
  details.className = 'card ebd-highlight ebd-guide';
  const figure = (caption, nodes, note = '') => `<figure><figcaption>${esc(caption)}</figcaption>
    <ol>${nodes.map(node => '<li>'+esc(node)+'</li>').join('')}</ol>
    ${note ? '<small>'+esc(note)+'</small>' : ''}</figure>`;
  details.innerHTML = `<summary>Visuais e atividade</summary><h2>${esc(title)}</h2>
    ${figure(format, points.split('|'))}
    ${lesson.date === '2026-11-15' ? '<figure class="ebd-map"><figcaption>Damasco e Jerusalém</figcaption><a href="/ebd-mapa-damasco-jerusalem.png" target="_blank" rel="noopener"><img src="/ebd-mapa-damasco-jerusalem.png" alt="Mapa do Mediterrâneo oriental. Damasco fica a nordeste de Jerusalém."></a><small>Toque no mapa para ampliar. Litoral simplificado e posições geográficas atuais para localizar as cidades de </small><div class="trip-bible"><b>Leitura bíblica</b>Atos 9:19–28.</div></figure>' : ''}
    <p><strong>Leitura bíblica</strong> ${esc(reference)}</p>
    <p><strong>Para usar em aula</strong> ${esc(prompt)}</p>`;
  reader.querySelector('.ebd-prepare').after(details);
}
