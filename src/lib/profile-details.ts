export function canShowProfileDetails(details: unknown): details is Record<string, unknown> {
  return details !== null && typeof details === "object" && !Array.isArray(details);
}

export const PROFILE_DETAIL_FIELDS = [
  ["full_name", "Nome"], ["lions_title", "Título Leonístico"],
  ["club_name", "Clube"], ["city", "Cidade"],
  ["role_in_club", "Cargo no clube"], ["role_in_district", "Cargo no Distrito"],
  ["phone", "Telefone celular"], ["email", "E-mail"],
  ["birth_date", "Data de nascimento"], ["cpf", "CPF"], ["lion_number", "Número Lion"],
  ["cep", "CEP"], ["logradouro", "Logradouro"], ["numero", "Número"],
  ["complemento", "Complemento"], ["bairro", "Bairro"], ["estado", "Estado (UF)"],
  ["bio", "Bio"], ["status", "Situação do cadastro"], ["is_active", "Conta ativa"],
  ["access_level", "Nível de acesso"], ["onboarding_done", "Cadastro concluído"],
  ["created_at", "Cadastrado em"], ["updated_at", "Atualizado em"],
] as const;

export function profileDetailValue(key: string, value: unknown): string {
  if (typeof value === "boolean") return value ? "Sim" : "Não";
  if (value == null || value === "") return "Não informado";
  if (key === "status") return ({ approved: "Aprovado", pending: "Pendente", rejected: "Rejeitado" } as Record<string, string>)[String(value)] ?? String(value);
  if (key === "birth_date") return String(value).split("-").reverse().join("/");
  if (key === "created_at" || key === "updated_at") return new Date(String(value)).toLocaleString("pt-BR");
  return String(value);
}