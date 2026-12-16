import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

/**
 * Janela que mostra a foto em tamanho inteiro.
 * Fecha ao clicar fora, na tecla Esc ou no botão de fechar.
 */
export function PhotoLightbox({
  open,
  onOpenChange,
  src,
  alt,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  src: string;
  alt: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] border-0 bg-transparent p-0 text-white shadow-none sm:max-w-[90vw]">
        <DialogTitle className="sr-only">{alt}</DialogTitle>
        <img
          src={src}
          alt={alt}
          className="mx-auto max-h-[90vh] w-auto max-w-full rounded-lg object-contain"
        />
      </DialogContent>
    </Dialog>
  );
}
