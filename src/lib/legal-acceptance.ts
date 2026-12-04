export type LegalDocument = {
  version: string;
  manual_text: string;
  privacy_url: string | null;
  privacy_version: string | null;
  effective_date: string;
  enabled: boolean;
};

export function needsLegalAcceptance(document: LegalDocument | null, acceptedVersion: string | null) {
  return !!document?.enabled && document.version !== acceptedVersion;
}

export function canAcceptLegalDocument(document: LegalDocument | null, agreed: boolean) {
  return !!(document?.enabled && document.privacy_url && document.privacy_version && agreed);
}