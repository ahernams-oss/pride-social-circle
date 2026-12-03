ALTER TABLE public.member_registry ALTER COLUMN cpf DROP NOT NULL;
ALTER TABLE public.member_registry ALTER COLUMN lion_number DROP NOT NULL;
UPDATE public.member_registry SET cpf = NULL WHERE cpf = '';
UPDATE public.member_registry SET lion_number = NULL WHERE lion_number = '';
COMMENT ON COLUMN public.member_registry.cpf IS 'Opcional: associados importados sem CPF podem ser conferidos pelo Número Lion.';
COMMENT ON COLUMN public.member_registry.lion_number IS 'Opcional: usado na conferência quando o CPF não foi importado.';