import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ShieldCheck, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { acceptLegalDocument, getLegalAcceptance } from "@/lib/legal-acceptance.functions";
import { canAcceptLegalDocument, needsLegalAcceptance } from "@/lib/legal-acceptance";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConnectaManual } from "@/components/ConnectaManual";
import emblem from "@/assets/lci-emblem.png.asset.json";

export function LegalAcceptanceGate({ children }: { children: ReactNode }) {
  const { user, loading, signOut } = useAuth();
  // Remount on identity changes: an acceptance from one account cannot unlock another.
  if (loading) return <Status>Carregando...</Status>;
  if (!user) return children;
  return <SignedInGate key={user.id} userId={user.id} signOut={signOut}>{children}</SignedInGate>;
}

function Status({ children }: { children: ReactNode }) {
  return <div className="flex min-h-screen items-center justify-center bg-background px-4 text-sm text-muted-foreground">{children}</div>;
}

function SignedInGate({ children, userId, signOut }: { children: ReactNode; userId: string; signOut: () => Promise<void> }) {
  const getStatus = useServerFn(getLegalAcceptance);
  const accept = useServerFn(acceptLegalDocument);
  const status = useQuery({ queryKey: ["legal-acceptance", userId], queryFn: () => getStatus(), staleTime: 0, retry: false });
  const [agreed, setAgreed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  if (status.isPending) return <Status>Conferindo seu acesso...</Status>;
  if (status.isError) return <Status><div className="space-y-4 text-center"><p>Não foi possível conferir seu aceite.</p><Button onClick={() => status.refetch()}>Tentar novamente</Button><Button variant="ghost" onClick={signOut}>Sair</Button></div></Status>;
  const document = status.data.document;
  if (!document || !needsLegalAcceptance(document, status.data.acceptedVersion)) return children;

  const submit = async () => {
    if (!canAcceptLegalDocument(document, agreed) || saving) return;
    setSaving(true);
    setError("");
    try {
      await accept({ data: { version: document.version, agreed: true } });
      await status.refetch();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível registrar o aceite.");
    } finally { setSaving(false); }
  };

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3"><img src={emblem.url} alt="Lions Clubs International" className="h-12 w-12 object-contain" /><span className="text-xl font-bold text-primary">Lions Connecta</span></div>
          <Button variant="ghost" onClick={signOut}><LogOut />Sair</Button>
        </div>
      </header>
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <div><ShieldCheck className="mb-3 h-8 w-8 text-primary" /><h1 className="text-2xl font-bold sm:text-3xl">Manual de Boas Práticas e Privacidade</h1><p className="mt-3 text-muted-foreground">Bem-vindo(a)! Antes de continuar, leia e concorde com as regras da nossa comunidade.</p></div>
        <ConnectaManual document={document} />
        <form className="space-y-5 border-t pt-6" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <div className="flex items-start gap-3"><Checkbox id="legal-agreement" checked={agreed} disabled={saving} onCheckedChange={(value) => setAgreed(value === true)} className="mt-1" /><label htmlFor="legal-agreement" className="text-sm leading-6">Declaro que li o <Link to="/manual" target="_blank" className="font-medium text-primary underline">Manual de Boas Práticas e Privacidade do Lions Connecta</Link> e me comprometo a cumprir suas regras, incluindo as normas de convivência orientadas pelos princípios do Leonismo. Declaro também que tomei ciência da <a href={document.privacy_url ?? undefined} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline">Política de Privacidade do Lions Connecta</a>.</label></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" size="lg" className="h-12 w-full sm:w-auto" disabled={saving || !canAcceptLegalDocument(document, agreed)}><ShieldCheck />{saving ? "Registrando aceite..." : "Concordar e continuar"}</Button>
        </form>
      </div>
    </main>
  );
}