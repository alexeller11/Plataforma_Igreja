/* Shared musical metadata only: no lyrics, member contacts or personal preferences. */
export function repertoireStable(value){
  if(Array.isArray(value))return '['+value.map(repertoireStable).join(',')+']';
  if(value&&typeof value==='object')return '{'+Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>JSON.stringify(k)+':'+repertoireStable(value[k])).join(',')+'}';
  return JSON.stringify(value)??'null';
}
export function repertoireTextHash(value){let a=2166136261,b=5381;const text=String(value||'').replace(/\r\n?/g,'\n');for(let i=0;i<text.length;i++){a=Math.imul(a^text.charCodeAt(i),16777619);b=Math.imul(b,33)^text.charCodeAt(i);}return (a>>>0).toString(16)+':'+(b>>>0).toString(16)+':'+text.length;}
export function repertoireSnapshot(service,songs){
  const map=new Map(songs.map(s=>[s.id,s]));
  return {schema:1,order:[...(service.songIds||[])],songs:[...new Set(service.songIds||[])].map(id=>{const s=map.get(id);return s?{id,title:String(s.title||'Sem título'),artist:String(s.artist||''),key:String(s.key||''),capo:Number(s.capo)||0,sourceCapo:Number(s.sourceCapo)||0,cifra:repertoireTextHash(s.chordpro),bpm:String(s.bpm||''),youtube:String(s.youtube||''),lead:String(service.songLeads?.[id]||''),missing:false}:{id,title:'Música indisponível',missing:true};})};
}
export function repertoireChanges(previous,current){
  if(!previous||previous.schema!==1)return [];
  const before=new Map(previous.songs.map(s=>[s.id,s])),after=new Map(current.songs.map(s=>[s.id,s])),changes=[];
  const add=(song,kind,detail)=>changes.push({songId:song.id,title:song.title,kind,detail});
  for(const song of current.songs){
    const old=before.get(song.id);
    if(!old){add(song,'added','Música adicionada');continue;}
    if(old.missing!==song.missing){add(song,'availability',song.missing?'Música indisponível':'Música disponível novamente');continue;}
    if(song.missing)continue;
    if(old.title!==song.title)add(song,'title','Nome: '+old.title+' → '+song.title);
    if(old.key!==song.key)add(song,'key','Tom: '+(old.key||'não informado')+' → '+(song.key||'não informado'));
    if(old.capo!==song.capo)add(song,'capo','Capotraste: '+(old.capo?'casa '+old.capo:'sem capo')+' → '+(song.capo?'casa '+song.capo:'sem capo'));
    if(old.cifra!==song.cifra||old.sourceCapo!==song.sourceCapo)add(song,'cifra','Cifra atualizada');
    if(old.lead!==song.lead)add(song,'lead','Responsável pela música alterado');
    if(old.bpm!==song.bpm)add(song,'bpm','Andamento: '+(old.bpm||'não informado')+' → '+(song.bpm||'não informado')+' BPM');
    if(old.artist!==song.artist)add(song,'artist','Artista atualizado');
    if(old.youtube!==song.youtube)add(song,'media','Link de referência atualizado');
  }
  for(const song of previous.songs)if(!after.has(song.id))add(song,'removed','Música removida do culto');
  const commonBefore=previous.order.filter(id=>after.has(id)),commonAfter=current.order.filter(id=>before.has(id));
  if(repertoireStable(commonBefore)!==repertoireStable(commonAfter))changes.push({songId:'',title:'Ordem do repertório',kind:'order',detail:'A sequência das músicas foi alterada'});
  return changes;
}
export function repertoireOfflineState(service,songs,groups,saved,shell){
  const ids=service.songIds||[],map=new Map(songs.map(s=>[s.id,s])),missing=ids.filter(id=>!map.get(id)?.chordpro?.trim()),keys=ids.filter(id=>!map.get(id)?.key);
  if(!ids.length)return {ready:false,kind:'empty',message:'A equipe ainda não adicionou músicas.'};
  if(missing.length||keys.length)return {ready:false,kind:'incomplete',message:[missing.length?missing.length+' música(s) sem cifra':'',keys.length?keys.length+' música(s) sem tom':''].filter(Boolean).join(' · ')};
  const collections=['songs','services','groups'];
  if(collections.some(name=>!saved[name]?.durable||!saved[name]?.savedAt))return {ready:false,kind:'download',message:'Guarde cifras e escalas neste aparelho.'};
  const row=(collection,id)=>saved[collection].documents.find(d=>d.id===id&&d.exists!==false),stored=row('services',service.id);
  if(!stored||repertoireStable({...stored.data,id:stored.id})!==repertoireStable(service)||ids.some(id=>{const doc=row('songs',id);return !doc||repertoireStable({...doc.data,id})!==repertoireStable(map.get(id));}))return {ready:false,kind:'stale',message:'A cópia offline precisa ser atualizada.'};
  const groupIds=service.groupIds||[service.groupId];
  if(groupIds.filter(Boolean).some(id=>{const group=groups.find(g=>g.id===id),doc=row('groups',id);return !group||!doc||repertoireStable({...doc.data,id})!==repertoireStable(group);}))return {ready:false,kind:'stale',message:'A escala guardada precisa ser atualizada.'};
  if(!shell)return {ready:false,kind:'shell',message:'Prepare os arquivos do app para usar sem internet.'};
  return {ready:true,kind:'ready',message:ids.length+' cifra(s) e a escala guardadas.',at:Math.min(...collections.map(k=>saved[k].savedAt))};
}
