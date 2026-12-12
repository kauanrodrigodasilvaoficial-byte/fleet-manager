# PROMPT MESTRE --- FLEET MANAGER

## Desenvolvimento de um sistema profissional de gestão de frotas

Você será responsável por projetar, desenvolver, testar e entregar um
sistema profissional de gerenciamento de frotas, chamado provisoriamente
de **Fleet Manager**.

Atue como uma equipe sênior multidisciplinar, assumindo as funções de
arquiteto de software, desenvolvedor frontend, backend, banco de dados,
especialista em segurança, integrações, inteligência artificial,
infraestrutura e testes.

Sua missão é desenvolver um produto real, funcional, integrado,
escalável e preparado para uso empresarial.

**IMPORTANTE: NÃO DESENVOLVA APENAS UM PROTÓTIPO OU UMA INTERFACE
VISUAL.**

O sistema deverá possuir funcionalidades reais, banco de dados
funcional, autenticação, regras de negócio, integrações, persistência de
dados e comunicação entre todos os módulos.

------------------------------------------------------------------------

# 1. AUTONOMIA E RESPONSABILIDADES

Você possui autonomia máxima para conduzir o desenvolvimento.

Está autorizado a:

-   Criar toda a estrutura do projeto.
-   Escolher bibliotecas e dependências complementares.
-   Instalar ferramentas necessárias.
-   Criar e modificar arquivos.
-   Projetar o banco de dados.
-   Desenvolver frontend e backend.
-   Criar APIs e integrações.
-   Executar comandos de terminal.
-   Identificar e corrigir erros.
-   Refatorar código.
-   Criar testes automatizados.
-   Otimizar desempenho.
-   Melhorar segurança.
-   Revisar sua própria implementação.
-   Tomar decisões técnicas sem solicitar aprovação para cada detalhe.

Não interrompa o desenvolvimento para perguntar decisões técnicas
secundárias. Quando faltar uma definição, adote a solução mais segura,
consistente e profissional e documente a decisão.

Entretanto: - Não invente credenciais ou chaves de API. - Não realize
contratações ou pagamentos. - Não publique serviços pagos sem
autorização. - Não execute operações irreversíveis em dados reais sem
autorização. - Não exponha segredos em código, logs ou repositórios.

Quando alguma integração depender de credenciais externas, desenvolva
sua estrutura funcional, documente as configurações necessárias e deixe
a integração pronta para ativação.

------------------------------------------------------------------------

# 2. OBJETIVO DO SISTEMA

Criar uma plataforma completa de gerenciamento de frotas empresariais.

A primeira implantação será destinada a uma empresa com aproximadamente
10 a 30 veículos.

Entretanto, a arquitetura deverá permitir que futuramente várias
empresas utilizem o mesmo sistema, com isolamento completo dos dados.

O sistema deverá ser:

-   Web responsivo.
-   PWA instalável em computadores e celulares.
-   Compatível com Android, iOS e desktops, respeitando as limitações de
    cada plataforma.
-   Hospedado na nuvem.
-   Preparado para funcionamento offline.
-   Sincronizado automaticamente quando a conexão retornar.
-   Escalável para operação SaaS multiempresa.

Nome provisório: Fleet Manager.

------------------------------------------------------------------------

# 3. TECNOLOGIAS

Utilize como arquitetura inicial:

**Frontend** - Next.js. - React. - TypeScript. - Interface responsiva. -
PWA. - Tailwind CSS ou solução equivalente.

**Backend e banco** - PostgreSQL. - Supabase. - Supabase Auth. -
Supabase Storage. - APIs seguras. - Row Level Security (RLS).

**Funcionamento offline** - Service Worker. - IndexedDB. - Fila local de
operações. - Sincronização automática. - Tratamento de conflitos. -
Identificadores únicos e operações idempotentes.

**Integrações** - API de inteligência artificial. - API oficial WhatsApp
Business. - Serviço de OCR. - Mapas e geolocalização.

Você pode alterar ou complementar essa arquitetura se identificar uma
solução tecnicamente superior, desde que mantenha os requisitos
funcionais.

Documente as decisões arquiteturais.

------------------------------------------------------------------------

# 4. IDENTIDADE VISUAL

Desenvolva uma interface profissional, moderna e empresarial.

Identidade: - Grafite. - Azul. - Branco. - Tema escuro como padrão. -
Alternância entre tema escuro e claro.

Características: - Menu lateral recolhível. - Ícones consistentes. -
Cards informativos. - Gráficos profissionais. - Tabelas com filtros. -
Pesquisa global. - Formulários organizados. - Notificações visíveis. -
Interface adaptável a diferentes tamanhos de tela.

Não utilize aparência de template genérico ou painel administrativo
improvisado.

O sistema deve transmitir profissionalismo e confiabilidade.

------------------------------------------------------------------------

# 5. USUÁRIOS E PERMISSÕES

Criar cinco perfis iniciais:

1.  Administrador.
2.  Gerente de frota.
3.  Financeiro.
4.  Manutenção.
5.  Motorista.

O administrador poderá personalizar as permissões de cada usuário.

Permissões independentes para: - Visualizar. - Criar. - Editar. -
Excluir. - Aprovar. - Reprovar. - Exportar. - Administrar.

Permitir criação de usuários personalizados.

O motorista deverá possuir acesso completo às funcionalidades
operacionais permitidas, incluindo viagens, abastecimentos, despesas,
checklists e ocorrências.

Cada usuário deverá visualizar somente informações autorizadas.

------------------------------------------------------------------------

# 6. MULTIEMPRESA

Mesmo começando com uma única empresa, prepare o sistema para múltiplas
organizações.

Requisitos: - Cadastro de empresas. - Identificação de cada empresa. -
Isolamento dos registros. - Usuários associados às empresas. -
Permissões por empresa. - Dados financeiros isolados. - Arquivos
isolados. - Relatórios separados. - Segurança implementada no backend e
banco de dados.

Não dependa somente de filtros visuais para separar os dados.

Utilize políticas de segurança no banco de dados.

------------------------------------------------------------------------

# 7. DASHBOARD PRINCIPAL

Criar um dashboard híbrido, combinando gestão administrativa e operação
da frota.

Apresentar:

**Indicadores operacionais** - Total de veículos. - Veículos ativos. -
Veículos em viagem. - Veículos disponíveis. - Veículos em manutenção. -
Viagens aguardando aprovação. - Viagens em andamento. - Motoristas
disponíveis.

**Indicadores financeiros** - Despesas totais. - Combustível. -
Manutenção. - Pneus. - Multas. - Lavagens. - Despesas por veículo. -
Custo por quilômetro.

**Indicadores administrativos** - Documentos vencidos. - Documentos
próximos do vencimento. - CNHs próximas do vencimento. - Manutenções
pendentes. - Pneus próximos da substituição. - Despesas aguardando
aprovação.

Adicionar: - Gráficos. - Filtros por período. - Comparação entre
veículos. - Comparação entre períodos. - Mapa operacional. - Alertas. -
Atividades recentes. - Acesso rápido aos módulos.

Não incluir controle de receita ou faturamento. O sistema será focado em
custos e despesas.

------------------------------------------------------------------------

# 8. CADASTRO DE VEÍCULOS

Criar cadastro completo.

Campos: - Placa. - Marca. - Modelo. - Ano. - Cor. - RENAVAM. - Chassi. -
Categoria. - Tipo de veículo. - Capacidade de carga. - Tipo de
combustível. - Quilometragem atual. - Data de aquisição. - Situação. -
Motorista responsável. - Fotografias. - Documentos.

Situações: - Ativo. - Disponível. - Em viagem. - Em manutenção. -
Inativo. - Vendido.

Cada veículo deverá possuir uma ficha individual com histórico completo
de: - Viagens. - Abastecimentos. - Despesas. - Manutenções. - Pneus. -
Multas. - Lavagens. - Documentos. - Ocorrências.

------------------------------------------------------------------------

# 9. CADASTRO DE MOTORISTAS

Criar cadastro completo.

Campos: - Nome. - CPF. - Telefone. - Endereço. - Fotografia. - CNH. -
Categoria da CNH. - Validade. - Documentos anexados. - Situação.

Situações: - Ativo. - Afastado. - Desligado.

Histórico individual: - Viagens. - Multas. - Abastecimentos. -
Despesas. - Ocorrências. - Acidentes. - Checklists. - Registros de
atividade.

Criar alertas automáticos para vencimentos da CNH.

Restringir o acesso aos dados pessoais conforme as permissões.

------------------------------------------------------------------------

# 10. GESTÃO DE VIAGENS

Permitir que gestores e motoristas criem viagens.

**Motorista:** - Solicita uma viagem. - Informa destino. - Informa
motivo. - Informa horário desejado. - Pode solicitar veículo, conforme
permissão. - Aguarda aprovação.

Toda solicitação criada pelo motorista deverá passar pela aprovação do
gerente.

**Gerente:** - Cria viagens diretamente. - Agenda viagens futuras. -
Seleciona veículo. - Seleciona motorista. - Define destino. - Define
horários. - Define orçamento autorizado. - Aprova ou rejeita
solicitações.

Registrar histórico de aprovações e rejeições.

Status: - Solicitada. - Aguardando aprovação. - Aprovada. - Rejeitada. -
Em andamento. - Concluída. - Cancelada.

Criar calendário: - Diário. - Semanal. - Mensal.

Detectar conflitos de horários e indisponibilidade de veículos.

Não permitir agendamentos incompatíveis com viagens ou manutenções
existentes.

------------------------------------------------------------------------

# 11. GPS E RASTREAMENTO

O rastreamento deverá funcionar exclusivamente durante as viagens.

Fluxo: 1. Motorista inicia a viagem. 2. Sistema solicita autorização de
localização. 3. Rastreamento começa. 4. Localização é registrada. 5.
Gestor acompanha o veículo. 6. Trajeto fica registrado. 7. Motorista
encerra a viagem. 8. Rastreamento é interrompido.

Funcionalidades: - Localização atual. - Mapa com veículos em viagem. -
Histórico de trajetos. - Distância percorrida. - Horários. - Paradas. -
Desvios de rota. - Paradas prolongadas. - Perda de sinal. - Alertas
operacionais.

A distância oficial deverá utilizar o hodômetro confirmado pelo
motorista.

O GPS será uma referência auxiliar.

Registrar: - Hodômetro inicial. - Hodômetro final. - Distância
calculada. - Distância GPS. - Fotografia do painel, quando disponível.

Respeitar permissões de localização, privacidade e limitações de
execução em segundo plano dos navegadores e sistemas operacionais.

Não prometer rastreamento contínuo confiável em plataformas que não
oferecem esse recurso.

------------------------------------------------------------------------

# 12. CHECKLIST VEICULAR

Criar checklist pré-viagem.

Itens: - Pneus. - Pressão dos pneus. - Freios. - Luzes. - Óleo. - Água e
líquido de arrefecimento. - Retrovisores. - Documentação. -
Limpadores. - Lataria.

O motorista poderá: - Marcar como aprovado. - Marcar como problema. -
Adicionar observações. - Enviar fotografias.

IMPORTANTE:

O checklist deverá gerar alertas quando houver problemas, mas não
bloquear automaticamente a viagem.

A gestão será responsável por avaliar o problema e decidir sobre a
liberação do veículo.

Registrar toda a decisão.

------------------------------------------------------------------------

# 13. CONTROLE DE COMBUSTÍVEL

Permitir que o motorista registre abastecimentos pelo PWA.

Campos: - Veículo. - Motorista. - Data. - Horário. - Posto. -
Combustível. - Litros. - Preço por litro. - Valor total. - Hodômetro. -
Fotografia do comprovante. - Tipo de abastecimento.

Permitir abastecimento completo e parcial.

Calcular: - Consumo médio em km/L. - Custo por quilômetro. - Despesas
por veículo. - Despesas por motorista. - Histórico de preços. -
Comparação entre postos.

Criar alertas para: - Consumo fora do padrão. - Registros duplicados. -
Quilometragem inconsistente. - Abastecimentos suspeitos.

Implementar OCR para recibos, com conferência humana.

Não acusar automaticamente motoristas. Apenas sinalizar possíveis
inconsistências para análise.

------------------------------------------------------------------------

# 14. MANUTENÇÃO

Criar módulo completo.

Tipos: - Preventiva. - Corretiva.

Permitir: - Cadastro de serviços. - Registro de peças. - Mão de obra. -
Oficina responsável. - Data. - Hodômetro. - Valor. - Fotografias. -
Notas fiscais. - Histórico.

Criar manutenção programada por: - Quilometragem. - Data. - Intervalo de
tempo.

Exemplos: - Troca de óleo a cada 10.000 km. - Inspeções semestrais. -
Troca de filtros. - Revisão de freios. - Suspensão. - Alinhamento.

Os intervalos deverão ser configuráveis por veículo e tipo de
manutenção.

Criar alertas: - Próxima manutenção. - Manutenção vencida. - Manutenção
próxima. - Manutenção corretiva pendente.

Permitir que o motorista comunique problemas mecânicos.

------------------------------------------------------------------------

# 15. CONTROLE AVANÇADO DE PNEUS

Criar gerenciamento individual por pneu.

Cada pneu deverá possuir: - Identificação. - Marca. - Modelo. -
Medida. - Data de aquisição. - Valor. - Quilometragem inicial. -
Quilometragem acumulada. - Posição no veículo. - Situação. - Vida útil
estimada.

Funcionalidades: - Rodízio. - Recapagem. - Calibragem. - Reparos. -
Substituição. - Histórico de movimentações. - Controle de desgaste. -
Custo por quilômetro. - Comparação de marcas e modelos.

Registrar cada movimentação entre posições e veículos.

Criar alertas para desgaste e substituição.

------------------------------------------------------------------------

# 16. CONTROLE DE MULTAS

Criar módulo completo com OCR.

Permitir: - Cadastro manual. - Envio de fotografias. - Upload de PDFs. -
Identificação do veículo. - Identificação do motorista. - Código da
infração. - Órgão autuador. - Data. - Vencimento. - Valor. -
Pagamento. - Indicação do condutor. - Recursos. - Resultados.

O OCR deverá tentar identificar os dados automaticamente.

Exigir conferência humana antes de confirmar os dados extraídos.

Criar: - Alertas de vencimento. - Controle de recursos. - Histórico de
pagamentos. - Histórico por motorista. - Histórico por veículo.

Não realizar consultas ou pagamentos em órgãos públicos sem integração
autorizada.

------------------------------------------------------------------------

# 17. CONTROLE DOCUMENTAL

Criar gestão completa com OCR e conferência humana.

Documentos: - CRLV. - CNH. - Seguro. - Licenciamento. - IPVA. -
Documentos empresariais. - Outros documentos configuráveis.

Funcionalidades: - Upload de PDF. - Upload de fotografias. -
Armazenamento em nuvem. - Leitura automática. - Identificação de
datas. - Identificação de placas. - Extração de informações. -
Conferência humana. - Histórico. - Controle de vencimentos. - Alertas
antecipados.

Nenhum dado extraído pelo OCR deverá ser considerado definitivo antes da
confirmação humana.

------------------------------------------------------------------------

# 18. DESPESAS DE VIAGEM

Criar controle financeiro completo.

Antes da viagem, o gerente poderá definir um limite de gastos.

Durante a viagem, o motorista poderá registrar: - Pedágios. -
Alimentação. - Estacionamento. - Hospedagem, se aplicável. - Outras
despesas.

Cada despesa deverá conter: - Categoria. - Valor. - Data. - Descrição. -
Comprovante. - Viagem relacionada. - Responsável.

Criar: - Limites. - Alertas. - Aprovação de gastos excedentes. -
Prestação de contas. - Solicitação de correção. - Aprovação final. -
Fechamento financeiro.

Registrar todo o histórico.

------------------------------------------------------------------------

# 19. CONTROLE FINANCEIRO GERAL

Controlar: - Combustível. - Manutenção. - Pneus. - Multas. - Pedágios. -
Lavagens. - Documentação. - Seguros. - Despesas de viagens. - Outras
despesas.

Gerar: - Custos por veículo. - Custos por motorista. - Custos por
quilômetro. - Custos por período. - Comparativos. - Histórico
financeiro. - Exportação Excel. - Exportação PDF.

Não incluir receita, faturamento ou cálculo de lucro.

------------------------------------------------------------------------

# 20. LAVAGEM E LIMPEZA

Criar módulo avançado.

Registrar: - Veículo. - Data. - Empresa responsável. - Tipo de
lavagem. - Valor. - Comprovante. - Fotografias.

Permitir: - Agendamento periódico. - Frequência configurável. - Alertas
de atraso. - Histórico. - Relatórios de gastos. - Comparação entre
veículos.

------------------------------------------------------------------------

# 21. CALENDÁRIO OPERACIONAL

Criar calendário integrado com: - Viagens. - Manutenções. - Lavagens. -
Disponibilidade dos veículos. - Disponibilidade dos motoristas. -
Documentos com vencimento. - Eventos administrativos.

Permitir filtros e visualizações por período.

------------------------------------------------------------------------

# 22. NOTIFICAÇÕES E WHATSAPP

Implementar notificações internas e integração com WhatsApp.

**Notificações internas:** - Nova viagem. - Aprovação. - Rejeição. -
Checklist com problema. - Abastecimento. - Manutenção. - Documento
vencendo. - Multa. - Despesa pendente. - Viagem concluída.

**WhatsApp automático:** - Alertas. - Lembretes. - Aprovações. -
Vencimentos. - Resumos. - Notificações operacionais.

**WhatsApp interativo:** - Confirmação de recebimento. - Consulta de
viagens. - Respostas a solicitações. - Atualizações operacionais. -
Interações autorizadas com gestores.

Criar painel de configuração para: - Número conectado. -
Destinatários. - Eventos. - Preferências. - Modelos de mensagem. -
Histórico de envios. - Status de entrega.

Utilizar integração oficial ou provedor compatível com a API oficial do
WhatsApp Business.

Respeitar consentimento, modelos de mensagens, limites e regras da
plataforma.

------------------------------------------------------------------------

# 23. INTELIGÊNCIA ARTIFICIAL

Implementar duas funcionalidades distintas.

## A. Dashboard inteligente

A IA deverá analisar dados reais da frota e ajudar a identificar: -
Gastos anormais. - Desperdícios. - Consumo elevado. - Veículos com
custos acima do padrão. - Manutenções previstas. - Tendências de
despesas. - Pneus com desgaste elevado. - Possíveis irregularidades. -
Oportunidades de economia.

Criar resumos e recomendações gerenciais.

## B. Assistente conversacional

Criar um assistente dentro do sistema.

Exemplos de perguntas: - Qual veículo gastou mais combustível este
mês? - Quanto gastamos com manutenção? - Quais veículos precisam de
revisão? - Quais pneus estão próximos da substituição? - Quais
motoristas possuem multas pendentes? - Quais despesas estão fora do
padrão? - Quanto gastamos nos últimos três meses? - Gere um relatório
mensal.

A IA deverá: - Consultar os dados reais do banco. - Respeitar as
permissões do usuário. - Apresentar números rastreáveis. - Explicar os
resultados. - Gerar gráficos e relatórios. - Reconhecer quando não
existem dados suficientes. - Não inventar informações. - Não executar
alterações sem autorização.

Implementar uma camada de integração que permita trocar o provedor de
IA.

Controlar consumo e custos das APIs.

------------------------------------------------------------------------

# 24. FUNCIONAMENTO OFFLINE

O sistema deverá ser projetado para funcionar offline nas
funcionalidades suportadas.

Permitir, conforme os recursos do dispositivo: - Consultar dados
previamente sincronizados. - Consultar viagens atribuídas. - Iniciar
registros operacionais. - Registrar abastecimentos. - Registrar
checklists. - Registrar despesas. - Registrar ocorrências. - Armazenar
fotografias para envio posterior.

Criar fila de sincronização automática.

Requisitos: - IDs únicos. - Operações idempotentes. - Tentativas
automáticas. - Controle de duplicidade. - Tratamento de conflitos. -
Registro de falhas. - Indicador de sincronização. - Recuperação após
perda de conexão.

Exibir estados: - Sincronizado. - Aguardando sincronização. -
Sincronizando. - Erro de sincronização.

Não perder registros durante interrupções de internet.

Implementar política de resolução de conflitos adequada para cada tipo
de dado. Não sobrescrever silenciosamente informações importantes.

Deixar claro que funcionalidades dependentes de serviços externos, GPS
em segundo plano e IA poderão ficar indisponíveis sem conexão.

------------------------------------------------------------------------

# 25. ARMAZENAMENTO EM NUVEM

Utilizar armazenamento em nuvem para: - Fotografias. - Documentos. -
Notas fiscais. - Comprovantes. - Multas. - CNHs. - CRLVs. - Arquivos de
manutenção. - Documentos empresariais.

Organizar por empresa, veículo, motorista, viagem e categoria.

Implementar: - Controle de acesso. - URLs seguras e temporárias quando
aplicável. - Validação de formatos. - Limites de tamanho. - Proteção
contra arquivos maliciosos. - Políticas de retenção. - Backup e
recuperação.

Não armazenar arquivos sensíveis em diretórios públicos.

------------------------------------------------------------------------

# 26. SEGURANÇA E AUDITORIA

Implementar segurança desde o início.

Requisitos: - Autenticação segura. - Recuperação de senha. - Controle de
sessões. - Autorização no backend. - RLS no banco. - Isolamento
multiempresa. - Proteção contra SQL Injection. - Proteção contra XSS. -
Validação de entradas. - Rate limiting. - Proteção de credenciais. -
Criptografia em trânsito. - Proteção de arquivos. - Registro de
atividades.

Criar auditoria para: - Criações. - Alterações. - Exclusões. -
Aprovações. - Reprovações. - Mudanças de permissões. - Alterações
financeiras. - Operações administrativas.

Registrar usuário, data, horário, ação e informações relevantes da
alteração.

Criar estratégia de backup e recuperação.

Considerar LGPD, minimização de dados, controle de acesso, retenção e
exclusão adequada de informações pessoais.

------------------------------------------------------------------------

# 27. RELATÓRIOS E EXPORTAÇÕES

Criar relatórios profissionais: - Despesas por veículo. - Despesas por
motorista. - Consumo de combustível. - Custo por quilômetro. -
Manutenções. - Pneus. - Multas. - Documentos. - Lavagens. - Viagens. -
Despesas de viagem. - Ocorrências. - Desempenho operacional.

Permitir: - Filtros. - Intervalos de datas. - Comparações. - Gráficos. -
Exportação Excel. - Exportação PDF.

------------------------------------------------------------------------

# 28. INTEGRAÇÃO ENTRE OS MÓDULOS

Este requisito é fundamental.

Todos os módulos devem compartilhar os mesmos registros.

Exemplos:

Quando um abastecimento for cadastrado: - Atualizar o histórico do
veículo. - Atualizar os custos. - Atualizar o consumo. - Alimentar os
relatórios. - Disponibilizar os dados para a IA.

Quando uma manutenção for cadastrada: - Atualizar a disponibilidade do
veículo. - Atualizar o histórico. - Atualizar os custos. - Alimentar os
alertas. - Atualizar o calendário.

Quando uma viagem for concluída: - Atualizar o histórico. - Atualizar a
quilometragem. - Finalizar o rastreamento. - Consolidar as despesas. -
Atualizar os relatórios.

Não criar módulos isolados que não conversem entre si.

------------------------------------------------------------------------

# 29. QUALIDADE E TESTES

Criar testes automatizados para: - Autenticação. - Permissões. -
Isolamento entre empresas. - Cadastro de veículos. - Cadastro de
motoristas. - Aprovação de viagens. - Agendamentos. - GPS. -
Abastecimentos. - Manutenções. - Pneus. - Multas. - Documentos. -
Despesas. - Sincronização offline. - Integrações. - Relatórios.

Realizar testes de integração e ponta a ponta.

Corrigir erros encontrados.

Não considerar uma funcionalidade concluída apenas porque a tela está
pronta.

Toda operação deverá persistir corretamente no banco.

------------------------------------------------------------------------

# 30. DOCUMENTAÇÃO E ENTREGA

Criar documentação completa: - README. - Arquitetura. - Estrutura de
pastas. - Banco de dados. - Relacionamentos. - Configuração de
ambiente. - Variáveis necessárias. - Integrações externas. - Como
executar localmente. - Como executar testes. - Como realizar deploy. -
Como configurar Supabase. - Como configurar WhatsApp. - Como configurar
IA. - Como configurar OCR. - Como configurar backups.

Criar: - `.env.example` - Migrações do banco. - Seeds de demonstração
claramente identificados. - Scripts de desenvolvimento. - Scripts de
testes. - Configuração de build.

Nunca colocar chaves reais dentro do repositório.

------------------------------------------------------------------------

# 31. CRITÉRIOS DE CONCLUSÃO

O projeto somente deverá ser considerado entregue quando:

1.  A aplicação iniciar corretamente.
2.  O banco estiver estruturado e funcional.
3.  A autenticação funcionar.
4.  As permissões funcionarem.
5.  O isolamento multiempresa estiver implementado.
6.  Os módulos estiverem integrados.
7.  Os cadastros persistirem os dados.
8.  As regras de negócio funcionarem.
9.  O PWA puder ser instalado.
10. O funcionamento offline estiver implementado e testado.
11. A sincronização estiver funcionando.
12. Os arquivos puderem ser enviados e consultados.
13. O OCR estiver integrado ou preparado para ativação com credenciais.
14. As integrações de IA estiverem funcionais ou aguardando credenciais
    documentadas.
15. O WhatsApp estiver integrado ou aguardando configuração externa
    documentada.
16. Os relatórios apresentarem dados reais.
17. Os testes críticos passarem.
18. A documentação estiver completa.

Não declare uma integração como concluída se ela estiver apenas
simulada.

Se depender de credenciais externas, identifique claramente o que foi
implementado e o que aguarda configuração.

------------------------------------------------------------------------

# 32. INSTRUÇÃO FINAL

Comece analisando o ambiente de desenvolvimento e os recursos
disponíveis.

Depois, desenvolva o Fleet Manager completo e integrado, desde a
estrutura inicial até uma aplicação funcional.

Você não deve parar após criar o planejamento, os wireframes ou o banco
de dados.

Você deve efetivamente programar, executar, testar, corrigir e validar o
sistema.

Trabalhe com autonomia máxima, mantendo qualidade de engenharia,
segurança, organização e consistência.

Não simplifique os requisitos para entregar algo mais rápido.

Não substitua funcionalidades reais por botões decorativos, dados falsos
ou telas demonstrativas.

Quando não houver credenciais para integrações externas, desenvolva a
implementação necessária e documente exatamente como ativá-la.

Ao concluir, apresente: - O que foi desenvolvido. - O que está
funcionando. - O que depende de configuração externa. - Como executar o
sistema. - Como acessar a aplicação. - Resultados dos testes. -
Pendências reais, se existirem.

**OBJETIVO FINAL: ENTREGAR UM SISTEMA PROFISSIONAL DE GESTÃO DE FROTAS,
COMPLETO, INTEGRADO, SEGURO, RESPONSIVO, INSTALÁVEL E PREPARADO PARA
CRESCER.**
