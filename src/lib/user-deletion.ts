export function userDeletionError(input: {
  viewerIsAdmin: boolean;
  viewerId: string;
  targetId: string;
  targetIsActive: boolean;
  targetIsSuperAdmin: boolean;
}): string | null {
  if (!input.viewerIsAdmin) return "Apenas administradores podem excluir usuários.";
  if (input.viewerId === input.targetId) return "Você não pode excluir sua própria conta.";
  if (input.targetIsSuperAdmin) return "Um Super Administrador não pode ser excluído.";
  if (input.targetIsActive) return "Desative o usuário antes de excluí-lo.";
  return null;
}