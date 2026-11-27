/* New public address, same existing backend and data. No database bindings or secrets copied. */
const backend='https://ministeriolouvor.pages.dev';
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(request);
 const origin=request.headers.get('Origin');
 if(origin&&origin!==url.origin)return Response.json({error:'Origem não permitida.'},{status:403,headers:{'Cache-Control':'no-store'}});
 if(!['GET','HEAD'].includes(request.method)&&origin!==url.origin)return Response.json({error:'Origem não permitida.'},{status:403,headers:{'Cache-Control':'no-store'}});
 const target=new URL(backend);target.pathname=url.pathname;target.search=url.search;
 const headers=new Headers(request.headers);headers.delete('Host');headers.delete('Cookie');headers.delete('Referer');
 // Only same-origin browser requests reach here. Keep the backend's existing CSRF checks.
 if(origin)headers.set('Origin',backend);
 try{
 const upstream=await fetch(new Request(target,{method:request.method,headers,body:['GET','HEAD'].includes(request.method)?undefined:request.body,duplex:'half',redirect:'manual'}));
 if(upstream.status>=300&&upstream.status<400)return Response.json({error:'O servidor retornou um redirecionamento inesperado.'},{status:502,headers:{'Cache-Control':'no-store'}});
 const responseHeaders=new Headers(upstream.headers);responseHeaders.delete('Set-Cookie');responseHeaders.set('Cache-Control','no-store');responseHeaders.set('X-Content-Type-Options','nosniff');
 return new Response(upstream.body,{status:upstream.status,statusText:upstream.statusText,headers:responseHeaders});
 }catch{return Response.json({error:'Não foi possível conectar ao servidor. Tente novamente.'},{status:503,headers:{'Cache-Control':'no-store'}});}
}};
