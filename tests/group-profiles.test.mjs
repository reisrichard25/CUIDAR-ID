import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import test from "node:test";
import worker from "../dist/server/index.js";

test("team can find and remove a saved ficha; public creations still expire", async () => {
  const records=new Map();
  const env={
    CUIDAR_GROUP_AUTH:createHash("sha256").update("only-a-test").digest("hex")+":"+randomBytes(32).toString("hex"),
    GROUP_LOGIN_LIMIT:{limit:async()=>({success:true})},
    TEMP:{
      put:async(id,value,options)=>{records.set(id,{value,options});},
      list:async()=>({list_complete:true,keys:[...records].map(([name,r])=>({name,metadata:r.options.metadata}))}),
      delete:async(id)=>{records.delete(id);},
    },
  };
  const origin="https://example.test";
  const call=(path,method="GET",body,cookie)=>worker.fetch(new Request(origin+path,{method,headers:{Origin:origin,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined}),env,{});
  const data=Object.fromEntries("name age allergies communication preferredName disability mobility medicines currentTreatment conditions bloodType contact contactPhone".split(" ").map(k=>[k,"Fictício"]));
  Object.assign(data,{fictional:true,cpf:"should-not-be-stored"});
  assert.equal((await call("/api/grupo/fichas")).status,401);
  assert.equal((await call("/api/temporarias","POST",{...data,keepInPanel:true})).status,401);
  const demo=await (await call("/api/temporarias","POST",data)).json();
  assert.equal(typeof demo.expires,"number");
  const login=await call("/api/grupo/sessao","POST",{password:"only-a-test"});
  const cookie=login.headers.get("Set-Cookie").split(";")[0];
  const saved=await (await call("/api/temporarias","POST",{...data,keepInPanel:true},cookie)).json();
  assert.equal(saved.expires,null);
  const id=saved.path.split("/").at(-1);
  assert.equal(records.get(id).options.expirationTtl,undefined);
  assert.doesNotMatch(records.get(id).value,/should-not-be-stored/);
  const list=await (await call("/api/grupo/fichas","GET",undefined,cookie)).json();
  assert.equal(list.profiles.length,2);
  assert.equal((await call("/api/grupo/fichas/"+id,"DELETE")).status,401);
  assert.equal((await call("/api/grupo/fichas/"+id,"DELETE",undefined,cookie)).status,204);
  assert.equal(records.has(id),false);
});
