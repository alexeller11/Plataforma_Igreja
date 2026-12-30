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
    const upcoming = lessons.filter(lesson => lesson.date >= today).sort((a,b) => a.date.localeCompare(b.date));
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
        const card = add(isMine(teacher) ? 'Sua próxima aula' : 'Próxima aula', [next], () => 'Abrir lição');
        const info = document.createElement('p');
        info.textContent = fmtDate(next.date).full+' · '+next.title+' · '+(isMine(teacher) ? 'Você dá esta aula' : ebdTeacherLabel(teacher));
        card.querySelector('button').before(info);
      }
      if (myTeacherName && schedule) {
        const mine = upcoming.filter(lesson => lesson !== next && !lesson.given && isMine(assigned.get(lesson.date)));
        if (!mine.length && next && isMine(assigned.get(next.date))) return;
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
    <h2>1. O que aconteceu na aula passada?</h2>
    <p>No Concílio de Jerusalém, a igreja discutiu se quem não era judeu precisava seguir um costume judaico, a circuncisão, para ser salvo. Pedro lembrou que todos dependem da graça de Jesus. Uma carta levou essa notícia aos irmãos de Antioquia, que a receberam com alegria.</p>
    <p>Agora Paulo quer saber como estão as pessoas que conheceram Jesus na primeira viagem. É assim que começa a segunda.</p>
    <nav><button type="button" data-jump=".ebd-recap">Ver resumo da Lição 06</button></nav>
    <h2>2. Leia a Bíblia</h2>
    <div class="trip-bible"><b>Leitura principal</b>Atos 15.36–41 · A escolha da equipe<br>Atos 16.6–10 · A mudança de rota</div>
    <div class="trip-bible"><b>Para conhecer Lídia</b>Atos 16.11–15 · O encontro em Filipos</div>
    <h2>3. Entenda a história</h2>
    <p>Imagine voltar a uma cidade onde você fez amigos. Antes de chegar, já quer saber quem continua por lá, quem está passando por dificuldades e quem precisa de ajuda. Era com esse cuidado que Paulo propunha a Barnabé visitar as igrejas. Os dois já tinham viajado juntos e conheciam aquelas pessoas.</p>
    <p>Antes de sair, porém, os amigos discordaram sobre quem levar. Barnabé queria convidar João Marcos. Paulo se lembrava de que, na primeira viagem, Marcos tinha deixado a equipe em Perge e voltado para Jerusalém. Atos 13.13 conta que ele saiu, mas não explica o motivo.</p>
    <p>O desacordo foi tão forte que os dois seguiram por caminhos diferentes. Barnabé embarcou com Marcos para Chipre. Paulo escolheu Silas e viajou pela Síria e pela Cilícia, fortalecendo as igrejas. Anos depois, Paulo pediu que Marcos fosse ajudá-lo, pois o considerava útil para o ministério. Vale ler 2 Timóteo 4.11 para ver como a história de Marcos continuou.</p>
    <p>Em Listra, um jovem discípulo chamado Timóteo se juntou a Paulo e Silas. Por onde passavam, eles comunicavam as decisões tomadas em Jerusalém. Aquela discussão que estudamos na aula passada tinha uma consequência prática. Os novos cristãos podiam saber que pertenciam à igreja de Jesus.</p>
    <p>Então vieram duas mudanças de caminho. Primeiro, o Espírito Santo impediu a equipe de pregar naquele momento na Ásia, uma província romana. Depois, quando tentaram entrar na Bitínia, o Espírito de Jesus também não permitiu. Eles seguiram até Trôade, uma cidade portuária.</p>
    <p>Naquela noite, Paulo teve uma visão. Um homem da Macedônia pedia que atravessassem o mar para ajudá-los. Repare em um detalhe de Atos 16.9–10. <b>Paulo teve a visão e os companheiros entenderam juntos que Deus os chamava para anunciar o evangelho na Macedônia.</b> Eles procuraram partir logo.</p>
    <p>Do outro lado do mar, chegaram a Filipos. Quem você esperaria encontrar depois de ouvir o pedido daquele homem? Lucas começa contando sobre um grupo de mulheres que se reunia para orar perto de um rio. Os missionários se sentaram e conversaram com elas.</p>
    <p>Uma das mulheres era Lídia, comerciante de tecidos de púrpura. Enquanto ela ouvia Paulo, o Senhor abriu seu coração para receber a mensagem. Lídia e as pessoas de sua casa foram batizadas. Em seguida, ela insistiu para que os missionários se hospedassem em sua casa. <b>Quem atravessou o mar para ajudar também recebeu ajuda.</b></p>
    <p>A viagem continuou por Tessalônica e Bereia. Em Bereia, os ouvintes conferiam nas Escrituras o que Paulo ensinava. Em Atenas, ele usou um altar que os moradores conheciam para falar do Criador e da ressurreição. Em Corinto, trabalhou fazendo tendas com Áquila e Priscila e ficou um ano e meio ensinando. Na volta, passou por Éfeso e Cesareia antes de retornar a Antioquia.</p>
    <p>Há uma diferença importante entre Trôade e Corinto. Em Trôade, a equipe entendeu que devia partir. Em Corinto, mesmo enfrentando oposição, Paulo recebeu coragem para ficar. Atos 18.9–11 ajuda a explicar por que uma dificuldade, sozinha, não basta para decidir se devemos desistir.</p>
    <p class="trip-ask"><b>Ideia central.</b> O caminho de Paulo mudou, mas ele continuou anunciando Jesus e cuidando das pessoas.</p>
    <nav><button type="button" data-jump=".trip-tabs" data-next="tab-teach">Continuar em Dar a aula →</button></nav></div>
    <div role="tabpanel" tabindex="0" id="panel-teach" aria-labelledby="tab-teach" hidden>
    <h2 class="trip-plan">4. Como ensinar aos adolescentes</h2>
    <p class="trip-say"><b>Comece com uma pergunta</b>“Você chega pela primeira vez a uma turma. Todo mundo dá boas-vindas. No domingo seguinte, você falta. Na segunda-feira, alguém lembra seu nome e pergunta como você está. Qual desses dois momentos faria você sentir que faz parte do grupo? Por quê?”</p>
    <p>Talvez alguém prefira a recepção do primeiro dia. Outro pode dizer que só acreditou que sentiram sua falta quando recebeu a mensagem. As duas experiências ajudam a entender por que Paulo decidiu viajar de novo.</p>
    <nav aria-label="Atalhos para dar a aula"><button type="button" data-jump=".trip-debate">Perguntas da turma</button><button type="button" data-jump=".trip-game">Ir à dinâmica</button></nav>
    <h3>Por que voltar aonde já tinham pregado?</h3>
    <div class="trip-bible"><b>Leia com a turma</b>Atos 15.30–31 e 15.36</div>
    <p>No domingo passado, vimos que alguns ensinavam que os cristãos de outros povos precisavam ser circuncidados para receber a salvação. Imaginem a dúvida de quem já tinha ouvido falar de Jesus, crido nele e, de repente, escutava que ainda faltava alguma coisa.</p>
    <p>No Concílio de Jerusalém, Pedro lembrou que tanto os judeus como os outros povos dependiam da graça de Jesus. A igreja enviou uma carta. Os irmãos de Antioquia se alegraram quando ouviram a mensagem. Agora Paulo quer saber como estão os irmãos das cidades que ele e Barnabé visitaram na primeira viagem.</p>
    <p class="trip-say"><b>Pergunte</b>“Se Paulo escrevesse hoje no nosso grupo ‘Vamos voltar lá para ver como eles estão’, o que ele poderia descobrir nessa visita que não descobriria só mandando outra carta?”</p>
    <p class="trip-ask"><b>Uma resposta possível.</b> Alguém poderia estar com vergonha de dizer que ainda tinha dúvidas. Outra pessoa talvez precisasse de companhia. Estar perto dá oportunidade para ouvir. Esses são exemplos do que poderia acontecer numa visita.</p>
    <h3>Um amigo merece outra chance?</h3>
    <div class="trip-bible"><b>Compare os relatos</b>Atos 13.13 e 15.37–41</div>
    <p>Na primeira viagem, João Marcos acompanhava a equipe. Quando chegaram a Perge, ele voltou para Jerusalém. Agora Barnabé quer levá-lo outra vez. Paulo se lembra de que Marcos saiu antes do fim do trabalho e discorda. A discussão fica tão séria que os dois amigos acabam viajando separados.</p>
    <p>Antes de perguntar quem tinha razão, pensem no que está em jogo. Quando alguém sai de um grupo, os outros precisam assumir o que ficou por fazer. Ao mesmo tempo, se ninguém der outra oportunidade a essa pessoa, como ela poderá mostrar que mudou?</p>
    <p class="trip-say"><b>Traga o dilema para a escola</b>“Um colega não entregou a parte dele no último trabalho. Agora quer entrar no grupo de novo. Um amigo diz ‘Pode deixar comigo, vou ajudá-lo’. Outro diz ‘Eu virei a noite terminando a parte dele’. O que vocês responderiam a cada um?”</p>
    <p class="trip-ask"><b>Se todos escolherem o mesmo lado,</b> pergunte o que diriam ao outro colega. Uma saída seria ouvir o que aconteceu, combinar uma tarefa e marcar uma data para conferir o andamento antes da entrega.</p>
    <p>Voltem ao texto. Lucas informa que Marcos foi embora. Quem disse que ele teve medo, ficou com saudade ou perdeu o interesse? Nenhum dos versículos explica o motivo. É fácil preencher o silêncio da história com a nossa opinião. Às vezes fazemos isso com um colega que falta à igreja.</p>
    <div class="trip-bible"><b>Descubram como essa história continuou</b>2 Timóteo 4.11</div>
    <p>Na segunda viagem, Barnabé embarcou com Marcos para Chipre. Paulo seguiu com Silas pela Síria e pela Cilícia. Anos depois, o próprio Paulo pediu que trouxessem Marcos, porque ele lhe era útil no ministério. Não sabemos como se acertaram. Sabemos que o episódio de Perge não foi a última palavra sobre Marcos.</p>
    <h3>Quando o caminho muda duas vezes</h3>
    <div class="trip-bible"><b>Leia até a chegada ao porto</b>Atos 16.1–5 e 16.6–8</div>
    <p>Em Listra, os irmãos falam bem de um jovem discípulo chamado Timóteo. Paulo o chama para viajar com eles. Enquanto visitam as igrejas e entregam as decisões tomadas em Jerusalém, Timóteo pode aprender acompanhando gente mais experiente. Quem aqui já aprendeu uma tarefa da igreja ajudando alguém a fazê-la?</p>
    <p>Talvez alguém repare que Paulo circuncidou Timóteo logo depois de a igreja discutir essa questão. Timóteo tinha mãe judia e pai grego. Atos 16.3 menciona os judeus daquela região como motivo da decisão. O próprio grupo continuou entregando as decisões do concílio. Uma escolha feita para facilitar o contato com aquelas pessoas é diferente de exigir isso de todos para que sejam salvos.</p>
    <p>Agora imaginem que estão viajando com eles. Querem anunciar Jesus na Ásia, nome de uma província romana naquela época. O Espírito Santo os impede. Tentam seguir para a Bitínia. Outra vez o Espírito não permite. Eles continuam andando até Trôade, uma cidade à beira do mar.</p>
    <p class="trip-say"><b>Pare no versículo 8</b>“Se a leitura acabasse aqui, vocês já saberiam aonde a equipe deveria ir? O que sabemos até agora?”</p>
    <p class="trip-ask"><b>Resposta.</b> Sabemos quais caminhos foram impedidos e que chegaram a Trôade. O destino seguinte ainda não foi revelado. Lucas também não explica como o Espírito os impediu.</p>
    <div class="trip-bible"><b>Agora leia o pedido de ajuda</b>Atos 16.9–10</div>
    <p>Durante a noite, Paulo tem uma visão. Um homem da Macedônia pede que atravessem o mar para ajudá-los. No versículo 9, procurem quem teve a visão. No 10, procurem quem decidiu partir. A visão foi de Paulo. A conclusão foi da equipe. Eles entenderam que Deus os chamava a anunciar o evangelho na Macedônia.</p>
    <p>Para guardar os lugares, imaginem uma travessia. Trôade é o porto de partida. Macedônia é a região do outro lado do mar. Filipos é uma cidade dessa região. Agora vem a surpresa. Quem vocês imaginam que a equipe vai encontrar primeiro?</p>
    <h3>À beira do rio, uma conversa</h3>
    <div class="trip-bible"><b>Leia procurando quem fala e quem ouve</b>Atos 16.11–15</div>
    <p>Na visão, quem pediu ajuda foi um homem. Em Filipos, Lucas destaca um encontro com mulheres. No sábado, os viajantes saem da cidade, vão até um rio e se sentam para conversar com elas. Entre as ouvintes está Lídia, comerciante de tecidos de púrpura.</p>
    <p>Há três ações nessa cena que vale a pena distinguir. Paulo anuncia a mensagem. O Senhor abre o coração de Lídia para acolher o que ele diz. Lídia e os de sua casa são batizados, e ela insiste para que os visitantes fiquem hospedados em sua casa.</p>
    <p class="trip-say"><b>Pergunte</b>“Se alguém dissesse que só Paulo tinha algo a oferecer naquela conversa, que parte da história de Lídia vocês usariam para responder?”</p>
    <p class="trip-ask"><b>Resposta.</b> Lídia ofereceu a própria casa. A equipe atravessou o mar para ajudar e acabou dependendo da hospitalidade de alguém que tinha acabado de conhecer.</p>
    <p>Pensem em quem chegou há pouco à nossa turma. Se a gente sempre decide por essa pessoa, pode demorar a descobrir o que ela gosta de fazer. Que tal perguntar se ela gostaria de escolher a próxima música, ler um trecho ou simplesmente ficar ouvindo até se sentir à vontade?</p>
    <h3>Uma porta se abre na prisão</h3>
    <div class="trip-bible"><b>Leia a primeira parte e pare no terremoto</b>Atos 16.16–24 e 16.25–26</div>
    <p>Paulo e Silas ainda estão em Filipos. Uma jovem escravizada dava lucro aos seus senhores por meio de adivinhações. Paulo ordenou em nome de Jesus que o espírito saísse dela. Os homens perceberam que tinham perdido uma fonte de renda. Arrastaram Paulo e Silas até as autoridades.</p>
    <p>Comparem os versículos 19 e 20. O que deixou aqueles homens indignados? E qual foi a acusação que apresentaram em público? A perda de dinheiro aparece como motivo da reação. Diante das autoridades, falaram de perturbação da cidade e de costumes. A turma consegue perceber a diferença entre o interesse deles e a justificativa pública?</p>
    <p>Paulo e Silas são açoitados e presos. O carcereiro recebe ordem de vigiá-los com cuidado. Ele os coloca na parte mais interna da prisão e prende os pés deles no tronco. Por volta da meia-noite, os dois oram e cantam. Os outros presos ouvem. Então a terra treme, as portas se abrem e as correntes se soltam.</p>
    <p class="trip-say"><b>Interrompa a história aqui</b>“Se fosse o fim de um episódio, qual seria a primeira cena do próximo? Imaginem duas possibilidades. O que acontece se eles saírem? E se ficarem?”</p>
    <p>Se todos imaginarem a fuga, lembre a ordem que o carcereiro recebeu. Ele agora acorda, vê as portas abertas e acredita que os presos escaparam. Como a situação parece do ponto de vista dele?</p>
    <div class="trip-bible"><b>Descubram o que Paulo fez</b>Atos 16.27–34 e 16.40</div>
    <p>Em desespero, o carcereiro está prestes a tirar a própria vida. Paulo grita para que ele não se machuque e avisa que todos estão ali. O homem pede luz, entra e leva Paulo e Silas para fora. Sua pergunta muda o rumo da noite. Ele quer saber o que precisa fazer para ser salvo.</p>
    <p>Paulo e Silas apontam para a fé no Senhor Jesus. Em seguida, anunciam a Palavra a ele e às pessoas da casa. O homem lava as feridas dos dois. Ele e os seus são batizados, e a família recebe os missionários para uma refeição.</p>
    <p class="trip-say"><b>Peça que comparem o começo e o fim da noite</b>“No versículo 24, o que o carcereiro fez com os pés dos presos? No versículo 33, o que fez pelas feridas deles?”</p>
    <p class="trip-ask"><b>Resposta.</b> Primeiro, prendeu os pés deles no tronco. Depois, lavou suas feridas. A mudança aparece em algo que a turma consegue imaginar. As mesmas mãos que os prenderam agora cuidam deles.</p>
    <p>Voltem à pergunta da aula anterior sobre a salvação. A resposta dada ao carcereiro aponta para Jesus. O cuidado com os feridos vem depois. Pergunte o que se perderia na história se a aula terminasse no terremoto. A turma perderia justamente a conversa e a transformação daquela família.</p>
    <p>Quando saíram da prisão, Paulo e Silas voltaram à casa de Lídia. Ali encontraram os irmãos e os encorajaram antes de partir. Lembram como a viagem começou? Paulo queria visitar os irmãos e saber como estavam. Mesmo depois de uma noite tão difícil, ele ainda se preocupou em animar outras pessoas.</p>
    <h3>O que fazer quando alguém discorda?</h3>
    <div class="trip-bible"><b>Compare duas cidades</b>Atos 17.10–12 e 17.22–23, 30–34</div>
    <p>Depois de Filipos, a equipe passou por Tessalônica. Alguns acolheram a mensagem, outros se opuseram, e os irmãos enviaram Paulo e Silas de noite para Bereia. Ali, as pessoas ouviram com interesse e foram conferir nas Escrituras se o ensino fazia sentido. A disposição de ouvir e a vontade de verificar aparecem juntas.</p>
    <p>Em Atenas, Paulo observou os altares da cidade. Um deles era dedicado a um deus desconhecido. Ele usou algo familiar aos moradores para começar a falar do Deus que criou o mundo. Quando falou de ressurreição, houve reações diferentes. Alguns zombaram, outros quiseram ouvir de novo e alguns creram.</p>
    <p class="trip-say"><b>Imagine uma conversa na escola</b>“Você conta que foi à igreja. Um colega ri, outro pergunta o que você aprendeu e um terceiro diz que talvez vá com você. Vocês dariam a mesma resposta aos três?”</p>
    <p class="trip-ask"><b>Exemplos.</b> Diante da provocação, você pode encerrar a conversa com respeito. A quem perguntou, pode contar a história que mais chamou sua atenção. A quem demonstrou vontade de ir, pode oferecer companhia. Pergunte qual dessas conversas seria mais difícil para a turma.</p>
    <h3>Em Corinto, a orientação foi ficar</h3>
    <div class="trip-bible"><b>Leia o encorajamento de Deus a Paulo</b>Atos 18.1–4 e 18.9–11</div>
    <p>Em Corinto, Paulo encontrou Áquila e Priscila. Os três faziam tendas, por isso ele ficou com eles e trabalhou ao lado do casal. Aos sábados, conversava na sinagoga. Quando enfrentou oposição, o Senhor o encorajou a continuar falando. Paulo permaneceu ali um ano e meio ensinando. Mais tarde, passou por Éfeso e Cesareia e voltou a Antioquia.</p>
    <p>Comparem o que aconteceu perto da Bitínia com essa experiência em Corinto. Em uma ocasião, seguir naquela direção não era o que Deus queria. Na outra, Paulo precisava de coragem para permanecer. Se alguém disser que toda dificuldade é sinal de que deve desistir, qual das duas histórias pode ajudá-lo a pensar melhor?</p>
    <p class="trip-ask"><b>Corinto.</b> A oposição existia e, mesmo assim, Paulo recebeu orientação para continuar. Antes de aconselhar alguém a parar ou insistir, vale escutar o que aconteceu, orar e procurar orientação na Palavra.</p>
    <h2 class="trip-debate" tabindex="-1">5. Perguntas para conversar</h2>
    <p>Escolha as situações que mais se aproximam da vida da turma. As respostas em verde são sugestões para quando a conversa precisar de ajuda.</p>
    <p><b>“Meu amigo foi à igreja uma vez e sumiu. Será que ele não gostou?”</b></p>
    <p class="trip-ask">Pode haver muitos motivos. Lembrem que não sabemos por que Marcos saiu. Uma mensagem como “Gostei de te ver domingo. Como você está?” dá espaço para o amigo responder sem se sentir cobrado.</p>
    <p><b>“Se eu perdoei alguém, preciso confiar nele do mesmo jeito amanhã?”</b></p>
    <p class="trip-ask">A confiança pode ser reconstruída aos poucos. No exemplo do trabalho escolar, é possível dar outra oportunidade e combinar responsabilidades claras. A história de Marcos mostra que uma falha passada não precisa encerrar a contribuição de alguém.</p>
    <p><b>“E se eu nunca tiver uma visão como a de Paulo?”</b></p>
    <p class="trip-ask">Atos conta o que aconteceu naquela viagem. Não exige que toda decisão comece com uma visão. Você pode orar, comparar suas escolhas com o ensino de Jesus e conversar com alguém maduro. Se um colega está sozinho hoje, já existe uma oportunidade de demonstrar amor.</p>
    <p><b>“Eu convidei uma pessoa e ela disse que não. Fiz alguma coisa errada?”</b></p>
    <p class="trip-ask">Em Atenas, as respostas foram diferentes diante da mesma mensagem. Você pode respeitar a decisão e continuar sendo amigo. Como mostraria a essa pessoa que a amizade continua mesmo que ela nunca aceite o convite?</p>
    <p><b>“Recebi um vídeo dizendo que, se eu tiver fé, nada ruim vai acontecer. Como conferir isso?”</b></p>
    <p class="trip-ask">Façam como os bereanos. Voltem a Atos 16.22–25 e procurem uma dificuldade enfrentada por Paulo e Silas e uma atitude de fé no mesmo trecho. Eles estavam feridos e presos enquanto oravam e cantavam.</p>
    <section class="trip-game" aria-labelledby="trip-game-title">
    <h2 id="trip-game-title">6. Dinâmica · Complete a história</h2>
    <p>Todos ficam sentados. Você começa cada frase e a turma completa em voz alta. As respostas estão em negrito para você conferir.</p>
    <p>“Paulo queria visitar…” <b>os irmãos das igrejas.</b></p>
    <p>“O companheiro que saiu com Paulo foi…” <b>Silas.</b></p>
    <p>“Na visão, um homem pediu ajuda lá na…” <b>Macedônia.</b></p>
    <p>“À beira do rio, quem ouviu Paulo e depois ofereceu hospedagem foi…” <b>Lídia.</b></p>
    <div class="trip-bible"><b>Se a turma travar na terceira frase</b>Releia Atos 16.9–10.</div>
    <p class="trip-say"><b>Termine juntos</b>“O caminho mudou, mas a missão continuou. Qual era a missão?”</p>
    <p class="trip-ask">Anunciar Jesus e cuidar das pessoas. Aceite as respostas que expressem essa ideia com outras palavras.</p></section>
    <h2>7. Conclusão e oração</h2>
    <p><b>Antes da oração,</b> peça que cada um pense em uma pessoa da história. Marcos recebeu outra oportunidade. Lídia abriu a casa. O carcereiro lavou feridas. Qual dessas atitudes caberia na escola ou em casa nesta semana?</p>
    <p>Paulo começou a viagem pensando em amigos que já conhecia. No caminho, encontrou pessoas que nunca tinha visto. Quem você pode procurar nesta semana?</p>
    <p class="trip-say"><b>Oração</b>“Senhor, ajuda a gente a perceber quem precisa de companhia. Dá-nos sabedoria para mudar de planos quando for preciso e coragem para continuar quando for difícil. Que alguém conheça o teu amor pelo jeito como tratamos as pessoas. Em nome de Jesus, amém.”</p>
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
    if (button.dataset.next) guide.querySelector('#' + button.dataset.next).click();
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
    const returnTo = opener.classList.contains('featured-copy') ? page.querySelector('.design-next-lesson button') : opener;
    returnTo?.focus({preventScroll:true});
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
      ...(item.querySelector('.ebd-trip') ? ['trip-tabs-v3'] : [])]);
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
