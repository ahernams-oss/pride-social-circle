import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { matchesMemberSearch } from "@/lib/member-search";

type Member = { id: string; full_name: string | null; club_name: string | null; avatar_url: string | null };

export function DistrictMemberPicker({ members, value, onSelect, roleName }: {
  members: Member[]; value: string; onSelect: (id: string) => void; roleName: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = members.find((member) => member.id === value);
  const filtered = members.filter((member) => matchesMemberSearch(member.full_name, member.club_name, search));

  const memberLabel = (member: Member) => (
    <>
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarImage src={member.avatar_url ?? undefined} alt="" />
        <AvatarFallback className="text-xs">{member.full_name?.[0] ?? "?"}</AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1 text-left">
        <span className="block whitespace-normal break-words font-medium">{member.full_name || "Sem nome"}</span>
        <span className="block whitespace-normal break-words text-xs text-muted-foreground">{member.club_name || "Clube não informado"}</span>
      </span>
    </>
  );

  return (
    <Popover open={open} onOpenChange={(next) => { setOpen(next); if (!next) setSearch(""); }}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" role="combobox" aria-label={`Selecionar responsável: ${roleName}`} aria-expanded={open}
          className="h-auto min-h-11 w-full min-w-0 justify-between gap-2 font-normal">
          {selected ? memberLabel(selected) : <span>Selecione o associado</span>}
          <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] max-w-[calc(100vw-2rem)] bg-background p-0 data-[state=open]:animate-none data-[state=closed]:animate-none">
        <Command shouldFilter={false} className="bg-background">
          <CommandInput aria-label="Buscar associado por nome ou clube" placeholder="Buscar por nome ou clube..." value={search} onValueChange={setSearch} />
          <div className="border-b px-3 py-2 text-xs text-muted-foreground" role="status">
            {filtered.length} de {members.length} associados
          </div>
          <CommandList aria-label="Associados disponíveis">
            <CommandEmpty>Nenhum associado encontrado. Tente outro nome ou clube.</CommandEmpty>
            <CommandGroup>
              {filtered.map((member) => (
                <CommandItem key={member.id} value={member.id} className="gap-3 py-3" onSelect={() => { onSelect(member.id); setOpen(false); setSearch(""); }}>
                  {memberLabel(member)}
                  {member.id === value && <Check className="h-4 w-4 shrink-0 text-primary" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}