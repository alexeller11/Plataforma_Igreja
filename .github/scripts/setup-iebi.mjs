const {CLOUDFLARE_API_TOKEN:token,CLOUDFLARE_ACCOUNT_ID:account}=process.env;
if(!token||!account)throw Error('Credencial existente indisponível.');
const root=`https://api.cloudflare.com/client/v4/accounts/${account}/pages/projects`;
async function api(url,method='GET',body){const response=await fetch(url,{method,headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});const result=await response.json();if(!result.success){if(method==='GET'&&response.status===404)return null;throw Error('Cloudflare recusou a operação: '+JSON.stringify((result.errors||[]).map(e=>({code:e.code,message:e.message}))));}return result.result;}
const exists=await api(root+'/iebi');
if(exists){console.log('O projeto iebi já existe nesta conta. Nenhuma alteração foi aplicada.');process.exit(0);}
const project=await api(root,'POST',{name:'iebi',production_branch:'main'});
if(project.name!=='iebi'||project.subdomain!=='iebi.pages.dev')throw Error('Endereço retornado diferente do solicitado.');
console.log('Reservado iebi.pages.dev. Nenhum banco, plano, segredo ou projeto existente foi alterado.');
