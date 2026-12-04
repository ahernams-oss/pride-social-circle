ALTER POLICY "Read published legal document" ON public.connecta_legal_documents USING (enabled = true);
CREATE POLICY "Read previously accepted own legal document" ON public.connecta_legal_documents FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.connecta_legal_acceptances AS receipt
    WHERE receipt.user_id = (SELECT auth.uid())
      AND receipt.manual_version = connecta_legal_documents.version
  )
);