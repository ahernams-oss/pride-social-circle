import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getManual } from "@/lib/legal-acceptance.functions";
import { ConnectaManual } from "@/components/ConnectaManual";
import emblem from "@/assets/lci-emblem.png.asset.json";

const manualQuery = queryOptions({ queryKey: ["connecta-manual"], queryFn: () => getManual() });

export const Route = createFileRoute("/manual")({
  loader: ({ context }) => context.queryClient.ensureQueryData(manualQuery),
  head: () => ({ meta: [
    { title: "Manual de Boas Práticas e Privacidade | Lions Connecta" },
    { name: "description", content: "Regras de convivência, segurança e proteção de dados pessoais da comunidade Lions Connecta do Distrito LC-11." },
    { property: "og:title", content: "Manual de Boas Práticas e Privacidade | Lions Connecta" },
    { property: "og:description", content: "Conheça as normas de convivência e privacidade do Lions Connecta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ManualPage,
});

function ManualPage() {
  const { data: document } = useSuspenseQuery(manualQuery);
  return <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6"><div className="mb-8 flex items-center gap-3"><img src={emblem.url} alt="Lions Clubs International" className="h-12 w-12 object-contain" /><span className="text-xl font-bold text-primary">Lions Connecta</span></div><h1 className="mb-6 text-2xl font-bold sm:text-3xl">Manual de Boas Práticas e Privacidade</h1>{document ? <ConnectaManual document={document} /> : <p>Manual indisponível no momento.</p>}</main>;
}