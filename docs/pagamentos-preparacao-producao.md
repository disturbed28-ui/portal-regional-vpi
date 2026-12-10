# Central de Pagamentos — preparação para produção

## Resultado comprovado em 10/12/2026
- Produção não autorizada, novas cobranças reais desabilitadas, nenhuma cobrança real criada.
- Cinco cobranças anteriores de teste preservadas. Novo teste de R$ 1,00 (PGA0906F0E1111) gerado e confirmado pelo Webhook em 22:26:48 UTC, com um único aviso ao módulo de origem.
- Reembolso total desse novo teste solicitado pelo endpoint oficial `POST /v1/orders/{order_id}/refund`; confirmado pelo Webhook em 22:27:16 UTC. O histórico e a tela registram Pagamento reembolsado.
- Diretor Regional VP1: configuração de produção disponível; habilitação e primeira cobrança real bloqueadas na tela e com resposta 403 no servidor. Conferido em computador e celular (366 px), sem transbordamento nem erro de execução.
- Bala: consulta autorizada, abas Configuração/Teste ausentes; configuração, habilitação e cobranças administrativas/reais recusadas com 403. Lê o teste reembolsado na tela.
- Diretor de outra regional: área financeira ausente; resumo, configuração e cobrança real recusados com 403.
- RLS habilitada nas tabelas financeiras; sem políticas de acesso direto. Leituras diretas autenticadas de Bala retornaram vazio; chamada direta ao controle financeiro recusada com 403.
- Avisos, datas de comunicação e configuração separados por ambiente; logs de produção vazios, sem os avisos de teste. Endereço de produção implantado e pedido sem assinatura recusado com 400.
- 40 testes automáticos passaram, incluindo autorização, valor fixo de R$ 1,00, isolamento, reembolso, expiração e divergência.
- Consulta aos logs de payments-admin, create-pix-payment e mercadopago-webhook não encontrou entradas com erro durante a conferência.

## Configuração manual no Mercado Pago
1. Entre no portal com a conta Diretor Regional Vale I.
2. Abra Gestão ADM → Pagamentos → Configuração; escolha Produção — dinheiro real e use Copiar endereço no quadro Endereço para avisos (Webhook). Este é o endereço HTTPS exato da função de produção, separado do endereço de teste.
3. No Mercado Pago Developers, abra Sua integração → Webhooks → Modo de produção; cole o endereço copiado e selecione somente Order (Mercado Pago). Salve e copie a Assinatura secreta de produção.
4. Abra Credenciais de produção na mesma aplicação; copie o Access Token (não a Public Key).
5. Cadastre no formulário seguro MP_PROD_ACCESS_TOKEN e MP_PROD_WEBHOOK_SECRET. Nunca envie os valores pelo chat.
6. Cadastrar credenciais não autoriza nem gera dinheiro real. Após configuração e autorização expressa, será feita a validação da primeira cobrança real de R$ 1,00. O controle do Diretor Regional continuará sendo necessário.

## Tarifas e líquido
A referência oficial da consulta de Orders não documenta `fee_details` nem `net_received_amount` para esta integração. Não foi comprovada uma correspondência consultável entre o ID alfanumérico PAY da Orders e o ID numérico da Payments API; não será feito acesso especulativo nem estimativa. Os valores continuam Não disponível enquanto não forem retornados por uma fonte oficial autenticada para a cobrança. A primeira cobrança real poderá fornecer evidência para definir uma consulta complementar segura.

## Limitações e próximas validações
- Credenciais de produção cadastradas pelo formulário seguro. Consulta autenticada à conta aceita pelo Mercado Pago (Brasil); produção permanece bloqueada. Assinatura do Webhook de produção ainda não validada por aviso recebido.
- Primeira cobrança real depende de autorização expressa; não foi gerada.
- Reembolso total testado na API oficial de teste. Reembolso parcial, expiração provocada e divergência financeira estão cobertos por testes da regra, não foram provocados no Mercado Pago nesta rodada. A cobrança antiga expirada foi preservada; não se alterou prazo nem valor artificialmente.
- Desabilitar novas cobranças não bloqueia leitura, Webhook ou conciliação. A prova com pagamento real já existente continua pendente da primeira cobrança autorizada.
- Nenhum formulário comercial foi desenvolvido. Publicar as alterações da tela para disponibilizá-las em vp1.app.br; funções e controles do servidor já foram implantados.

## Referências oficiais consultadas
- https://www.mercadopago.com.br/developers/pt/docs/checkout-api-orders/integration-test/pix.md
- https://www.mercadopago.com.br/developers/pt/docs/checkout-api-orders/payment-management/refunds-cancellations
- https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-api/get-order/get

## Liberação de 10/12/2026 (22:53 UTC)
- Autorização expressa do Diretor Regional registrada: trava de implantação liberada e produção autorizada no banco. O interruptor "Novas cobranças reais" segue desligado até o Diretor Regional ligá-lo na tela.
- O banco continua aceitando em produção somente a primeira cobrança real de R$ 1,00 (origem única, Diretor Regional VP1). Qualquer outra cobrança real exige nova etapa e nova autorização.
- Pendente: gerar e pagar a cobrança de R$ 1,00 e comprovar a confirmação pelo Webhook de produção.
