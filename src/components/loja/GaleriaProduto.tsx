import { useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface Props {
  imagens: string[];
  nome: string;
  /** Miniatura única (lista de pedidos). */
  compacta?: boolean;
}

/** Galeria de fotos do produto: miniaturas, ampliação e navegação entre as fotos. */
export const GaleriaProduto = ({ imagens, nome, compacta = false }: Props) => {
  const [atual, setAtual] = useState(0);
  const [ampliada, setAmpliada] = useState(false);
  const total = imagens.length;
  const mover = (passo: number) => setAtual((i) => (i + passo + total) % total);

  if (!total) {
    return (
      <div className={cn("flex items-center justify-center rounded-md bg-muted text-muted-foreground", compacta ? "h-16 w-16 shrink-0" : "aspect-square w-full")}>
        <ImageOff className={compacta ? "h-5 w-5" : "h-8 w-8"} aria-label="Sem foto" />
      </div>
    );
  }

  return (
    <>
      {compacta ? (
        <button type="button" onClick={() => setAmpliada(true)} className="h-16 w-16 shrink-0 overflow-hidden rounded-md bg-muted" aria-label={`Ampliar foto de ${nome}`}>
          <img src={imagens[0]} alt={nome} loading="lazy" className="h-full w-full object-cover" />
        </button>
      ) : (
        <div className="space-y-2">
          <button type="button" onClick={() => setAmpliada(true)} className="block w-full overflow-hidden rounded-md bg-muted" aria-label={`Ampliar foto ${atual + 1} de ${total}`}>
            <img src={imagens[atual]} alt={`${nome} — foto ${atual + 1} de ${total}`} className="aspect-square w-full object-cover" />
          </button>
          {total > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {imagens.map((url, i) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setAtual(i)}
                  aria-label={`Ver foto ${i + 1}`}
                  aria-current={i === atual}
                  className={cn("h-14 w-14 shrink-0 overflow-hidden rounded-md border-2", i === atual ? "border-primary" : "border-transparent opacity-70")}
                >
                  <img src={url} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <Dialog open={ampliada} onOpenChange={setAmpliada}>
        <DialogContent className="w-[98vw] max-w-2xl p-2 sm:p-4">
          <DialogTitle className="sr-only">{nome}</DialogTitle>
          <DialogDescription className="sr-only">Foto {atual + 1} de {total}</DialogDescription>
          <div className="relative">
            <img src={imagens[atual]} alt={`${nome} — foto ${atual + 1} de ${total}`} className="max-h-[78vh] w-full rounded-md object-contain" />
            {total > 1 && (
              <>
                <Button type="button" size="icon" variant="secondary" className="absolute left-2 top-1/2 h-11 w-11 -translate-y-1/2" onClick={() => mover(-1)} aria-label="Foto anterior">
                  <ChevronLeft className="h-5 w-5" />
                </Button>
                <Button type="button" size="icon" variant="secondary" className="absolute right-2 top-1/2 h-11 w-11 -translate-y-1/2" onClick={() => mover(1)} aria-label="Próxima foto">
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </>
            )}
          </div>
          <p className="text-center text-sm text-muted-foreground">Foto {atual + 1} de {total} · imagem de referência do produto</p>
        </DialogContent>
      </Dialog>
    </>
  );
};
