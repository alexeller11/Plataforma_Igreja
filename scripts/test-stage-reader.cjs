const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('app/index.html','utf8');
const context={renderCifra:(text,steps,columns)=>({text,steps,columns}),isSectionText:line=>/^(?:Intro|Refrão|Ponte|Final)$/i.test(line.trim())};
vm.createContext(context);
vm.runInContext(html.slice(html.indexOf('function cifraFlags('),html.indexOf('function cifraHighlighter(')),context);
vm.runInContext(html.slice(html.indexOf('const SHARP ='),html.indexOf('const CHORD_BASE_SHAPES=')),context);
vm.runInContext(html.slice(html.indexOf('const CHORD_TOKEN='),html.indexOf('function mergeChordLyric(')),context);
vm.runInContext(html.slice(html.indexOf('function splitCifraIntoColumnText('),html.indexOf('function renderCifraTwoColumns(')),context);
const raw='Tom: D (capo 2 casa)\n\n[Intro] C  G/B  Am7\n     C         G\nUma letra de teste\n\n{Refrão}\n  F       C\nOutra linha da canção';
const song={key:'D',sourceCapo:2,capo:2,chordpro:raw};
let shown=context.renderSongCifra(song,0,2,true);
assert(!shown.text.includes('Tom: D'));assert(shown.text.startsWith('[Intro] C'));assert(shown.text.includes('     C         G'));assert.equal(shown.steps,0);assert.equal(shown.columns,true);assert.equal(song.chordpro,raw,'rendering never changes the saved original');
assert.equal(context.renderSongCifra(song,0,0).steps,2,'removing capo transposes shapes while keeping sounding key');
assert.equal(context.renderSongCifra(song,-2,2).steps,-2,'key shift and capo compose independently');
assert.equal(context.capoSoundKey(song,0),'D');assert.equal(context.capoPlayKey(song,0,2),'C');assert(context.capoInfoText(song,0,2).includes('Acordes em C'));
assert(context.cifraDisplayText('Tom: A\n{key: A}\n{capo: 3}\nCapotraste: casa 3\n  A\nToda a terra').startsWith('  A'));
assert.equal(context.cifraDisplayText('Tom da minha voz\n[A]Minha letra\nCapo é só uma palavra'), 'Tom da minha voz\n[A]Minha letra\nCapo é só uma palavra');
const split=context.splitCifraIntoColumnText('     C\nPrimeira linha\n  G/B\nSegunda linha\n\n{Refrão}\n  F\nTerceira linha\n  C\nQuarta linha');
assert(split[0].startsWith('     C'),'first chord indentation is retained');assert(split[1].startsWith('{Refrão}'),'balanced section boundary starts the next column');
for(const part of split)assert(!/(?:^|\n)\s*(?:C|G\/B|F)\s*$/.test(part),'a chord line is not detached from its lyric at the column boundary');
const source=fs.readFileSync('app/stage-reader.js','utf8');
vm.runInContext(source.slice(0,source.indexOf('function readerCurrent(')),context);
assert.equal(context.readerToneModel(song,0,2).personal,false);assert.equal(context.readerToneModel(song,0,0).personal,true);assert.equal(context.readerToneModel(song,1,2).sound,'D#');
const root={dataset:{reading:'whole'}},cifra={innerHTML:''};let preferences={columns:true,font:24};
Object.assign(context,{document:{getElementById:id=>id==='perf'?root:cifra},readerCurrent:()=>({song,steps:0,capo:2}),mobileReading:()=>preferences,mobileSaveReading:(id,patch)=>preferences={...preferences,...patch},readerUpdate(){},applyFitLayout(){},perfColumnsOn:true,perfFitOrigSize:24});
vm.runInContext(source.slice(source.indexOf('function readerSetMode('),source.indexOf('function readerOpenSettings(')),context);
context.readerSetMode('perf','large');assert.equal(context.perfColumnsOn,false);assert.equal(preferences.wholeColumns,true);assert.equal(root.dataset.reading,'large');
context.readerSetMode('perf','whole');assert.equal(context.perfColumnsOn,true,'the complete two-column choice survives larger reading');assert.equal(preferences.largeColumns,false);assert.equal(root.dataset.reading,'whole');
assert(html.includes('/stage-reader.css')&&html.includes('/stage-reader.js'));
assert(html.indexOf('/stage-reader.js')>html.indexOf('/design-refresh.js'));
const stageOpen=html.slice(html.indexOf('function openApresMode('),html.indexOf('function apresMeasureTop('));assert(!stageOpen.includes('touchstart'));assert(!html.includes('function apresTouchEnd('));assert(!html.includes('apresSwipeAllowed'));assert(html.includes("apresNav(1);apresWakeControls()"),'keyboard and pedal navigation retained');
const sw=fs.readFileSync('app/sw.js','utf8');assert(sw.includes('/stage-reader.css')&&sw.includes('/stage-reader.js'));
console.log('PASS: source metadata separated from displayed chords, unchanged originals and indentation, independent sounding/shape keys and capo, personal/default labels, section boundaries and paired chord/lyric lines, separate whole/large column preferences, offline reader assets.');

// Exercise the real chord renderer after the layout tests above.
context.esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
context.jsArg=JSON.stringify;
vm.runInContext(html.slice(html.indexOf('function renderChordText('),html.indexOf('function showChordPopover(')),context);
vm.runInContext(html.slice(html.indexOf('function renderCifra(cp'),html.indexOf('const CHORD_TOKEN=')),context);
const sheet='Tom: C\n\n[Intro] C   G\nRepetida\n\n[Refrão]\n[C]Repetida [G]aqui';
const from=sheet.lastIndexOf('Repetida');
for(const columns of [false,true]){
  const data={chordpro:sheet,highlights:[[from,from+8]]};
  const markup=context.renderSongCifra(data,1,0,columns);
  assert.equal(markup.match(/<mark /g)?.length,1);
  assert(markup.includes('<mark class="cifra-mark">Repetida</mark>'));
  assert.equal(markup.replace(/<\/?mark[^>]*>/g,''),context.renderSongCifra({chordpro:sheet},1,0,columns));
}
const moved=context.cifraRetuneMarks('C G\nTexto','C# G#\nTexto',[[4,9]]);
assert.equal(JSON.stringify(moved),'[[6,11]]');
assert(!context.renderSongCifra({chordpro:'<script>teste',highlights:[[0,8]]}).includes('<script>'));
const mixed=[[0,2],[2,4,2],[4,6,6]];
assert.equal(JSON.stringify(context.cifraRanges(context.cifraFlags('abcdef',mixed))),JSON.stringify(mixed));
assert.equal(JSON.stringify(context.cifraRetuneMarks('C G\nTexto','C# G#\nTexto',[[0,1,4],[4,9,5]])),'[[0,2,4],[6,11,5]]');
for(const columns of [true,false]){
 const colored=context.renderSongCifra({chordpro:sheet,highlights:[[from,from+3,3],[from+3,from+8,6]]},1,0,columns);
 assert(colored.includes('data-color="3">Rep</mark>'));
 assert(colored.includes('data-color="6">etida</mark>'));
}
