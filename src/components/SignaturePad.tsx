import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

/** Área para desenhar a assinatura com mouse, dedo ou caneta. Devolve PNG em data URL. */
export function SignaturePad({ onSave, saving }: { onSave: (dataUrl: string) => void; saving?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [empty, setEmpty] = useState(true);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#1e3a8a";
  }, []);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const p = pos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    const p = pos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    setEmpty(false);
  };
  const clear = () => {
    const c = ref.current;
    c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
    setEmpty(true);
  };

  return (
    <div className="space-y-2">
      <canvas
        ref={ref}
        width={600}
        height={200}
        aria-label="Área de assinatura"
        className="w-full touch-none rounded-md border-2 border-dashed bg-white"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => (drawing.current = false)}
        onPointerLeave={() => (drawing.current = false)}
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={clear}>Limpar</Button>
        <Button type="button" disabled={empty || saving} onClick={() => ref.current && onSave(ref.current.toDataURL("image/png"))}>
          {saving ? "Salvando..." : "Assinar certificado"}
        </Button>
      </div>
    </div>
  );
}
