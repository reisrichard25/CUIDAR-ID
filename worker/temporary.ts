import { groupAuthorized, type GroupEnv } from "./group";

const rows = {
 name:"Nome",age:"Idade",allergies:"Alergias declaradas",communication:"Como se comunicar",
 preferredName:"Como prefere ser chamada",disability:"Pessoa com deficiência",mobility:"Mobilidade",
 medicines:"Medicamentos de uso contínuo",currentTreatment:"Medicamentos do tratamento atual",
 conditions:"Condições relevantes",bloodType:"Tipo sanguíneo declarado · exige confirmação clínica",
 contact:"Contato de emergência fictício",contactPhone:"Telefone fictício"
};
const headers={"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"};
export async function temporary(req:Request,kv:KVNamespace,env:GroupEnv){
 const u=new URL(req.url);
  if(req.method!=="POST" || req.headers.get("Origin")!==u.origin || !req.headers.get("Content-Type")?.startsWith("application/json"))return new Response(null,{status:403});
  if(Number(req.headers.get("Content-Length")||0)>32000)return new Response(null,{status:413});
  const raw=await req.text();if(raw.length>16000)return new Response(null,{status:413});
  let input;try{input=JSON.parse(raw)}catch{return new Response(null,{status:400})}
  if(!input || input.fictional!==true || !input.name?.trim?.())return new Response(null,{status:400});
  const data:Record<string,string>={};for(const k of Object.keys(rows)){if(typeof input[k]!=="string"||input[k].length>500)return new Response(null,{status:400});data[k]=input[k].trim()}
  if(input.keepInPanel === true && !(await groupAuthorized(req,env)))return Response.json({error:"Entre novamente no painel para guardar a ficha."},{status:401,headers});
  const id=crypto.randomUUID(),created=Date.now(),expires=input.keepInPanel === true ? null : created+3600000;
  const metadata={name:data.name, created, expires};
  await kv.put(id,JSON.stringify({data,expires}),{metadata, ...(expires === null ? {} : {expirationTtl:3600})});
  return Response.json({path:"/temporaria/"+id,expires},{status:201,headers});
}

const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
type Entry = {name:string;created:number|null;expires:number|null};
export async function groupProfiles(req:Request,kv:KVNamespace,env:GroupEnv){
  if(!(await groupAuthorized(req,env)))return Response.json({error:"Entre novamente no painel."},{status:401,headers});
  const url=new URL(req.url);
  if(req.method==="DELETE" && url.pathname.startsWith("/api/grupo/fichas/")){
    if(req.headers.get("Origin")!==url.origin)return new Response(null,{status:403,headers});
    const id=url.pathname.split("/").at(-1) ?? "";
    if(!uuid.test(id))return new Response(null,{status:400,headers});
    await kv.delete(id);
    return new Response(null,{status:204,headers});
  }
  if(req.method!=="GET" || url.pathname!=="/api/grupo/fichas")return new Response(null,{status:405,headers});
  const cursor=url.searchParams.get("cursor") || undefined;
  if(cursor && cursor.length>2048)return new Response(null,{status:400,headers});
  const page=await kv.list<Entry>({limit:20,cursor});
  const now=Date.now();
  const profiles=await Promise.all(page.keys.filter(k=>uuid.test(k.name)).map(async k=>{
    let meta=k.metadata;
    if(!meta){
      const old=await kv.get<{data:{name:string};expires:number}>(k.name,"json");
      if(!old)return null;
      meta={name:old.data.name,expires:old.expires,created:null};
    }
    return meta.expires !== null && meta.expires <= now ? null : {...meta,id:k.name};
  }));
  return Response.json({profiles:profiles.filter(Boolean),cursor:page.list_complete?null:page.cursor},{headers});
}
