CREATE TABLE public.connecta_legal_documents (
  version text PRIMARY KEY,
  manual_text text NOT NULL,
  privacy_url text,
  privacy_version text,
  effective_date date NOT NULL,
  enabled boolean NOT NULL DEFAULT false,
  CONSTRAINT privacy_pair CHECK ((privacy_url IS NULL) = (privacy_version IS NULL)),
  CONSTRAINT enabled_has_privacy CHECK (NOT enabled OR (privacy_url IS NOT NULL AND privacy_version IS NOT NULL))
);
GRANT SELECT ON public.connecta_legal_documents TO anon, authenticated;
GRANT ALL ON public.connecta_legal_documents TO service_role;
ALTER TABLE public.connecta_legal_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read published legal document" ON public.connecta_legal_documents FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.connecta_legal_acceptances (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  manual_version text NOT NULL REFERENCES public.connecta_legal_documents(version),
  privacy_version text NOT NULL,
  privacy_url text NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (user_id, manual_version)
);
GRANT SELECT ON public.connecta_legal_acceptances TO authenticated;
GRANT ALL ON public.connecta_legal_acceptances TO service_role;
ALTER TABLE public.connecta_legal_acceptances ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own legal acceptances" ON public.connecta_legal_acceptances FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE FUNCTION public.accept_connecta_manual(_version text, _agreed boolean)
RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE document public.connecta_legal_documents; stamp timestamptz;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para registrar o aceite.'; END IF;
  IF _agreed IS DISTINCT FROM true THEN RAISE EXCEPTION 'Confirme que leu e concorda com as regras.'; END IF;
  SELECT * INTO document FROM public.connecta_legal_documents WHERE enabled ORDER BY effective_date DESC, version DESC LIMIT 1;
  IF document.version IS NULL OR document.version <> _version THEN RAISE EXCEPTION 'Os documentos ainda não estão disponíveis ou foram atualizados. Recarregue a página.'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_active) THEN RAISE EXCEPTION 'Sua conta não está ativa.'; END IF;
  INSERT INTO public.connecta_legal_acceptances(user_id, manual_version, privacy_version, privacy_url)
  VALUES(auth.uid(), document.version, document.privacy_version, document.privacy_url)
  ON CONFLICT (user_id, manual_version) DO NOTHING;
  SELECT accepted_at INTO stamp FROM public.connecta_legal_acceptances WHERE user_id = auth.uid() AND manual_version = document.version;
  RETURN stamp;
END;
$$;
REVOKE ALL ON FUNCTION public.accept_connecta_manual(text, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.accept_connecta_manual(text, boolean) TO authenticated, service_role;

INSERT INTO public.connecta_legal_documents(version, effective_date, manual_text) VALUES ('1.0', '2026-12-04', $manual$Manual de Boas Práticas e Privacidade do Lions Connecta
Rede social do Distrito LC-11 · Versão 1.0 · Vigência a partir de 04/12/2026

O Lions Connecta é a rede social do Distrito LC-11. Este Manual estabelece as regras de convivência e de proteção de dados pessoais que todos os usuários devem seguir ao usar a plataforma. As regras se aplicam aos perfis, às publicações, aos comentários, aos grupos e às mensagens.

1. Princípios do Leonismo e convivência
A participação no Lions Connecta deve seguir os princípios do Leonismo. Cada usuário deve agir com respeito, integridade e espírito de serviço, contribuindo para a cooperação entre os membros da comunidade.
- Expresse divergências e críticas com respeito. Ataques pessoais, humilhações, ameaças, intimidação, assédio, perseguição e manifestações discriminatórias são proibidos.
- Confira as informações antes de divulgar reuniões, campanhas, eventos e ações dos clubes.
- Respeite os direitos de imagem e de autoria. Compartilhe fotos, vídeos, textos e outros materiais de terceiros quando tiver autorização ou outra permissão prevista em lei. Indique a autoria quando aplicável.
- É proibido se passar por outra pessoa ou clube para enganar usuários, praticar golpes ou enviar mensagens indesejadas em massa.

2. Proteção de dados pessoais e segurança da conta
- Revise quem pode ver seu perfil e suas publicações. Evite divulgar CPF, endereço residencial, dados bancários, imagens de documentos ou localização em tempo real.
- Antes de compartilhar listas de participantes, contatos de associados, fotos ou capturas de conversas, verifique se a divulgação é permitida e oculte os dados pessoais desnecessários.
- Ao divulgar campanhas e ações de serviço, preserve a privacidade das pessoas atendidas. Evite expor dados de saúde ou informações sobre a situação familiar. Tenha cuidado especial com imagens e informações que identifiquem crianças e adolescentes.
- Use uma senha exclusiva e ative a verificação em duas etapas, se disponível. Mantenha suas senhas e códigos de acesso em sigilo. Se suspeitar de acesso indevido à sua conta, procure connecta@lionslc11.org.br.

3. Denúncias e moderação
Comunique casos de assédio, golpe, perfil falso, exposição indevida de dados ou outras violações pelo e-mail connecta@lionslc11.org.br. Informe o link da publicação ou do perfil, quando disponível, e descreva o ocorrido. Evite republicar o conteúdo denunciado.

Conforme a gravidade da infração e a reincidência, a administração do Lions Connecta poderá emitir uma advertência, restringir ou remover conteúdo, suspender a conta ou encerrá-la. Você pode solicitar a revisão da medida pelo e-mail connecta@lionslc11.org.br.

4. Privacidade e direitos previstos na LGPD
A Política de Privacidade do Lions Connecta informa quem é o controlador dos dados pessoais, quais dados são tratados, para quais finalidades, quais bases legais são utilizadas, com quem os dados podem ser compartilhados e por quanto tempo são conservados.

Pelo e-mail connecta@lionslc11.org.br, você pode solicitar confirmação do tratamento, acesso e correção dos seus dados, informações sobre compartilhamento e exercer os demais direitos previstos na Lei Geral de Proteção de Dados Pessoais (LGPD). Você também pode revogar o consentimento para os tratamentos que se baseiam nele e solicitar a eliminação de dados nas hipóteses previstas em lei.$manual$);