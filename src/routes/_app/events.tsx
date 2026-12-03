import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Calendar, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { EventFormsButton } from "@/components/EventForms";
import { AttendButton, EventReport, BarChart3 } from "@/components/EventAttendance";
import { PaginationControls, usePagination } from "@/components/Pagination";

export const Route = createFileRoute("/_app/events")({
  component: EventsPage,
  head: () => ({ meta: [
    { title: "Eventos | Lions Connecta" },
    { name: "description", content: "Agenda de eventos do Lions Connecta, com datas de início e fim e confirmação de participação." },
    { property: "og:title", content: "Eventos | Lions Connecta" },
    { property: "og:description", content: "Confira a agenda e participe dos eventos do Lions Connecta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

type Event = {
  id: string;
  title: string;
  description: string;
  location: string;
  starts_at: string;
  ends_at: string | null;
  registration_deadline: string | null;
  created_by: string;
};

function EventsPage() {
  const { user, isAdmin } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [open, setOpen] = useState(false);
  const [report, setReport] = useState<Event | null>(null);
  const [editing, setEditing] = useState<Event | null>(null);
  const [editForm, setEditForm] = useState({ title: "", description: "", location: "", starts_at: "", ends_at: "", registration_deadline: "" });
  const [form, setForm] = useState({ title: "", description: "", location: "", starts_at: "", ends_at: "", registration_deadline: "" });
  const eventPage = usePagination(events);

  const load = useCallback(async () => {
    const { data } = await supabase.from("events").select("*").order("starts_at", { ascending: true });
    setEvents((data ?? []) as Event[]);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const { error } = await supabase.from("events").insert({
      title: form.title, description: form.description, location: form.location,
      starts_at: new Date(form.starts_at).toISOString(),
      ends_at: new Date(form.ends_at).toISOString(),
      registration_deadline: form.registration_deadline ? new Date(form.registration_deadline).toISOString() : null,
      created_by: user.id,
    });
    if (error) return toast.error(error.message);
    toast.success("Evento criado");
    setOpen(false);
    setForm({ title: "", description: "", location: "", starts_at: "", ends_at: "", registration_deadline: "" });
    await load();
  };

  const toLocalInput = (iso: string | null) => {
    if (!iso) return "";
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const openEdit = (ev: Event) => {
    setEditing(ev);
    setEditForm({
      title: ev.title,
      description: ev.description,
      location: ev.location,
      starts_at: toLocalInput(ev.starts_at),
      ends_at: toLocalInput(ev.ends_at),
      registration_deadline: toLocalInput(ev.registration_deadline),
    });
  };

  const update = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const { error } = await supabase.from("events").update({
      title: editForm.title, description: editForm.description, location: editForm.location,
      starts_at: new Date(editForm.starts_at).toISOString(),
      ends_at: new Date(editForm.ends_at).toISOString(),
      registration_deadline: editForm.registration_deadline ? new Date(editForm.registration_deadline).toISOString() : null,
    }).eq("id", editing.id);
    if (error) return toast.error(error.message);
    toast.success("Evento atualizado");
    setEditing(null);
    await load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) return toast.error(error.message);
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-primary" />
          <h1 className="text-xl font-bold">Eventos</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="mr-1 h-4 w-4" /> Novo evento</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Criar evento</DialogTitle></DialogHeader>
            <form onSubmit={create} className="space-y-3">
              <div><Label>Título</Label><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="min-w-0"><Label htmlFor="event-start">Data e hora de início</Label><Input id="event-start" required type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} /></div>
                <div className="min-w-0"><Label htmlFor="event-end">Data e hora de fim</Label><Input id="event-end" required type="datetime-local" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} /></div>
              </div>
              <div><Label htmlFor="event-deadline">Inscrições até (opcional)</Label><Input id="event-deadline" type="datetime-local" value={form.registration_deadline} onChange={(e) => setForm({ ...form, registration_deadline: e.target.value })} /></div>
              <div><Label>Local</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
              <div><Label>Descrição</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} /></div>
              <Button type="submit" className="w-full">Criar</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-2">
        {eventPage.pageItems.map((ev) => (
          <div key={ev.id} className="rounded-xl border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-semibold">{ev.title}</h2>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Início: {new Date(ev.starts_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Fim: {ev.ends_at ? new Date(ev.ends_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "Não informado"}
                  </span>
                  {ev.registration_deadline && (
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Inscrições até: {new Date(ev.registration_deadline).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                    </span>
                  )}
                  {ev.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{ev.location}</span>}
                </div>
                {ev.description && <p className="mt-2 whitespace-pre-wrap text-sm">{ev.description}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {user && <AttendButton eventId={ev.id} userId={user.id} registrationDeadline={ev.registration_deadline} />}
                  {user && <EventFormsButton eventId={ev.id} eventTitle={ev.title} userId={user.id} canManage={isAdmin || ev.created_by === user.id} />}
                  {isAdmin && <Button size="sm" variant="outline" onClick={() => setReport(ev)}><BarChart3 className="mr-1 h-4 w-4" />Relatório</Button>}
                </div>
              </div>
              {(isAdmin || ev.created_by === user?.id) && (
                <div className="flex shrink-0 gap-1">
                  <Button size="icon" variant="ghost" title="Editar evento" onClick={() => openEdit(ev)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" title="Excluir evento" onClick={() => remove(ev.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        ))}
        {eventPage.total === 0 && (
          <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">Nenhum evento agendado.</p>
        )}
        <PaginationControls
          currentPage={eventPage.currentPage}
          totalPages={eventPage.totalPages}
          shownFrom={eventPage.shownFrom}
          shownTo={eventPage.shownTo}
          total={eventPage.total}
          onPage={eventPage.setPage}
        />
      </div>
      {report && <EventReport eventId={report.id} title={report.title} open={!!report} onOpenChange={(v) => !v && setReport(null)} />}

      <Dialog open={!!editing} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Editar evento</DialogTitle></DialogHeader>
          <form onSubmit={update} className="space-y-3">
            <div><Label>Título</Label><Input required value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="min-w-0"><Label htmlFor="edit-event-start">Data e hora de início</Label><Input id="edit-event-start" required type="datetime-local" value={editForm.starts_at} onChange={(e) => setEditForm({ ...editForm, starts_at: e.target.value })} /></div>
              <div className="min-w-0"><Label htmlFor="edit-event-end">Data e hora de fim</Label><Input id="edit-event-end" required type="datetime-local" value={editForm.ends_at} onChange={(e) => setEditForm({ ...editForm, ends_at: e.target.value })} /></div>
            </div>
            <div><Label htmlFor="edit-event-deadline">Inscrições até (opcional)</Label><Input id="edit-event-deadline" type="datetime-local" value={editForm.registration_deadline} onChange={(e) => setEditForm({ ...editForm, registration_deadline: e.target.value })} /></div>
            <div><Label>Local</Label><Input value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} /></div>
            <div><Label>Descrição</Label><Textarea value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} rows={3} /></div>
            <Button type="submit" className="w-full">Salvar alterações</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
