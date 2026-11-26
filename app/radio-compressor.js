/* Local-only radio MP3 compression. Uses bundled LAME; no audio leaves the device here. */
(function(){
 const MAX=24*1048576;
 window.iebiCompressRadioAudio=async function(file,duration,{signal,onProgress=()=>{}}={}){
  if(file.size>100*1048576)throw Error('Para reduzir no celular, escolha um arquivo de até 100 MB. Divida arquivos maiores.');
  if(duration!==null&&(!Number.isFinite(duration)||duration<=0||duration>1800))throw Error('A redução automática aceita áudios de até 30 minutos. Divida mensagens mais longas em partes.');
  if(!(window.AudioContext||window.webkitAudioContext)||!window.Worker)throw Error('Este navegador não permite reduzir o áudio. Tente pelo Chrome ou Edge atualizado.');
  let context,worker,abortHandler;
  const abort=()=>{if(signal?.aborted)throw new DOMException('Envio cancelado.','AbortError');};
  try{
   abort();const rate=duration===null?16000:duration<=600?32000:duration<=1200?22050:16000;
   onProgress({percent:0,text:'Lendo o áudio no aparelho…'});context=new(window.AudioContext||window.webkitAudioContext)({sampleRate:rate});
   const input=await file.arrayBuffer();abort();const decoded=await context.decodeAudioData(input);abort();
   if(!Number.isFinite(decoded.duration)||decoded.duration>1800||decoded.length<=0)throw Error('Não foi possível reduzir este áudio. Confira a duração e o arquivo MP3.');
   if(decoded.length*decoded.numberOfChannels*4>256*1048576)throw Error('Este áudio exige muita memória para reduzir no celular. Divida em partes menores.');
   const stereo=decoded.numberOfChannels===2&&decoded.duration<=1200,channels=stereo?2:1,kbps=stereo?(decoded.duration<=600?96:64):48;
   let buffers;if(stereo)buffers=[decoded.getChannelData(0).slice().buffer,decoded.getChannelData(1).slice().buffer];else{const mono=new Float32Array(decoded.length);for(let c=0;c<decoded.numberOfChannels;c++){const source=decoded.getChannelData(c);for(let i=0;i<mono.length;i++)mono[i]+=source[i]/decoded.numberOfChannels;}buffers=[mono.buffer];}
   await context.close();context=null;abort();onProgress({percent:5,text:'Preparando o MP3…'});
   const result=await new Promise((resolve,reject)=>{worker=new Worker('/radio-compress-worker.js');abortHandler=()=>{worker.terminate();reject(new DOMException('Envio cancelado.','AbortError'));};signal?.addEventListener('abort',abortHandler,{once:true});if(signal?.aborted)return abortHandler();worker.onerror=()=>reject(Error('Não foi possível reduzir neste aparelho. Tente um arquivo menor.'));worker.onmessage=e=>{if(e.data.error)return reject(Error(e.data.error));if(e.data.progress!==undefined){onProgress({percent:e.data.progress,text:'Reduzindo o MP3… '+e.data.progress+'%'});return;}if(e.data.bytes)resolve(e.data.bytes);};worker.postMessage({buffers,rate:decoded.sampleRate||rate,channels,kbps},buffers);});
   abort();const blob=new Blob([result],{type:'audio/mpeg'});if(blob.size>MAX)throw Error('Mesmo reduzido, o áudio ficou acima de 24 MB. Divida em partes menores.');if(blob.size<128)throw Error('Não foi possível gerar um MP3 válido.');
   return {blob,duration:Math.ceil(decoded.duration),originalSize:file.size,compressedSize:blob.size,channels,kbps};
  }finally{if(context)await context.close().catch(()=>{});if(worker)worker.terminate();if(abortHandler)signal?.removeEventListener('abort',abortHandler);}
 };
})();
