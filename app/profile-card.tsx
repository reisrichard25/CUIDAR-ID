"use client";

import { useState } from "react";

export type Profile = {
  slug: string;
  initials: string;
  name: string;
  age: string;
  updated?: string;
  allergies: string;
  conditions: string;
  medicines: string;
  currentTreatment?: string;
  bloodType?: string;
  communication: string;
  contact: string;
  contactPhone?: string;
  disability?: string;
  birthDate?: string;
  cuidarId?: string;
  preferredName?: string;
  mobility?: string;
  supportNeeds?: string;
};

export default function ProfileCard({active, temporary = false}: {active: Profile; temporary?: boolean}) {
  const [notice, setNotice] = useState("");
  function simulateCall() {
    setNotice(
      `Demonstração: a ação “Entrar em contato” abriria o contato de ${active.contact}. Nenhuma ligação real foi realizada.`,
    );
  }


    const neutralAllergy = active.allergies === "Não informado" || active.allergies.startsWith("Nenhuma");
    const allergyParts = active.allergies.split("—").map((part) => part.trim());
    const contactParts = active.contact.split("·").map((part) => part.trim());
    return (
      <main className="profile-shell">
        <a className="skip-link" href="#conteudo">Ir para as informações</a>
        <header className="profile-app-bar">
          <a className="profile-brand" href="/" aria-label="Conhecer o Cuidar ID">
            <span className="brand-mark small" aria-hidden="true">+</span>
            <strong>Cuidar ID</strong>
          </a>
          <span className="profile-app-title">Identificação e apoio</span>
        </header>

        <section className="profile-native" id="conteudo" tabIndex={-1} aria-labelledby="profile-title">
          <header className="profile-hero">
            <div className="profile-context">
              <span>Ficha de identificação e apoio</span>
              <span className="demo-badge">Perfil fictício</span>
            </div>
            <div className="profile-person">
              <div className="native-avatar" aria-hidden="true">{active.initials}</div>
              <div>
                <h1 id="profile-title">{active.name}</h1>
                <p className="profile-age">{active.age}</p>
                {active.updated && <p className="profile-updated">Atualizado em {active.updated}</p>}
                {temporary && <p className="profile-updated">Ficha temporária</p>}
              </div>
            </div>
          </header>

          <section className={`allergy-banner ${neutralAllergy ? "allergy-neutral" : ""}`} aria-labelledby="allergy-title">
            <span className="allergy-symbol" aria-hidden="true">{neutralAllergy ? "✓" : "!"}</span>
            <div>
              <h2 id="allergy-title">{neutralAllergy ? "Alergias" : "Alergia informada"}</h2>
              <strong>{allergyParts[0]}</strong>
              {allergyParts[1] && <p>{allergyParts.slice(1).join(" — ")}</p>}
            </div>
          </section>

          <section className="immediate-help" aria-labelledby="help-title">
            <div className="help-heading">
              <span className="help-symbol" aria-hidden="true">+</span>
              <div><h2 id="help-title">Como ajudar agora</h2><p>Use estas orientações enquanto busca ajuda adequada.</p></div>
            </div>
            <ol>
              <li><strong>Observe se o local é seguro</strong><span>Fale com calma e veja se a pessoa responde.</span></li>
              <li><strong>Em uma urgência, ligue 192</strong><span>Acione o SAMU e siga as orientações do atendente.</span></li>
              <li><strong>Não ofereça medicamentos</strong><span>Não dê remédios, alimentos ou líquidos por conta própria.</span></li>
              <li><strong>Use as preferências abaixo</strong><span>Respeite a comunicação, a mobilidade e contate a pessoa responsável.</span></li>
            </ol>
          </section>

          <section className="native-section identity-section" aria-labelledby="identity-title">
            <h2 id="identity-title" className="native-section-title">Identificação</h2>
            <div className="native-list">
              {!temporary && <div className="native-row"><span className="row-icon id-code-icon" aria-hidden="true">#</span><div><h3>Código Cuidar ID</h3><p>{active.cuidarId || "Não informado"}</p></div></div>}
              <div className="native-row"><span className="row-icon name-icon" aria-hidden="true">Aa</span><div><h3>Como prefere ser chamada</h3><p>{active.preferredName || active.name}</p></div></div>
              <div className="native-row"><span className="row-icon age-icon" aria-hidden="true">ID</span><div><h3>{active.birthDate ? "Nascimento e idade" : "Idade"}</h3><p>{active.birthDate ? `${active.birthDate} · ${active.age}` : active.age}</p></div></div>
              <div className="native-row"><span className="row-icon accessibility-icon" aria-hidden="true">♿</span><div><h3>Pessoa com deficiência</h3><p>{active.disability || "Não informado"}</p></div></div>
            </div>
          </section>

          <section className="native-section" aria-labelledby="health-title">
            <h2 id="health-title" className="native-section-title">Saúde</h2>
            <div className="native-list">
              <div className="native-row blood-row"><span className="row-icon blood-icon" aria-hidden="true">AB</span><div><h3>Tipo sanguíneo informado</h3><p>{active.bloodType || "Não informado"}</p><small className="verification-note">Dado declarado. Deve ser confirmado por exame antes de qualquer uso transfusional.</small></div></div>
              <div className="native-row"><span className="row-icon medicine-icon" aria-hidden="true">+</span><div><h3>Medicamentos de uso contínuo</h3><p>{active.medicines}</p></div></div>
              <div className="native-row"><span className="row-icon treatment-icon" aria-hidden="true">Rx</span><div><h3>Medicamentos do tratamento atual</h3><p>{active.currentTreatment || "Não informado"}</p></div></div>
              <div className="native-row"><span className="row-icon condition-icon" aria-hidden="true">♥</span><div><h3>Condições relevantes</h3><p>{active.conditions}</p></div></div>
            </div>
          </section>

          <section className="native-section" aria-labelledby="support-title">
            <h2 id="support-title" className="native-section-title">Apoio e autonomia</h2>
            <div className="native-list">
              <div className="native-row"><span className="row-icon communication-icon" aria-hidden="true">…</span><div><h3>Como se comunicar</h3><p>{active.communication}</p></div></div>
              <div className="native-row"><span className="row-icon mobility-icon" aria-hidden="true">↔</span><div><h3>Mobilidade e condução</h3><p>{active.mobility || "Não informado"}</p></div></div>
              {!temporary && <div className="native-row"><span className="row-icon support-icon" aria-hidden="true">i</span><div><h3>Apoio importante</h3><p>{active.supportNeeds || "Não informado"}</p></div></div>}
            </div>
          </section>

          <section className="native-section" id="contato" aria-labelledby="contact-title">
            <h2 id="contact-title" className="native-section-title">Contato de emergência</h2>
            <div className="emergency-contact">
              <div className="contact-identity">
                <span className="contact-avatar" aria-hidden="true">{contactParts[0]?.charAt(0)}</span>
                <div><h3>{contactParts[0]}</h3>{contactParts[1] && <p>{contactParts[1]}</p>}<p className="contact-phone">{active.contactPhone || "Telefone não informado"}</p></div>
              </div>
              {(!temporary || (active.contact !== "Não informado" && active.contactPhone && active.contactPhone !== "Telefone não informado")) && <button onClick={simulateCall}><span aria-hidden="true">☎</span> Entrar em contato</button>}
              <p className="simulation-note">Demonstração: nenhuma ligação será realizada.</p>
              {notice && (
                <div className="profile-notice" role="status">
                  <span>{notice}</span>
                  <button onClick={() => setNotice("")} aria-label="Fechar aviso">Fechar</button>
                </div>
              )}
            </div>
          </section>

          <details className="about-profile">
            <summary>Sobre esta ficha <span aria-hidden="true">›</span></summary>
            <div><p>Este perfil usa dados fictícios para uma demonstração educacional. Em uso real, as informações seriam declaradas pela pessoa ou responsável e precisariam de revisão periódica.</p><p>A ficha apoia a identificação e a comunicação, mas não confirma diagnósticos, tipo sanguíneo ou tratamentos, não autoriza a administração de medicamentos e não substitui atendimento profissional.</p></div>
          </details>
        </section>

        <footer className="native-profile-footer">
          <a href="/">Conhecer o Cuidar ID</a>
          <span>Protótipo educacional · 2026</span>
        </footer>
      </main>
    );
}
