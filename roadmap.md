# LCP — página inicial
- [x] Confirmar dados reais: inicial LCP p75 6.210 ms (275 leituras), FCP p75 2.501 ms (304 leituras), de 15 a 22/12/2026.
- [x] Antecipar fonte e avatar padrão apenas na inicial; avatar como imagem prioritária com dimensões e recuperação de foto indisponível, sem alterar permissões.
- [x] Compilação OK; inicial conectada/desconectada em 1280 px e conectada em 366 px conferidas; imagem prioritária carregada, recuperação de foto indisponível e ausência de transbordamento confirmadas. Medições locais não demonstram ganho no p75 real.
- [ ] Publicar e aguardar novas leituras de visitantes para comparar o LCP real após os ajustes.

# Socorristas nos relatórios
- [x] Preservar Sim/Não na fusão e importação por ID; arquivos antigos ou células vazias preservam o valor. Coluna adicionada e função de importação implantada, sem mudar permissões.
- [x] Incluir ativos por divisão no resumo CMD, estatísticas salvas e exportação de integrantes; leituras de integrantes paginadas, formulário agrupa por ID de divisão.
- [x] Formatar Socorristas no Excel CMD (nomes B:G, subtotal H, total com fórmula, bordas e quebra de linha) e reconhecer o bloco na macro. 39 testes passaram; Excel gerado pelo código da função com 16 socorristas de teste conferido e recalculado sem erros. Funções implantadas; compilação OK.
- [x] Conferir arquivos reais B913B9C063C30391DC03_56.xls + B913B9C063C30399CC93_56.xls: fusão com 168 integrantes, zero IDs não encontrados e dois socorristas (França A+ / Caçapava; Sprovieri / Extremo Sul SJC). Nenhuma carga real regravada.
- [ ] Conferir exportação real pela interface: sessão de Marcelo é redirecionada de Relatórios por falta de permissão, sem ampliá-la. Publicar a tela e reimportar os dois arquivos para preencher o campo que antes não era armazenado.

# PD — conclusão em qualquer etapa
- [x] Conclusão com parecer obrigatório em qualquer etapa após emissão; responsável e etapa registrados no servidor, original e permissões preservados. 14 testes passaram; sessão de Marcelo concluiu PD temporário em análise, sem encaminhamento, e reabriu o parecer no histórico. Parecer vazio e nova conclusão bloqueados; janela conferida em 360/1280 px, sem erros. Teste removido; PD 002/2026 permanece em elaboração, intacto. Falta publicar a tela no portal.

# Gestão ADM — transferência de entrada
- [x] Gestão ADM (consolidação A+B), prévia compartilhada, importação administrativa, atualização/reativação/transferência explícita e histórico de movimentos revisados por leitura de código. Atualizações e transferências aceitam origem autorizada OU destino cadastrado no escopo; reativações/novos já usam destino, remoções preservam origem. Administração passou a comparar IDs globais; leitura de integrantes paginada. Sem novos jobs ou alteração de políticas.
- [x] Função implantada; 18 testes passaram (entrada VP2→VP1, destino externo bloqueado, divisão, identidade e prévia). Sessão real de Marcelo/Comando atualizou somente Mathias 57371 para VP1/Extremo Sul SJC/Full VIII; leitura e auditoria confirmadas, tentativa de atribuir a operação a outro usuário bloqueada (403). Caminho Grau V validado em testes da regra, não em envio real com sessão Grau V. Falta publicar as mudanças da tela administrativa; correção da confirmação já vale no portal.

# Agenda — restrição dos eventos especiais
- [x] Garantir no servidor que Caveira/Lobo/Ursinho identificado na revisão também fique explícito no evento salvo, com metadado de restrição e cinco testes; funções implantadas.
- [x] Corrigir o Pub Insano Caveira VP1 de 18/12 já criado: título e metadado atualizados no Google; conta sem vínculo Caveira recebeu o evento como oculto e nova criação foi barrada como duplicidade (409), sem criar outro evento.

# Formulários globais
- [x] Corrigir leitura dos globais entre regionais e marcar INSIGHTS como global; conta autorizada do diretor do Litoral Norte confirmou listagem e abertura de INSIGHTS, PD e Aviso de Deslocamento, sem alterar acesso às respostas.

# Relatório CMD — ações sociais
- [x] Corrigir sobreposição: passivo usava sete dias em períodos CMD de dez dias; intervalos agora separados e IDs já salvos excluídos mesmo com flag pendente (153 registros históricos encontrados, oito na janela atual). Leituras paginadas, sem alteração de registros históricos ou permissões; seis testes passaram em UTC e São Paulo.
- [x] Botão de excluir com contraste, borda, nome acessível e 44 px; conferido em 360/1280 px, remoção local confirmada sem envio. Compilação OK. Conta atual sem integrante ativo vinculado impede conferir carregamento automático real; falta publicar a tela no portal.

# Cadastro único no primeiro acesso
- [x] Encaminhar e-mail e pedido de análise pelo WhatsApp ao perfil Marcelo Pacheco quando não houver administrador regional disponível; oito testes passaram e cadastros pendentes reais sem regional retornaram Marcelo nos dois canais. Função implantada; nenhuma mensagem real enviada, nenhuma liberação automática ou permissão ampliada.
- [x] Reunir nome de colete, telefone obrigatório e Instagram opcional com opção de não informar; endpoint autenticado salva tudo junto e mantém aprovação existente; sete testes passaram.
- [x] Gravação na conta existente confirmada em HTTP 200 sem mudar contatos, retorno ao início sem aviso e tela em 360/1280 px conferida; sem transbordamento ou erros de compilação. Cadastro com uma nova conta Google não exercitado; falta publicar a tela no portal.

# Agenda — visitantes externos
- [x] Externos usam exclusão pelo ID da presença, integrantes mantêm justificativa/ausência; seis testes passaram e inclusão/exclusão autenticada de visitante de teste confirmada na tela e no banco, preservando R.pirata e demais presenças reais. Falta publicar a tela no portal.

# Divergência do Gigante — registro 129666
- [x] Vínculos do registro 129666 e perfil corretos na VP2, mas divisão em texto VP1; snapshot de 03/11 correto e de 08/11 divergente, sem auditoria suficiente para atribuir a uma operação específica. Nenhuma outra divergência real entre divisão e vínculo nos ativos (CMD tem apenas diferença de formato).
- [x] Textos de Gigante corrigidos, trigger mantém rótulos coerentes com IDs consistentes; presença usa ID primeiro e leituras paginadas. 12 testes passaram; busca e detalhes conferidos autenticados. Presença antiga no Bonde VP1 preservada, sem criar ou excluir registros para teste.

# Conferência da carga de integrantes
- [x] Cargas de integrantes usam ID global mesmo com mudança de nome/regional; removidos mantêm escopo da carga. Leitura paginada e recuperação ambígua de ID entre arquivos bloqueada; 11 testes passaram, incluindo Gigantes de Vale 2/Centro SJC. Falta publicar e reprocessar os arquivos reais.
- [x] Identificação por ID: removido retorno por nome, ID explícito da planilha preservado e proteção antes de qualquer gravação para conferências antigas. Homônimos testados; função implantada e pedido autenticado com IDs divergentes bloqueado (400), cadastro permaneceu intacto. Reprocessar arquivos da VP3 após publicar a tela.
- [x] Remover cortes de nomes, divisão, cargo e dados de retorno; separar Antes e Depois e usar listas com largura limitada e rolagem vertical. Dois testes passaram; exemplos longos conferidos em 360 e 1280 px sem cortes ou rolagem horizontal. Carga real VP3 não refeita; falta publicar.

# Pesquisa de Satisfação — relatórios e ciclos
- [x] Preparar plano com reutilização do painel, análises e permissões.
- [x] Implementar PDF gerencial, fechamento/revisões com prévia e armazenamento imutável; histórico e comparações numéricas/proporções por título normalizado.
- [x] 23 testes passaram; PDF real da Vale I (104/167) e oito páginas conferidos; corrigidas repetições e datas. Conta Comando não pode fechar (403); funções implantadas e compilação sem erros.
- [x] Adicionar marca d’água com o brasão original fornecido, sem QR e margem externa branca.
- [ ] Conferir aba em celular/computador, fechamento/revisão oficiais e concorrência: sessão disponível não acessa a página Relatórios nem tem cargo autorizado para fechar.
- [ ] Concluir alinhamento semântico dos temas e independência das consultas históricas da planilha; implementação atual documentada em docs/pesquisa-ciclos-entrega.md.

# Aviso de Deslocamento
- [x] Permitir envio ao próprio WhatsApp nos três tipos quando nenhum responsável tiver telefone; responsáveis existentes preservados. 16 testes passaram; três opções conferidas autenticadas, aviso temporário salvo (201), telefone/link próprios e histórico confirmados, teste removido. Celular e computador conferidos; falta publicar.
- [x] Renomear formulário e manter Protocolo de viagem; adicionar avisos dentro da regional e entre regionais, sem data/hora.
- [x] Preservar histórico e permissões; filtrar por tipo, mês ou período; quatro testes passaram e tela autenticada conferida em desktop e celular sem transbordamento.
- [x] Conferir envio e leitura de um novo aviso: sessão CMD sem responsável usou a alternativa ao próprio WhatsApp; aviso temporário salvo e lido no histórico, link próprio confirmado sem enviar mensagem real e registro de teste removido. Falta publicar a tela no portal.

# Históricos de Treinamento e Estágio
- [x] Adicionar filtro pelo cargo treinado/estagiado, preservando os demais filtros e acesso; filtros conferidos na sessão autenticada e no celular de 360 px sem rolagem horizontal.
- [x] Exportar todo o histórico autorizado para Excel; downloads reais conferidos (9 treinamentos e 26 estágios, incluindo andamento/concluídos e todos os cargos). Quatro testes passaram; falta publicar a tela no portal.

# Agenda — filtro regional
- [x] Manter eventos do Comando ao selecionar uma regional, preservando filtro de mês e acesso a eventos especiais; seis testes passaram e Agenda autenticada confirmou Coletamento CMD em 22/11 junto com VP1. Falta publicar a alteração no portal.

# Pendências de PD
- [x] Restringir aviso ao Diretor responsável da divisão e ao Diretor/Operacional Regional Grau V da regional correspondente; servidor valida cargo/vínculo/matriz, sem avisos antigos. Dez regras de acesso e sete testes de PD passaram; sessão Comando recebeu zero avisos.
- [ ] Conferir cartão com um PD pendente na sessão de um responsável: sessão disponível é Comando e corretamente não recebe avisos; falta publicar a mudança da janela no portal.

# Histórico de movimentações
- [x] Reforçar saldo regional: afastados continuam integrantes; transferências internas e retornos de afastamento ficam somente no detalhamento divisional. 30 testes passaram e leitura mensal real conferida; validação visual continua bloqueada pelo acesso da sessão a Relatórios.
- [x] Painkiller ativo em Caçapava II/Vale 1: transferência de 28/09 estava salva em outubro; filtrar lançamentos datados pelo mês real sem apagar o registro. Leitura autenticada confirmou exclusão de outubro e 27 testes passaram; exportação atualizada.
- [x] Preservar lançamentos manuais e contar uma única vez o mesmo movimento encontrado depois automaticamente; testes para Helom e Júlio.
- [x] Separar transferências internas (saldo regional zero) de entradas/saídas efetivas; leitura real confirmou Júlio em 21/10, Minero e Helom uma vez cada.
- [x] Capturar entradas novas, saídas, transferências, reativações e afastamentos/retornos em todas as fontes, com paginação; leitura autenticada real retornou 1.277 movimentos.
- [x] Testar as categorias e o resumo mensal: 25 testes passaram; exportação atualizada.
- [ ] Conferir histórico e resumo pela interface: a sessão disponível é redirecionada de Relatórios para início; nenhuma permissão ampliada.

# Relatório CMD — movimentações mensais
- [x] Resumo, meta e exportação usam a leitura mensal compartilhada: leitura autenticada real confirmou Minero/Centro SJC e Helom/Extremo Norte SJC uma vez cada; 11 testes passaram e função de exportação implantada.
- [ ] Validar resumo e arquivo exportado pela interface: a sessão disponível é redirecionada para início ao abrir Relatórios, por falta de acesso à tela; nenhuma permissão foi ampliada.
- [x] Consultar as movimentações do mês de referência sem alterar os demais itens do período; consultas paginadas.
- [x] Incluir afastamentos/retornos e incorporar deltas sem apagar edições manuais.
- [x] Testar limites de mês, virada de ano, retornos e atualização incremental: 7 testes passaram.
- [ ] Conferir movimentações reais na tela: a conta autenticada disponível não retornou integrante ativo vinculado, impedindo carregar divisão e formulário; precisa de sessão de responsável vinculado.

# Frequência — pesos por tipo de evento
- [x] Graduação com o mesmo peso do Coletamento (1,0).
- [x] Ligar o tipo do evento ao peso automaticamente (gatilho no banco).
- [x] Preencher o peso dos eventos que já existem.
- [x] Tirar o Combate do cálculo da frequência.
- [x] Teste da regra de peso/combinação.

# Gestão ADM — Treinamentos
- [x] Aba Encerramento: listar do treinamento mais antigo ao mais novo (os mais próximos de encerrar primeiro).

# Gestão ADM — Estágios
- [x] Aba Encerramento: listar do estágio que vence primeiro para o que vence por último (4 testes e ordem conferida na tela).


# Pesquisa de satisfação pública
- [x] Relatório: comparar respostas com efetivo ativo por escopo e destacar meta de 80%; 13 testes passaram e leitura real confirmou 59/167 na Vale 1.
- [ ] Conferência visual autenticada do indicador: conta de teste bloqueada pela permissão da página Relatórios; nenhuma permissão alterada.
- [x] Preservar formulário fornecido em rota pública isolada e adaptada para celulares.
- [x] Integrar leitura de estrutura e gravação anônima na planilha existente pelo servidor.
- [x] Testar validações, seleção dinâmica e envio com leitura de confirmação.
- [x] Recriar os títulos das colunas se a planilha for limpa; criar planilha nova se ela for apagada.

# Expansão — retorno da divisão
- [x] Trocar baixa do DD por resultado e observação opcional enviados ao DR por WhatsApp, sem mudar o status.
- [x] Gravação e retirada conferidas com ficha temporária; DR viu retorno na pendência e na ficha. Baixa direta do DD bloqueada e RPC recusou remetente DR; sete testes passaram, janelas conferidas em 360/1280 px. Mensagem pronta conferida sem envio real, ficha e logs de teste removidos. Falta publicar a tela no portal.

# Central de Pagamentos — preparação de produção
- [x] Configurações, datas e avisos isolados por ambiente; endereço de produção separado, histórico preservado.
- [x] Controle exclusivo e primeira cobrança fixa preparados, sem autorização nem geração real; tela DR conferida em computador/celular. Bala consulta e outra regional bloqueada na tela/servidor.
- [x] 40 testes passaram; Pix e reembolso total de teste confirmados por Webhook. Tarifas não documentadas na consulta Orders, mantidas indisponíveis; parcial/expiração/divergência sem provocação externa nesta rodada. Relatório em docs/pagamentos-preparacao-producao.md.
- [x] Credenciais de produção cadastradas pelo formulário seguro; consulta autenticada à conta aceita (Brasil), sem geração real.
- [ ] Webhook de produção: endereço separado disponível na configuração; assinatura ainda não comprovada por aviso recebido. Primeira cobrança real e validação ponta a ponta aguardam autorização expressa do Diretor Regional.

# Loja Virtual por campanhas
- [x] Loja em Formulários (Campanhas disponíveis / Meus pedidos), Gestão ADM > Loja Virtual (Pagamentos, Vendas, Distribuição), avisos na caixa de pendências, exportações.
- [x] Fluxo conferido em campanha de teste: pedido, Pix, confirmação por Webhook, novo Pix após vencimento, cancelamento, Reserva Regional, consolidação do lote, entrega parcial; permissões conferidas com ADM Regional, Diretor de Divisão, integrante comum e diretor de outra regional.
- [x] Vendas reais autorizadas em 11/12/2026; campanha do boné aberta pelo Diretor Regional. Pedido real ensaiado no banco e desfeito (R$ 116,00 por 2 un.; recusas de outra regional, valor divergente, outro módulo e interruptor desligado).
- [ ] Registro de entrega por outros cargos aguarda autorização. Falta publicar a tela.
- [ ] Não conferido ao vivo: Diretor de Divisão vendo pedidos da própria divisão (só por teste de regra), reembolso e pagamento após cancelamento.
- [x] Campanhas de teste arquivadas e fora das listagens (conferido na tela); título do cartão de pagamento real virou "Pagamento via Pix" (não conferido na tela). Primeiro pedido real BON-000001 (R$ 116,00) confirmado pelo Webhook de produção.

# Métricas — sinalização oficial
- [x] Aplicar faixas compartilhadas nas telas pertinentes de Gestão ADM, formulário/resumo CMD, comparação de evolução e aba Relatório; sem alterar cálculos ou acesso.
- [x] Incluir classificação e legendas no Excel CMD, preservando contas e acesso; arquivo gerado pelo código real com dados fictícios, reaberto e cores/valores conferidos.
- [x] Onze testes de faixas e 26 testes de movimentações passaram; Gestão ADM conferida em 1280 e 366 px, compilação OK; exportação implantada.
- [ ] Conferir formulário/resumo CMD, Evolução e download real pela interface: sessão disponível de Marcelo é bloqueada na página Relatórios; não ampliar permissões.
