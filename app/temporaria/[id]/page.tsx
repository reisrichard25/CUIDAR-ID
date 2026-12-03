import ProfileCard, { type Profile } from "../../profile-card";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Ficha temporária | Cuidar ID",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type SharedFields = Pick<Profile, "name" | "age" | "allergies" | "communication" | "preferredName" | "disability" | "mobility" | "medicines" | "currentTreatment" | "conditions" | "bloodType" | "contact" | "contactPhone">;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const {id} = await params;
  if (/^[a-f0-9-]{36}$/.test(id)) {
    const {env} = await import("cloudflare:workers");
    const record = await (env as {TEMP?: KVNamespace}).TEMP?.get<{data: SharedFields; expires: number | null}>(id, "json");
    if (record && (record.expires === null || Date.now() < record.expires)) {
      const d = record.data;
      const initials = d.name.split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join("").toUpperCase();
      return <ProfileCard temporary active={{...d, slug: id, initials}} />;
    }
  }
  return <main className="profile-shell"><header className="profile-app-bar"><a className="profile-brand" href="/"><span className="brand-mark small" aria-hidden="true">+</span><strong>Cuidar ID</strong></a></header><section className="profile-native"><h1>Ficha indisponível</h1><p>O link pode ter expirado, sido apagado ou estar incorreto. Se acabou de escanear, tente novamente em alguns segundos.</p><a href="/criar-ficha">Criar ficha temporária</a></section></main>;
}
