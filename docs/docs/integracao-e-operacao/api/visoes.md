---
sidebar_position: 12
---

# Visões

A plataforma de Visão processa imagens associadas a eventos dos dispositivos e
acrescenta informações de visão computacional ao evento. Conforme os casos de
uso habilitados para a operação, uma mesma imagem pode ser analisada por mais de
um modelo. Os resultados podem ser entregues à integração por webhook.

Esta página apresenta o fluxo, os recursos, o envio de imagens para treinamento
facial e a interpretação do resultado. A disponibilidade depende da
configuração do ambiente, dos modelos e dos serviços contratados para o tenant.

## Recursos e casos de uso

Um **caso de uso** define a análise solicitada; o pipeline executa a etapa
correspondente e retorna seu resultado. A seleção depende do evento e das regras
configuradas no ambiente: um caso suportado não é necessariamente executado em
todos os eventos.

| Caso de uso | O que analisa | Exemplo de resultado |
|---|---|---|
| `USE_CASE_FACE_MATCH` | Compara uma face com a base de identidades treinadas. | Identidade do motorista, similaridade e indicador de correspondência. |
| `USE_CASE_PEOPLE_COUNT` | Conta pessoas detectadas na imagem. | Quantidade de pessoas e limiar de confiança. |
| `USE_CASE_OBJECT_DETECTION` | Detecta objetos das classes configuradas. | Quantidade de objetos; a configuração atual inclui celular (`cell phone`). |
| `USE_CASE_SEATBELT_DETECTION` | Analisa a imagem com o modelo de cinto. | Classificação, pontuação e indicação de anomalia. |
| `USE_CASE_GENERIC` | Tratamento genérico quando não há etapa específica selecionada. | Informações genéricas sobre o processamento; não representa uma detecção específica. |

O fluxo também possui uma etapa de **treinamento facial**, separada da inferência,
para indexar imagens de motoristas. O detector de objetos identifica a
**presença** do objeto; isso não comprova que ele esteja em uso. Os resultados
são probabilísticos e dependem da imagem, do modelo e dos limiares. Em especial,
a classificação de cinto deve ser validada para as condições da operação antes
de ser usada em decisões críticas.

Os rótulos, limiares e etapas efetivamente utilizados podem variar conforme a
configuração e a versão implantada. Detecção de passageiros individuais,
obstáculos ou EPIs não deve ser presumida apenas pela existência de contagem de
pessoas ou detecção de objetos.

## Datasets: configuração das análises

Um **dataset** é um registro de configuração identificado por `dataset_id` e
associado a um `use_case`. Ele não é uma imagem nem uma lista de motoristas:
define os parâmetros de referência para analisar as mídias dos eventos,
incluindo eventos de **DMS**. Por exemplo, uma análise pode utilizar um limiar
de confiança para considerar uma detecção e uma seleção de classes de objetos.

### Configuração inicial por tenant

Os datasets existentes são entregues **configurados e ativos por padrão para
cada tenant**, como parte do provisionamento da plataforma. Não é necessário
criá-los para começar a utilização. As tabelas abaixo apresentam os parâmetros
e valores da configuração inicial de cada caso de uso.

Dataset ativo não significa executar todas as análises em todos os eventos:
as regras da operação determinam quais casos de uso se aplicam a cada evento e
à mídia recebida. O dataset também não substitui os cadastros da Management,
o treinamento de identidades nem a configuração de webhooks.

### Parâmetros por caso de uso

As tabelas descrevem os parâmetros utilizados atualmente pelas análises, com
seus nomes e formatos. **Não são um contrato de atualização pela API**:
incluir uma chave arbitrária em `config` não garante que ela seja aplicada.
Atualmente, os campos de análise editáveis pelo dataset são `threshold` e
`max_faces`; os demais valores abaixo fazem parte da configuração padrão
das respectivas análises.

#### Reconhecimento facial — `USE_CASE_FACE_MATCH`

| Parâmetro | Formato | Padrão | Finalidade |
|---|---|---|---|
| `threshold` | Inteiro, percentual de `0` a `100` | `80` | Similaridade mínima para considerar uma correspondência de identidade. |
| `max_faces` | Inteiro positivo | `4` | Máximo de correspondências retornadas na busca; não é a quantidade de rostos ou ocupantes analisados na imagem. |

A similaridade entregue no resultado usa a escala de `0` a `1`: por exemplo,
`0.9653` equivale a `96,53%`. Aumentar o limiar torna a seleção de
correspondências mais restritiva.

#### Contagem de pessoas — `USE_CASE_PEOPLE_COUNT`

| Parâmetro | Formato | Padrão | Finalidade |
|---|---|---|---|
| `people_count_min_confidence` | Número de `0` a `1` | `0.5` | Confiança mínima para incluir uma pessoa na contagem. |

A classe considerada é `person`. A contagem não identifica individualmente os
ocupantes nem comprova sua posição no veículo.

#### Detecção de objetos — `USE_CASE_OBJECT_DETECTION`

| Parâmetro | Formato | Padrão | Finalidade |
|---|---|---|---|
| `object_detect_classes` | Nome de classe ou lista de nomes | `["cell phone"]` | Classes de objetos consideradas; a configuração inicial procura celulares. |
| `object_detect_min_confidence` | Número de `0` a `1` | `0.5` | Confiança mínima para incluir um objeto no resultado. |

Detectar um celular indica sua presença na imagem, não comprova seu uso pelo
motorista. Uma classe só pode ser detectada se for suportada pelo modelo
disponibilizado para a operação.

#### Detecção de cinto — `USE_CASE_SEATBELT_DETECTION`

| Parâmetro | Formato | Padrão | Finalidade |
|---|---|---|---|
| `seatbelt_min_confidence` | Número de `0` a `1` | `0.5` | Confiança mínima, juntamente com uma classe positiva, para indicar `wearing_seatbelt`. |
| `seatbelt_positive_labels` | Lista de nomes ou nomes separados por vírgula | `seatbelt`, `with_seatbelt`, `wearing_seatbelt`, `seat belt` | Classes interpretadas como presença de cinto. |

O limiar padrão de classificação do modelo é **`0.8`**, distinto de
`seatbelt_min_confidence`. O resultado informa esse limiar em `threshold` e a
decisão de classificação em `matched`; a ausência de correspondência gera
`seatbelt_not_detected`. Não interprete apenas o limiar de `0.5` como critério
completo para a decisão sobre cinto.

#### Processamento genérico — `USE_CASE_GENERIC`

Não possui parâmetros específicos de detecção. Não habilita reconhecimento,
contagem ou classificação por si só.

### Utilização com eventos e DMS

1. Utilize os datasets padrão já disponibilizados para o tenant.
2. Configure os cadastros e vínculos necessários na
   [Management](./gerenciamento.md), incluindo Company Group, times e
   dispositivos quando houver reconhecimento de identidades.
3. Envie os eventos e suas mídias mantendo os identificadores necessários à
   correlação. As análises aplicáveis são selecionadas conforme as regras da
   operação, inclusive para eventos de DMS.
4. Configure o webhook e interprete os resultados de cada análise executada,
   considerando os limiares acima e a qualidade da imagem.

Para reconhecimento facial, o dispositivo deve possuir seu próprio
`company_group_id`, e os times do grupo devem estar preparados para
reconhecimento. O vínculo do dispositivo com um time, sozinho, não substitui
esse campo. O treinamento usa os times ativos do motorista; consulte
[Gerenciamento](./gerenciamento.md) para o setup e envio das imagens.

## Como a informação percorre a plataforma

```mermaid
flowchart TD
    device["Dispositivo"]
    event["Evento"]
    media["Imagem enviada de forma assíncrona"]
    correlation["Correlação pelo identificador do evento<br/>Aguarda evento e mídia necessários"]
    selection["Seleção dos casos de uso<br/>Regras da operação e contexto"]
    inference["Inferência<br/>Execução das análises selecionadas"]
    enrichment["Evento enriquecido<br/>Resultados disponíveis e insights"]
    webhook["Entrega pelo webhook configurado"]
    integration["Integração do cliente"]

    device --> event
    device --> media
    event --> correlation
    media --> correlation
    correlation --> selection
    selection --> inference
    inference --> enrichment
    enrichment --> webhook
    webhook --> integration
```

1. **Evento e mídia:** o dispositivo envia o evento e a imagem separadamente.
   A mídia pode chegar depois do evento, pois seu envio é assíncrono.
2. **Consolidação:** a plataforma correlaciona a mídia com o identificador do
   evento e aguarda os dados necessários. Um upload incompleto pode manter o
   processamento pendente.
3. **Preparação:** as regras selecionam os casos de uso e a plataforma reúne
   informações necessárias, como contexto do evento e referências de imagem e
   de identidades, quando aplicável.
4. **Inferência:** o pipeline executa as etapas solicitadas, usando os modelos e
   serviços configurados. Resultados de etapas diferentes são consolidados.
5. **Resultado e notificação:** o evento original é enriquecido com os resultados
   disponíveis, inclusive `insights`, e uma mensagem é encaminhada ao serviço de
   notificações para entrega por webhook, quando configurado.

Eventos sem contexto aplicável ou sem dados necessários não devem ser
interpretados como uma inferência negativa. Etapas não executadas ou com erro
podem não produzir um insight. Uma falha no pipeline pode resultar em uma
resposta de erro, sem significar que todas as análises foram concluídas.

### Fluxo de exemplo: face detect

Em um evento `FACE_DETECTED`, o dispositivo pode enviar o estado facial
`pending` e uma imagem. Após a correlação, o processamento pode executar
reconhecimento facial e outros casos de uso habilitados para aquele evento.
Quando a resposta contém uma visão resolvida, o estado pendente pode ser
atualizado para `success` ou `failure`.

**`success` não significa necessariamente identidade reconhecida.** Uma
identidade só deve ser considerada confirmada quando o resultado correspondente
indicar uma associação; podem existir ocupantes sem identidade ou nenhum
ocupante reconhecido. Uma falha pode indicar, por exemplo, ausência de face ou
erro de modelo. A presença de outros insights também depende das etapas que
efetivamente foram executadas.

## Treinamento facial de motoristas

O treinamento associa a imagem a um motorista cadastrado e aos seus times.
Ele deve ser realizado antes de esperar uma identificação facial para esse
motorista. O envio é feito pela **Management API**; o processamento da imagem e
a indexação facial ocorrem posteriormente, de forma assíncrona.

### Pré-requisitos

- Motorista cadastrado e vinculado a pelo menos um time ativo.
- Token autorizado para escrita na Management API. Consulte
  [Autenticação](./autenticacao.md) e [Gerenciamento](./gerenciamento.md).
- Imagem de face com conteúdo JPEG ou PNG, de até 512 KiB. A API também aceita
  WebP, mas sua compatibilidade depende do processamento e do provedor
  configurados; prefira JPEG ou PNG.
- Fluxo de treinamento, armazenamento e provedor facial configurados para o
  ambiente.

### Enviar uma imagem

```http
POST /v1/management/drivers/{id}/media/training
Content-Type: multipart/form-data
Authorization: Bearer <TOKEN>
```

O campo `file` é obrigatório. O cabeçalho `Idempotency-Key` é opcional e aceita
até 256 caracteres. O `request_id` é calculado a partir dos dados da
solicitação e do contexto; manter a chave não impede uma nova publicação ao
repetir a chamada. O consumidor de treinamento trata duplicatas pelo
identificador.

Exemplo, substituindo URL, identificador, token e arquivo por valores do seu
ambiente:

```bash
curl -X POST "$BASE_URL/v1/management/drivers/$DRIVER_ID/media/training" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Idempotency-Key: treinamento-motorista-001" \
  -F "file=@./motorista.jpg"
```

Opcionalmente, inclua um campo multipart como
`-F 'bounding_box={"left":0.1,"top":0.2,"width":0.3,"height":0.4}'`.
Os quatro valores são proporções da imagem, não pixels: `left` e `top`
partem do canto superior esquerdo; `width` e `height` devem ser positivos. A
caixa orienta a seleção quando há mais de uma face. Sem ela, o processamento
prioriza a face do lado do motorista configurado e, entre as candidatas, a
maior. A caixa deve intersectar a imagem.

Uma resposta `200` indica que a solicitação foi publicada, **não que o
treinamento terminou**:

```json
{
  "request_id": "identificador-da-solicitacao"
}
```

Após o envio, a mídia é armazenada, a face é selecionada e o treinamento é
indexado nas coleções correspondentes aos times ativos do motorista. A conclusão
pode ser completa, parcial ou falhar; o sistema também pode precisar de nova
tentativa ou acompanhamento operacional.

Guarde o `request_id` para rastreio. Uma imagem inválida, um motorista sem time
ativo ou parâmetros inválidos podem resultar em `422`; motorista inexistente em
`404`; indisponibilidade da publicação em `503`. Não interprete a resposta
HTTP como confirmação de que a face já está disponível para reconhecimento.

## Recebendo resultados por webhook

Configure um destinatário no serviço de notificações e valide a autenticação,
a assinatura e o comportamento de repetição conforme o guia de
[Notificações](./notificacoes.md). O worker de Visão encaminha o resultado ao
serviço de notificações; a publicação interna não comprova, por si só, a entrega
HTTP nem o processamento pelo destinatário.

O corpo do webhook contém `id`, `created_at` e uma lista `attributes`. No evento
enriquecido, os insights ficam em
`attributes[].attributes.data.trip_event.insights`. O conteúdo depende do evento
e dos casos efetivamente processados. Os campos de `metadata` são strings;
trate campos opcionais e novos valores de forma compatível.

### Exemplo de `FACE_DETECTED`

O JSON abaixo é **ilustrativo** e mostra apenas campos relevantes. Outros campos
do evento original podem estar presentes, assim como outros insights.

```json
{
  "id": "01J00000000000000000000001",
  "created_at": "2026-01-01T10:00:00Z",
  "attributes": [
    {
      "id": "01J00000000000000000000001",
      "category": "EVENT_CATEGORY_VISION",
      "has_media": true,
      "attributes": {
        "data": {
          "trip_event": {
            "insights": [
              {
                "id": "01J00000000000000000000002",
                "locale": "pt_BR",
                "confidence": 0.9653,
                "threshold": 80.0,
                "text": "Identidade do condutor confirmada para a operacao: 01J00000000000000000000003",
                "metadata": {
                  "use_case": "USE_CASE_FACE_MATCH",
                  "source": "pipeline",
                  "source_event_id": "01J00000000000000000000001",
                  "matched": "true",
                  "best_driver_id": "01J00000000000000000000003",
                  "best_score": "0.9653",
                  "threshold": "80.0"
                }
              },
              {
                "id": "01J00000000000000000000004",
                "locale": "pt_BR",
                "text": "Ocupacao dentro do padrao esperado: condutor sozinho.",
                "threshold": 0.5,
                "metadata": {
                  "use_case": "USE_CASE_PEOPLE_COUNT",
                  "source": "pipeline",
                  "source_event_id": "01J00000000000000000000001",
                  "status": "processed",
                  "count": "1",
                  "min_confidence": "0.5"
                }
              },
              {
                "id": "01J00000000000000000000005",
                "locale": "pt_BR",
                "text": "Status da cena normal: nenhum objeto critico identificado.",
                "threshold": 0.5,
                "metadata": {
                  "use_case": "USE_CASE_OBJECT_DETECTION",
                  "source": "pipeline",
                  "source_event_id": "01J00000000000000000000001",
                  "status": "processed",
                  "object_count": "0",
                  "min_confidence": "0.5"
                }
              }
            ],
            "vision": {
              "id": "01J00000000000000000000001",
              "event_name": "FACE_DETECTED",
              "face_detected": {
                "state": {
                  "success": {
                    "occupants": [
                      {
                        "occupant_position": "OCCUPANT_DRIVER",
                        "confidence": 0.96,
                        "identity": {
                          "known_id": "01J00000000000000000000003",
                          "source": "face_recognition",
                          "team_ids": ["01J00000000000000000000006"]
                        },
                        "similarity": 0.9653,
                        "attributes": {
                          "identity_selection": "assumed_driver"
                        }
                      }
                    ]
                  }
                }
              }
            }
          }
        }
      }
    }
  ]
}
```

### Como interpretar `vision.face_detected`

O objeto `vision` fica em
`attributes[].attributes.data.trip_event.vision`. Ele contém o estado facial
do evento; os `insights`, no mesmo `trip_event`, complementam esse resultado
com textos e metadados das análises executadas.

| Campo | Significado |
|---|---|
| `vision.id` | Identificador da visão, usado para correlacionar a visão resolvida com a visão do evento original. |
| `vision.event_name` | Tipo de evento de visão; no exemplo, `FACE_DETECTED`. |
| `face_detected.state` | Estado da detecção. O dispositivo pode enviar `pending`; o processamento pode resolvê-lo em `success` ou `failure`. |
| `success.occupants` | Lista de ocupantes retornados para a detecção. Cada elemento deve ser interpretado separadamente. |
| `occupant_position` | Posição do ocupante; `OCCUPANT_DRIVER` identifica o motorista. |
| `confidence` | Confiança da detecção do ocupante, quando informada pelo dispositivo. Não é a similaridade do reconhecimento facial. |
| `identity.known_id` | ID do motorista associado à face. Corresponde ao motorista cadastrado, não ao identificador interno de face do provedor. |
| `identity.source` | Origem da identidade; neste fluxo, `face_recognition`. |
| `identity.team_ids` | Lista com o time em que foi encontrado o melhor reconhecimento, quando disponível. Não é necessariamente a lista de todos os times do motorista nem de todos os times pesquisados. |
| `similarity` | Pontuação de similaridade entre a face e a identidade encontrada. No exemplo, `0.9653` equivale a 96,53%. |
| `attributes.identity_selection` | Como o ocupante foi associado à face pesquisada; `assumed_driver` indica a seleção presumida do motorista. Outros valores são possíveis. |

O exemplo usa `team_ids` e `known_id` em **snake_case**, como no JSON do
webhook apresentado acima; `teamIds` e `knownId` são as formas camelCase dos
mesmos campos em representações protobuf JSON que usam essa convenção.

`success` indica que há um resultado da etapa, mas **não garante que uma
identidade tenha sido reconhecida**. A lista pode estar vazia ou conter
ocupantes sem `identity`. Mesmo quando há identidade, `team_ids` pode estar
vazio ou ausente se o time do melhor resultado não estiver disponível. A
associação da identidade ao ocupante também depende da posição e das caixas
disponíveis; não presuma que todo ocupante receberá a mesma identidade.

Em caso de falha, o estado pode conter, por exemplo:

```json
{
  "state": {
    "failure": {
      "error_code": "NO_FACE_DETECTED",
      "error_message": "no face found in the inference frame"
    }
  }
}
```

`NO_FACE_DETECTED` indica que não foi encontrada uma face na imagem analisada;
`MODEL_ERROR` pode indicar erro do modelo ou etapa facial não executada. Trate
os campos e estados conforme recebidos e não confunda uma falha com uma
identidade não reconhecida.

### Como interpretar os insights

**Insights são compreensões sobre os eventos.** Nos eventos de mídia, estão
associados às interpretações realizadas pelos modelos de inteligência
artificial utilizados no tratamento das imagens. Eles traduzem os resultados
das análises em informações e dicas úteis aos gestores de frota sobre o
contexto que uma imagem apresenta ou permite inferir, como ocupação da cabine,
presença de objetos e indícios relacionados à segurança.

Um evento pode conter **de zero a N insights**. Uma mesma imagem pode produzir
insights de análises diferentes, e o evento pode reunir insights já existentes
com novos resultados. A quantidade de insights não é a quantidade de pessoas
ou objetos encontrados: uma contagem de três pessoas, por exemplo, pode ser
resumida em um único insight.

Insights apoiam a interpretação e a tomada de decisão; não são comprovação
absoluta de uma ocorrência. Considere a qualidade da imagem, os modelos e os
limiares utilizados, além das políticas da operação.

#### Estrutura de um insight

No exemplo de webhook, a lista está em
`attributes[].attributes.data.trip_event.insights`.

| Campo | Como utilizar |
|---|---|
| `id` | Identifica o insight. |
| `text` | Resumo destinado à leitura humana, com o contexto ou a orientação resultante da análise. |
| `locale` | Idioma do texto, por exemplo `pt_BR`. |
| `confidence` | Pontuação associada ao resultado, quando disponível. Seu significado depende da análise; não é uma medida universal de certeza. |
| `threshold` | Limiar informado pela análise. Interprete-o na escala e no contexto do respectivo caso de uso. |
| `metadata.use_case` | Identifica o caso de uso que produziu o insight. |
| `metadata.source_event_id` | Identifica o evento de origem para correlação. |
| `metadata.correlation_id` | Identificador de correlação do processamento, quando informado. |
| Demais campos de `metadata` | Valores estruturados específicos da análise, detalhados abaixo. |

**Os valores de `metadata` são strings**, mesmo quando representam números
ou booleanos: `"2"`, `"0.5"` e `"false"`, por exemplo. Converta-os explicitamente
conforme o campo; não trate a string `"false"` como um booleano verdadeiro por
estar preenchida. Já `confidence` e `threshold`, fora de `metadata`, são
numéricos quando presentes.

Para integrações e regras automáticas, utilize `metadata.use_case` e os campos
estruturados, não a redação de `text`. O texto pode variar conforme o idioma e
a formulação da mensagem. Campos sem valor podem vir vazios ou ausentes; não
presuma que todas as análises fornecem os mesmos dados.

#### Reconhecimento facial — `USE_CASE_FACE_MATCH`

Informa se a face analisada corresponde a uma identidade treinada. Ajuda a
validar quem está associado à operação ou a sinalizar que a identidade não foi
confirmada.

| Campo em `metadata` | Interpretação |
|---|---|
| `matched` | `"true"` quando há correspondência; `"false"` quando a identidade não foi confirmada. |
| `best_driver_id` | ID do motorista associado ao melhor resultado, quando disponível. Só considere a identidade confirmada se `matched` for `"true"`. |
| `best_score` | Pontuação do melhor resultado; no reconhecimento apresentado nesta página, a escala é de `0` a `1`. |
| `threshold` | Limiar de reconhecimento; neste caso, percentual de `0` a `100`. |

O campo `confidence` do insight corresponde a `best_score`. Por exemplo,
`confidence: 0.9653` equivale a `96,53%`, enquanto `threshold: 80` representa
`80%`. **Não compare esses números diretamente sem converter suas escalas.**

Uma identidade não confirmada não prova que o motorista não está cadastrado:
enquadramento, iluminação, qualidade da imagem e limiar podem afetar o
resultado. Para a identidade estruturada por ocupante, consulte também
`vision.face_detected`, explicado acima.

#### Contagem de pessoas — `USE_CASE_PEOPLE_COUNT`

Resume a quantidade de pessoas detectadas na imagem. Pode apoiar a avaliação
da ocupação da cabine e a revisão das políticas de transporte da operação.

| Campo em `metadata` | Interpretação |
|---|---|
| `count` | Quantidade de pessoas consideradas na contagem. |
| `status` | Estado da análise; `processed` indica processamento concluído. |
| `min_confidence` | Confiança mínima para incluir uma detecção na contagem, na escala de `0` a `1`. |

O campo `threshold` do insight corresponde a `min_confidence`. O campo
`confidence` não representa uma confiança agregada da contagem e pode estar
zerado ou ausente.

`count: "0"` significa que nenhuma pessoa foi detectada segundo os critérios
da análise, não que a cabine esteja comprovadamente vazia. `count: "1"` indica
uma pessoa; embora o texto possa resumir isso como motorista sozinho, a
contagem, por si só, não identifica a pessoa nem sua posição. Valores maiores
indicam múltiplas pessoas, sem comprovar uma infração à política da operação.

#### Detecção de objetos — `USE_CASE_OBJECT_DETECTION`

Resume a presença de objetos das classes selecionadas para a análise. Na
configuração inicial, a classe de interesse é `cell phone` (celular). O insight
pode orientar a revisão da imagem e de seu contexto operacional.

| Campo em `metadata` | Interpretação |
|---|---|
| `object_count` | Quantidade de objetos de interesse detectados. Não é uma contagem de todos os objetos da cena. |
| `status` | Estado da análise; `processed` indica processamento concluído. |
| `min_confidence` | Confiança mínima para incluir um objeto, na escala de `0` a `1`. |

O campo `threshold` corresponde a `min_confidence`. Assim como na contagem de
pessoas, `confidence` pode estar zerado ou ausente e não representa uma
confiança agregada de todos os objetos.

Quando um celular é detectado, o texto pode destacar sua presença. Isso não
comprova que ele esteja sendo utilizado ou que pertença ao motorista.
`object_count: "0"` significa ausência de detecções das classes analisadas
acima do limiar, não ausência de qualquer risco na cena. O resumo em
`metadata` não contém a lista de classes nem as caixas de cada objeto.

#### Detecção de cinto — `USE_CASE_SEATBELT_DETECTION`

Apresenta a interpretação do modelo sobre presença de cinto e um indicador de
anomalia para apoiar a revisão de segurança.

| Campo em `metadata` | Interpretação |
|---|---|
| `seatbelt_status` | Estado do processamento, como `processed`; não indica, sozinho, uso de cinto. |
| `seatbelt_label` / `label` | Classe retornada, como `seatbelt` ou `no_seatbelt`. |
| `seatbelt_score` | Pontuação da classificação retornada; corresponde ao `confidence` do insight. |
| `seatbelt_matched` / `matched` | Indica, como string, se houve correspondência positiva de cinto segundo o limiar do modelo. |
| `seatbelt_wearing_seatbelt` / `wearing_seatbelt` | Indica, como string, se a classe e a confiança satisfizeram os critérios de presença de cinto. |
| `seatbelt_detection_type` | Detalha a decisão: `wearing_seatbelt`, `seatbelt_but_low_confidence` ou `no_seatbelt_detected`. |
| `seatbelt_anomaly_detected` / `anomaly_detected` | `"true"` quando a análise sinaliza anomalia por ausência de correspondência de cinto. |
| `seatbelt_anomaly_reason` / `anomaly_reason` | Motivo da anomalia, como `no_seatbelt_match`, ou `none` quando não há anomalia. |

Os nomes separados por `/` representam campos equivalentes presentes nos
metadados. O texto do insight acompanha a indicação de anomalia.

O campo `threshold` informa o limiar do modelo, na escala de `0` a `1`. Uma
pontuação alta em `confidence` pode estar associada à classe `no_seatbelt`;
**pontuação alta não significa, por si só, uso de cinto**. Considere a classe,
os indicadores e o tipo de detecção em conjunto, inclusive quando houver
correspondência com baixa confiança. Valide o resultado na imagem antes de
concluir uma infração ou automatizar medidas.

#### Processamento genérico — `USE_CASE_GENERIC`

Fornece um resumo de processamento, sem uma interpretação específica de
identidade, ocupação, objetos ou segurança.

| Campo em `metadata` | Interpretação |
|---|---|
| `status` | Estado informado pelo processamento, como `processed`. |

Uma mensagem genérica de análise concluída não comprova que qualquer detecção
específica tenha ocorrido. Eventuais valores de `confidence` e `threshold`
dependem do resultado informado e não devem ser interpretados como confiança
de reconhecimento ou ausência de risco.

#### Ausência de insights

Uma lista vazia ou ausente **não é um resultado negativo de todas as
análises**. Pode não haver análise aplicável, os dados necessários podem ainda
não estar disponíveis ou uma etapa pode não ter sido executada ou ter falhado.
Etapas marcadas como não executadas ou com erro não geram os insights de
resultado descritos acima.

Interprete cada insight pelo seu caso de uso e pelos dados efetivamente
recebidos. Não exija um número fixo nem uma ordem específica de insights
por evento.

### Boas práticas

- Use o ID do evento e, quando presente, a correlação do insight para rastreio.
- Trate notificações de forma idempotente: uma entrega pode ser repetida.
- Diferencie resultado negativo, etapa não executada, erro e ausência de mídia.
- Restrinja acesso e retenção de imagens, identidades e payloads conforme a
  política de privacidade da operação.
- Valide a qualidade das inferências com imagens representativas antes de
  automatizar decisões.

Para mais detalhes de integração, consulte [Notificações](./notificacoes.md) e
[Eventos](./eventos.md). A [referência Vision](/docs/category/vision-api)
descreve as operações disponíveis na documentação da API; confirme a
disponibilidade delas no seu ambiente.
