export function canBulkApproveRegistration(status: string, matched: boolean | undefined): boolean {
  return status === "pending" && matched === true;
}