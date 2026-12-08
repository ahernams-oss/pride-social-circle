import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";

export type ClubOption = { id: string; name: string; city: string };

type ClubPickerProps = {
  clubs: ClubOption[];
  value: string;
  onSelect: (club: ClubOption) => void;
  placeholder?: string;
  id?: string;
};

/**
 * Seletor de clube alimentado pela lista de clubes cadastrados no Distrito.
 * A busca considera nome do clube e cidade.
 */
export function ClubPicker({
  clubs, value, onSelect, placeholder = "Selecione seu clube", id,
}: ClubPickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="h-auto min-h-10 w-full justify-between text-left font-normal"
        >
          <span className="min-w-0 whitespace-normal">{value || placeholder}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar clube ou cidade..." />
          <CommandList>
            <CommandEmpty>Nenhum clube encontrado.</CommandEmpty>
            <CommandGroup>
              {clubs.map((club) => (
                <CommandItem
                  key={club.id}
                  value={`${club.name} ${club.city} ${club.id}`}
                  onSelect={() => {
                    onSelect(club);
                    setOpen(false);
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="whitespace-normal">{club.name}</div>
                    <div className="text-xs text-muted-foreground">{club.city || "Cidade não informada"}</div>
                  </div>
                  {value === club.name && <Check className="h-4 w-4 shrink-0" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
