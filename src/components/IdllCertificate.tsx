import base from "@/assets/idll-certificado-base.png.asset.json";

export type IdllSigner = { id: string; display_name: string; role_label: string; signature_data: string | null; order_index: number };

/** Certificado IDLL desenhado sobre a arte oficial; assinaturas aparecem conforme cada signatário assina. */
export function IdllCertificate({ name, body, placeDate, signers, printId }: { name: string; body: string; placeDate: string; signers: IdllSigner[]; printId?: string }) {
  const ordered = [...signers].sort((a, b) => a.order_index - b.order_index);
  return (
    <div id={printId} className="idll-cert relative w-full overflow-hidden rounded-md border bg-white shadow-sm" style={{ aspectRatio: "1491 / 1055", containerType: "inline-size" }}>
      <img src={base.url} alt="" className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-x-[5%] text-center" style={{ top: "34%", fontFamily: "'Parisienne', cursive", fontSize: name.length > 34 ? "4.2cqw" : "5cqw", letterSpacing: "0.03em", color: "#0b1f4d" }}>
        {name}
      </div>
      <p className="absolute inset-x-[6%] italic leading-snug" style={{ top: "47%", fontSize: "2.05cqw", color: "#222" }}>{body}</p>
      <p className="absolute right-[14%] italic" style={{ top: "63%", fontSize: "1.9cqw", color: "#222" }}>{placeDate}</p>
      <div className="absolute flex items-start justify-around gap-[1.5cqw]" style={{ left: "6%", right: "14%", top: "68%", height: "26%" }}>
        {ordered.map((s) => (
          <div key={s.id} className="flex min-w-0 flex-1 flex-col items-center text-center">
            <div className="flex w-full items-end justify-center" style={{ height: "7cqw" }}>
              {s.signature_data && <img src={s.signature_data} alt={`Assinatura de ${s.display_name}`} className="max-h-full max-w-full object-contain" />}
            </div>
            <div className="w-full border-t border-neutral-800" />
            <div className="mt-[0.4cqw] font-semibold italic" style={{ fontSize: "1.3cqw", color: "#1f2937" }}>{s.display_name}</div>
            <div className="whitespace-pre-line italic" style={{ fontSize: "1.1cqw", color: "#374151" }}>{s.role_label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
