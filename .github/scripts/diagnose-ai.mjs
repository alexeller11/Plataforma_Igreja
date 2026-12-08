// Private, read-only diagnostic. Never log credentials or complete provider responses.
const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+process.env.CF_ACCOUNT+'/pages/projects/ministeriolouvor',{headers:{Authorization:'Bearer '+process.env.CF_TOKEN},signal:AbortSignal.timeout(10000)});
if(!r.ok)throw Error('Cloudflare configuration HTTP '+r.status);
const project=await r.json(),env=project.result?.deployment_configs?.production?.env_vars||{};
console.log('AI bindings:',Object.entries(env).filter(([k])=>k.startsWith('GEMINI')).map(([name,v])=>({name,type:v.type,readable:!!v.value})));
const key=env.GEMINI_API_KEY?.value;
if(!key){console.log('Credential is private to runtime. No values exported.');process.exit(0);}
let token='';const models=[];for(let page=0;page<3;page++){
 const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000'+(token?'&pageToken='+encodeURIComponent(token):''),{headers:{'x-goog-api-key':key},signal:AbortSignal.timeout(10000)});
 const data=await response.json();console.log('Provider models HTTP:',response.status);
 if(!response.ok){console.log('Provider error code:',data.error?.status);process.exitCode=1;break;}
 models.push(...(data.models||[]).filter(m=>m.supportedGenerationMethods?.includes('generateContent')).map(m=>m.name));token=data.nextPageToken;if(!token)break;
}
console.log('Available text model IDs:',models);
