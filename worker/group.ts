import { timingSafeEqual } from "node:crypto";

export interface GroupEnv {
  CUIDAR_GROUP_AUTH?: string;
  GROUP_LOGIN_LIMIT?: {limit(input: {key: string}): Promise<{success: boolean}>};
}

const cookie = "__Host-cuidar-grupo";
const lifetime = 8 * 3600;
const enc = new TextEncoder();
const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,"0")).join("");
const decode = (s:string) => new Uint8Array(s.match(/../g)!.map(b=>parseInt(b,16)));
const cookieHeader = (value:string, age:number) => `${cookie}=${value}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict`;

function reply(body:object, status=200, session?:string) {
  const headers = new Headers({"Cache-Control":"private, no-store"});
  if(session) headers.set("Set-Cookie", session);
  return Response.json(body, {status, headers});
}

export async function groupAuthorized(request: Request, env: GroupEnv) {
  const signing = env.CUIDAR_GROUP_AUTH?.split(":")[1];
  const token = request.headers.get("Cookie")?.split(/;\s*/).find(v=>v.startsWith(cookie+"="))?.slice(cookie.length+1);
  const match = /^(\d{10})\.([a-f0-9]{64})$/.exec(token ?? "");
  if (!signing || !/^[a-f0-9]{64}$/.test(signing) || !match || Number(match[1]) <= Math.floor(Date.now()/1000)) return false;
  const key = await crypto.subtle.importKey("raw", decode(signing), {name:"HMAC",hash:"SHA-256"}, false, ["verify"]);
  return crypto.subtle.verify("HMAC", key, decode(match[2]), enc.encode(match[1]));
}

export async function groupSession(request: Request, env: GroupEnv) {
  const configured = env.CUIDAR_GROUP_AUTH?.split(":");
  const now = Math.floor(Date.now()/1000);
  if (!configured || !configured.every(v=>/^[a-f0-9]{64}$/.test(v)) || configured.length !== 2) {
    return reply({allowed:false, error:"Acesso indisponível no momento."},503);
  }
  const [passwordHash, signing] = configured;
  const key = () => crypto.subtle.importKey("raw", decode(signing), {name:"HMAC",hash:"SHA-256"}, false, ["sign","verify"]);
  if(request.method==="GET")return reply({allowed:await groupAuthorized(request,env)});
  if(request.headers.get("Origin")!==new URL(request.url).origin) return reply({error:"Origem inválida."},403);
  if(request.method==="DELETE")return reply({allowed:false},200,cookieHeader("",0));
  if(request.method!=="POST")return reply({error:"Método inválido."},405);

  if(!env.GROUP_LOGIN_LIMIT)return reply({error:"Acesso indisponível no momento."},503);
  const limited = await env.GROUP_LOGIN_LIMIT.limit({key:request.headers.get("CF-Connecting-IP") || "unknown"});
  if(!limited.success)return reply({error:"Muitas tentativas. Aguarde um minuto e tente novamente."},429);
  if(!request.headers.get("Content-Type")?.startsWith("application/json") || Number(request.headers.get("Content-Length")||0)>2048)return reply({error:"Pedido inválido."},400);
  let password: unknown;
  try { const body = await request.text(); if(body.length>2048)throw Error(); password=JSON.parse(body)?.password; } catch {return reply({error:"Pedido inválido."},400);}
  if(typeof password!=="string" || password.length>128 || !timingSafeEqual(decode(passwordHash), new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(password)))))return reply({error:"Senha incorreta."},401);
  const expiry = String(now+lifetime);
  const signed = hex(await crypto.subtle.sign("HMAC", await key(), enc.encode(expiry)));
  return reply({allowed:true},200,cookieHeader(expiry+"."+signed,lifetime));
}
