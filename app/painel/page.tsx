"use client";

import { useEffect, useState, type FormEvent } from "react";

async function session(method = "GET", password?: string) {
  const res = await fetch("/api/grupo/sessao", {
    method, cache:"no-store",
    ...(password !== undefined ? {headers:{"Content-Type":"application/json"},body:JSON.stringify({password})} : {}),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Não foi possível acessar o painel.");
  return data.allowed === true;
}

export default function Panel() {
  const [allowed,setAllowed] = useState<boolean|null>(null);
  const [password,setPassword] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  useEffect(()=>{session().then(setAllowed).catch(e=>{setAllowed(false);setError(e.message);});},[]);

  async function submit(event:FormEvent) {
    event.preventDefault();setBusy(true);setError("");
    try {setAllowed(await session("POST",password));setPassword("");}
    catch(e){setError((e as Error).message);}
    finally {setBusy(false);}
  }
  async function logout(){
    setBusy(true);setError("");
    try{setAllowed(await session("DELETE"));}
    catch(e){setError((e as Error).message);}
    finally{setBusy(false);}
  }

  return <main className="admin-shell app-admin-shell">
    <header className="admin-header"><a href="/" className="brand"><span className="brand-mark" aria-hidden="true">+</span><span>Cuidar <strong>ID</strong></span></a><a href="/">Voltar ao projeto</a></header>
    <p className="eyebrow">ÁREA DO GRUPO</p><h1>Impressão para a feira</h1>
    {error && <p className="notice" role="alert">{error}</p>}
    {allowed === null ? <p role="status">Verificando acesso…</p> : !allowed ?
      <section className="admin-card"><h2>Entrar no painel</h2><p>Use a senha da equipe para abrir os atalhos de impressão.</p>
      <form onSubmit={submit}><label className="field">Senha do grupo<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} maxLength={128} required /></label><button className="primary-button dark" disabled={busy}>{busy?"Entrando…":"Entrar"}</button></form></section>
      : <><div className="admin-columns">
      <section className="admin-card"><h2>Perfis predefinidos</h2><p>Escolha um dos cinco QR Codes prontos. Eles não têm o prazo de uma hora das fichas temporárias.</p><div className="admin-actions"><a href="/qr-codes">Abrir QR Codes para impressão</a></div></section>
      <section className="admin-card"><h2>Ficha temporária</h2><p>Crie uma ficha fictícia e imprima ou baixe apenas o QR Code dela. O link expira após uma hora.</p><div className="admin-actions"><a href="/criar-ficha">Criar ficha temporária</a></div></section>
      </div><button type="button" onClick={logout} disabled={busy}>Sair do painel</button></>}
  </main>;
}
