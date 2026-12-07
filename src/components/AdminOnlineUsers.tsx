import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PaginationControls, usePagination } from "@/components/Pagination";
import { toast } from "sonner";

type OnlineUser = {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  club_name: string;
  city: string;
  last_seen_at: string;
};

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "L";
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function AdminOnlineUsers() {
  const { isAdmin } = useAuth();
  const [rows, setRows] = useState<OnlineUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const load = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    const { data, error } = await supabase.rpc("admin_online_users");
    if (error) {
      toast.error("Não foi possível atualizar os usuários on-line.");
    } else {
      setRows((data ?? []) as OnlineUser[]);
      setUpdatedAt(new Date());
    }
    setLoading(false);
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    void load();
    const interval = window.setInterval(() => void load(), 30_000);
    return () => window.clearInterval(interval);
  }, [isAdmin, load]);

  const pagination = usePagination(rows);

  if (!isAdmin) return null;

  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm" aria-labelledby="online-users-title">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Users className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="online-users-title" className="text-sm font-semibold">Usuários on-line</h2>
              <Badge>{rows.length} {rows.length === 1 ? "pessoa" : "pessoas"}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">Atividade registrada nos últimos 2 minutos.</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {updatedAt && <span className="hidden text-xs text-muted-foreground sm:inline">Atualizado às {formatTime(updatedAt.toISOString())}</span>}
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
        </div>
      </div>

      <div className="border-t">
        {loading && rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">Verificando quem está on-line…</p>
        ) : rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">Nenhum usuário on-line no momento.</p>
        ) : (
          <div className="divide-y">
            {pagination.pageItems.map((person) => (
              <div key={person.user_id} className="flex items-center gap-3 p-4">
                <div className="relative shrink-0">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={person.avatar_url ?? undefined} />
                    <AvatarFallback className="bg-primary text-xs text-primary-foreground">{initials(person.full_name)}</AvatarFallback>
                  </Avatar>
                  <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card bg-primary" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{person.full_name}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {[person.club_name, person.city].filter(Boolean).join(" · ") || "Clube não informado"}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <Badge variant="outline" className="border-primary/30 text-primary">On-line</Badge>
                  <div className="mt-1 text-xs text-muted-foreground">às {formatTime(person.last_seen_at)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <PaginationControls
        currentPage={pagination.currentPage}
        totalPages={pagination.totalPages}
        shownFrom={pagination.shownFrom}
        shownTo={pagination.shownTo}
        total={pagination.total}
        onPage={pagination.setPage}
      />
    </section>
  );
}
