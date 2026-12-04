import type { LegalDocument } from "@/lib/legal-acceptance";

export function ConnectaManual({ document }: { document: LegalDocument }) {
  return (
    <article className="space-y-4 text-sm leading-7 text-foreground sm:text-base">
      {document.manual_text.split("\n").filter(Boolean).map((line, index) => {
        if (index === 0) return null;
        if (/^\d+\. /.test(line)) return <h2 key={index} className="pt-4 text-lg font-semibold text-primary">{line}</h2>;
        if (line.startsWith("- ")) return <p key={index} className="border-l-2 border-secondary pl-4">{line.slice(2)}</p>;
        return <p key={index} className={index === 1 ? "text-sm text-muted-foreground" : ""}>{line}</p>;
      })}
      {document.privacy_url && <p><a href={document.privacy_url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline">Política de Privacidade do Lions Connecta · versão {document.privacy_version}</a></p>}
    </article>
  );
}