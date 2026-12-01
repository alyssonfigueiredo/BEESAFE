-- Dezembro Vermelho (01/12/2026, pedido do Leandro): HIV na aba Apoio, como serviço nacional.
-- Fica de vez, não só na campanha. Contatos locais (CTA, ambulatório) só depois de conferidos por ligação.
insert into public.support_services (name, kind, phone, url, description)
select 'Disque Saúde', 'saude', '136', 'https://www.gov.br/aids',
       'Tira dúvidas sobre HIV, teste, PrEP e PEP. Gratuito'
where not exists (select 1 from public.support_services where phone = '136' and city_id is null);

insert into public.support_services (name, kind, phone, url, description)
select 'HIV: teste, PrEP e PEP no SUS', 'saude', null, 'https://www.gov.br/aids',
       'Tudo de graça. Teste sem pedido médico na UBS ou CTA. PEP em até 72 h depois de uma exposição de risco: procure UPA, pronto-socorro ou CTA o quanto antes'
where not exists (select 1 from public.support_services where name = 'HIV: teste, PrEP e PEP no SUS');
