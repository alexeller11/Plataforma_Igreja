// Derived PDF text only. The caller must first enforce cellsAccess.
export const CELLS_TEXT_SCHEMA=`CREATE TABLE IF NOT EXISTS cell_texts (
 file_id TEXT PRIMARY KEY, revision INTEGER NOT NULL DEFAULT 0,
 text TEXT, engine TEXT, page_count INTEGER, ocr INTEGER NOT NULL DEFAULT 0,
 updated_at TEXT, updated_by TEXT
)`;
export async function cellsSharedRead(env,id){
 await env.LOUVOR_DB.prepare(CELLS_TEXT_SCHEMA).run();
 return await env.LOUVOR_DB.prepare('SELECT file_id,revision,text,engine,page_count,ocr,updated_at FROM cell_texts WHERE file_id=?').bind(id).first();
}
function publicText(row,editor){return {
 ready:typeof row?.text==='string'&&!!row.text,revision:row?.revision||0,
 text:row?.text||'',engine:row?.engine||'',pageCount:row?.page_count||0,
 ocr:row?.ocr===1,updatedAt:row?.updated_at||null,canReset:editor===true
};}
export async function handleCellsText(request,env,access){
 const out=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
 const url=new URL(request.url),id=url.pathname.slice('/api/celulas/texto/'.length);
 if(!/^[0-9a-f-]{36}$/.test(id))return out({error:'Lição inválida.'},400);
 if(!['GET','PUT','POST'].includes(request.method))return out({error:'Método não permitido.'},405);
 if(request.method!=='GET'&&request.headers.get('Origin')!==url.origin)return out({error:'Origem não permitida.'},403);
 if(request.method==='POST'&&!access.editor)return out({error:'Só o gestor pode refazer o reconhecimento compartilhado.'},403);
 const db=env.LOUVOR_DB,table=await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='cell_files'").first();
 const file=table&&await db.prepare('SELECT id FROM cell_files WHERE id=?').bind(id).first();
 if(!file)return out({error:'Essa lição não está mais disponível.'},404);
 if(request.method==='GET')return out(publicText(await cellsSharedRead(env,id),access.editor));
 if(Number(request.headers.get('Content-Length'))>800000)return out({error:'Texto muito grande.'},413);
 let body;try{const raw=await request.text();if(raw.length>400000)return out({error:'Texto muito grande.'},413);body=JSON.parse(raw);}catch{return out({error:'Dados inválidos.'},400);}
 if(!Number.isSafeInteger(body?.revision)||body.revision<0)return out({error:'Versão inválida. Abra a lição novamente.'},400);
 await db.prepare(CELLS_TEXT_SCHEMA).run();
 const now=new Date().toISOString(),uid=access.actor.sub;
 if(request.method==='POST'){
  if(body.action!=='reset')return out({error:'Ação inválida.'},400);
  const results=await db.batch([
   db.prepare('INSERT INTO cell_texts(file_id,revision) SELECT id,0 FROM cell_files WHERE id=? ON CONFLICT(file_id) DO NOTHING').bind(id),
   db.prepare('UPDATE cell_texts SET revision=revision+1,text=NULL,engine=NULL,page_count=NULL,ocr=0,updated_at=?,updated_by=? WHERE file_id=? AND revision=? AND EXISTS(SELECT 1 FROM cell_files WHERE id=?)').bind(now,uid,id,body.revision,id)
  ]);
  const row=await cellsSharedRead(env,id);
  if(!results[1]?.meta?.changes)return out({error:'A versão mudou. Abra a lição novamente antes de refazer.',...publicText(row,access.editor)},409);
  return out(publicText(row,access.editor));
 }
 if(typeof body.text!=='string'||body.text.length>200000||body.text.replace(/[^\p{L}\p{N}]/gu,'').length<5||!Number.isInteger(body.pageCount)||body.pageCount<1||body.pageCount>80||typeof body.engine!=='string'||body.engine.length>80)return out({error:'Texto reconhecido inválido ou muito grande.'},400);
 const text=body.text.replace(/\u0000/g,'').trim();
 // First complete writer wins for a revision. A reset invalidates in-flight writers.
 await db.prepare(`INSERT INTO cell_texts(file_id,revision,text,engine,page_count,ocr,updated_at,updated_by)
 SELECT id,0,?,?,?,?,?,? FROM cell_files WHERE id=? AND ?=0
 ON CONFLICT(file_id) DO UPDATE SET text=excluded.text,engine=excluded.engine,page_count=excluded.page_count,
 ocr=excluded.ocr,updated_at=excluded.updated_at,updated_by=excluded.updated_by
 WHERE cell_texts.revision=? AND cell_texts.text IS NULL`).bind(text,body.engine,body.pageCount,body.ocr===true?1:0,now,uid,id,body.revision,body.revision).run();
 // After a reset the placeholder already exists; do not rely on the revision=0 insert path.
 await db.prepare(`UPDATE cell_texts SET text=?,engine=?,page_count=?,ocr=?,updated_at=?,updated_by=?
 WHERE file_id=? AND revision=? AND text IS NULL AND EXISTS(SELECT 1 FROM cell_files WHERE id=?)`).bind(text,body.engine,body.pageCount,body.ocr===true?1:0,now,uid,id,body.revision,id).run();
 const row=await cellsSharedRead(env,id);
 if(!row)return out({error:'Essa lição não está mais disponível.'},404);
 if(row.revision!==body.revision)return out({error:'O gestor solicitou um novo reconhecimento. Descarte o resultado antigo e abra a lição novamente.',...publicText(row,access.editor)},409);
 return out(publicText(row,access.editor));
}
