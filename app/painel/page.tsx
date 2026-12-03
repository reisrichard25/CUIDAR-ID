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

type SavedProfile = {id:string;name:string;created:number|null;expires:number|null};

function SavedProfiles() {
  const [items,setItems]=useState<SavedProfile[]>([]);
  const [cursor,setCursor]=useState<string|null>(null);
  const [selected,setSelected]=useState<SavedProfile|null>(null);
  const [pending,setPending]=useState<SavedProfile|null>(null);
  const [qr,setQr]=useState("");
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);

  async function load(next?:string) {
    setBusy(true);setNotice("");
    try {
      const res=await fetch("/api/grupo/fichas"+(next?"?cursor="+encodeURIComponent(next):""),{cache:"no-store"});
      if(!res.ok)throw Error(res.status===401?"A sessão terminou. Entre novamente no painel.":"Não foi possível carregar as fichas.");
      const data=await res.json();
      setItems(previous=>[...new Map([...(next?previous:[]),...data.profiles].map((x:SavedProfile)=>[x.id,x])).values()].sort((a,b)=>(b.created??0)-(a.created??0)));
      setCursor(data.cursor);
    } catch(e){setNotice((e as Error).message);}
    finally{setBusy(false);}
  }
  useEffect(()=>{void load();},[]);
  useEffect(()=>{
    setQr("");let current=true;
    if(selected) import("qrcode").then(({default:q})=>q.toDataURL(location.origin+"/temporaria/"+selected.id,{width:600,margin:4,errorCorrectionLevel:"M"})).then(img=>{if(current)setQr(img);}).catch(()=>{if(current)setNotice("Não foi possível gerar o QR Code.");});
    return ()=>{current=false;};
  },[selected]);
  async function remove() {
    if(!pending)return;
    setBusy(true);setNotice("");
    try{
      const res=await fetch("/api/grupo/fichas/"+pending.id,{method:"DELETE"});
      if(!res.ok)throw Error(res.status===401?"A sessão terminou. Entre novamente no painel.":"Não foi possível apagar a ficha.");
      setItems(list=>list.filter(x=>x.id!==pending.id));
      if(selected?.id===pending.id)setSelected(null);
      setPending(null);setNotice("Ficha apagada. O QR deixará de abrir o perfil.");
    }catch(e){setNotice((e as Error).message);}
    finally{setBusy(false);}
  }
  return <section className="admin-card group-profiles">
    <h2>Fichas criadas</h2>
    <div className="admin-actions"><button type="button" disabled={busy} onClick={()=>void load()}>Atualizar lista</button></div>
    {notice && <p role="status">{notice}</p>}
    {!items.length && !notice && <p>{busy?"Carregando…":"Nenhuma ficha disponível por enquanto."}</p>}
    {items.map(item=><article className="saved-profile" key={item.id}>
      <h3>{item.name}</h3><p>{item.expires === null ? "Guardada até ser apagada" : "Expira em "+new Date(item.expires).toLocaleString("pt-BR")}</p>
      <div className="admin-actions">
        <a href={"/temporaria/"+item.id} target="_blank" rel="noreferrer">Abrir ficha</a>
        <button type="button" onClick={()=>setSelected(item)} aria-expanded={item.id===selected?.id}>Ver QR Code</button>
        <button type="button" disabled={busy} onClick={()=>setPending(item)}>Apagar ficha</button>
      </div>
      {pending?.id===item.id && <div className="notice" role="group" aria-label="Confirmar exclusão"><p>Apagar esta ficha? O QR impresso deixará de funcionar.</p><div className="admin-actions"><button type="button" disabled={busy} onClick={remove}>Confirmar exclusão</button><button type="button" disabled={busy} onClick={()=>setPending(null)}>Cancelar</button></div></div>}
      {selected?.id===item.id && <section className="admin-card print-card group-qr-card">
        <h3>QR Code de {item.name}</h3>
        {qr ? <img width={260} height={260} src={qr} alt={"QR Code de "+item.name}/> : <p>Preparando QR Code…</p>}
        {qr && <div className="admin-actions no-print"><a href={qr} download={`cuidar-id-${item.id}.png`}>Baixar QR Code</a><button type="button" onClick={()=>window.print()}>Imprimir QR Code</button></div>}
      </section>}
    </article>)}
    {cursor && <button type="button" disabled={busy} onClick={()=>void load(cursor)}>Carregar mais fichas</button>}
  </section>;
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
      : <><section className="admin-card">
      <h2>Apresentação na TV</h2><p>Abra os 10 slides em outra aba e selecione <strong>Tela cheia</strong>. A apresentação roda em loop.</p>
      <div className="admin-actions"><a className="primary-button dark" href="/tv.html" target="_blank" rel="noopener noreferrer">Abrir slides para TV</a><a href="/tv.html" download="Cuidar_ID_TV.html">Baixar HTML para usar sem internet</a></div>
      </section><div className="admin-columns">
      <section className="admin-card"><h2>Perfis predefinidos</h2><p>Escolha um dos cinco QR Codes prontos. Eles não têm o prazo de uma hora das fichas temporárias.</p><div className="admin-actions"><a href="/qr-codes">Abrir QR Codes para impressão</a></div></section>
      <section className="admin-card"><h2>Ficha temporária</h2><p>Crie uma ficha fictícia para guardar no painel. Você pode reimprimir o QR até apagar a ficha.</p><div className="admin-actions"><a href="/criar-ficha?grupo=1">Criar ficha temporária</a></div></section>
      </div><SavedProfiles/><button type="button" onClick={logout} disabled={busy}>Sair do painel</button></>}
  </main>;
}
