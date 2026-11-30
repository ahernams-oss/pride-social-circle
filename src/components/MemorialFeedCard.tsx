import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Flower2, Heart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAccess } from "@/lib/access-control";
import { memorialDisplayName, useMemorialPhoto, type MemorialTribute } from "@/lib/memorial";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "L";
}

export function MemorialFeedCard() {
  const { can, loading: accessLoading } = useAccess();
  const canView = can("memorial", "view");
  const [tribute, setTribute] = useState<MemorialTribute | null>(null);
  const photoUrl = useMemorialPhoto(tribute?.photo_path ?? null, tribute?.avatar_url ?? null);

  useEffect(() => {
    if (accessLoading || !canView) return;
    let active = true;
    supabase.from("memorial_tributes").select("*").order("created_at", { ascending: false }).limit(1).maybeSingle()
      .then(({ data, error }) => {
        if (active && !error) setTribute(data);
      });
    return () => { active = false; };
  }, [accessLoading, canView]);

  if (!tribute) return null;

  return (
    <section aria-label="Homenagem mais recente" className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="h-1 bg-gold" />
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <Flower2 className="h-4 w-4 text-gold" /> Homenagem do Memorial
          </div>
          <Heart className="h-4 w-4 text-gold" aria-hidden />
        </div>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
          <Avatar className="h-20 w-20 shrink-0 self-center ring-2 ring-gold/40 sm:h-24 sm:w-24 sm:self-auto">
            <AvatarImage src={photoUrl ?? undefined} alt={`Foto de ${tribute.full_name}`} className="object-cover" />
            <AvatarFallback className="bg-navy text-lg text-navy-foreground">{initials(tribute.full_name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Em memória de</p>
            <h2 className="mt-1 text-xl font-semibold text-navy">{memorialDisplayName(tribute)}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{tribute.club_name}{tribute.city ? ` · ${tribute.city}` : ""}</p>
            <p className="mt-3 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-card-foreground">{tribute.tribute}</p>
          </div>
        </div>
        <Link to="/memorial" className="mt-4 flex items-center justify-center gap-2 border-t pt-4 text-sm font-semibold text-primary hover:underline sm:justify-end">
          Ler homenagem completa <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
