const rows = {
 name:"Nome",age:"Idade",allergies:"Alergias declaradas",communication:"Como se comunicar",
 preferredName:"Como prefere ser chamada",disability:"Pessoa com deficiência",mobility:"Mobilidade",
 medicines:"Medicamentos de uso contínuo",currentTreatment:"Medicamentos do tratamento atual",
 conditions:"Condições relevantes",bloodType:"Tipo sanguíneo declarado · exige confirmação clínica",
 contact:"Contato de emergência fictício",contactPhone:"Telefone fictício"
};
const headers={"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"};
export async function temporary(req:Request,kv:KVNamespace){
 const u=new URL(req.url);
  if(req.method!=="POST" || req.headers.get("Origin")!==u.origin || !req.headers.get("Content-Type")?.startsWith("application/json"))return new Response(null,{status:403});
  if(Number(req.headers.get("Content-Length")||0)>32000)return new Response(null,{status:413});
  const raw=await req.text();if(raw.length>16000)return new Response(null,{status:413});
  let input;try{input=JSON.parse(raw)}catch{return new Response(null,{status:400})}
  if(!input || input.fictional!==true || !input.name?.trim?.())return new Response(null,{status:400});
  const data:Record<string,string>={};for(const k of Object.keys(rows)){if(typeof input[k]!=="string"||input[k].length>500)return new Response(null,{status:400});data[k]=input[k].trim()}
  const id=crypto.randomUUID(),expires=Date.now()+3600000;
  await kv.put(id,JSON.stringify({data,expires}),{expirationTtl:3600});
  return Response.json({path:"/temporaria/"+id,expires},{status:201,headers});
}
