---
sidebar_position: 13
---

# Notificações

Webhooks permitem receber eventos da plataforma na sua integração sem consultar
a API continuamente. **A plataforma envia uma requisição HTTP POST para uma URL
do cliente**; sua aplicação recebe, valida e confirma o recebimento.

Existem duas referências diferentes:

- **[API REST de configuração](/docs/category/notification-webhook):** operações
  que sua aplicação chama para cadastrar, consultar, alterar e remover URLs.
- **[Payloads de webhooks](/docs/openapi/webhook-events/webhooks):**
  mensagens que sua aplicação **recebe**. Cada família possui uma página com
  headers, schema expansível dos campos e um exemplo JSON sintético.

## 1. Configurar o recebimento

Disponibilize uma URL HTTPS acessível à plataforma e registre-a na API:

```bash
curl -X POST "$BASE_URL/v1/notifications/webhooks" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Integração da frota",
    "url": "https://integracao.example.com/v3/events",
    "event_names": []
  }'
```

O cadastro aceita `name`, `url` e `event_names`. **Segredo de assinatura e timeout
não são campos desse cadastro**; a integração deve utilizar o segredo de
assinatura configurado para o ambiente.

Não utilize `event_names` como garantia de filtragem da entrega: atualmente,
URLs cadastradas podem receber eventos de outras famílias. Identifique e
encaminhe cada evento pelo conteúdo recebido.

```mermaid
sequenceDiagram
    participant V3 as Plataforma V3
    participant Client as Endpoint do cliente
    participant Queue as Processamento do cliente
    V3->>Client: POST JSON + assinatura + chave de idempotência
    Client->>Client: Validar assinatura e verificar duplicidade
    Client->>Queue: Persistir ou enfileirar de forma durável
    Client-->>V3: HTTP 200 OK
    Queue->>Queue: Processar evento
```

## 2. Entender o envelope e os atributos

O corpo contém um envelope e uma lista de eventos. **Há dois níveis diferentes
chamados `attributes`:**

| Caminho | Formato | Significado |
|---|---|---|
| `id` | String | Identificador do evento de origem; não é o ID do cadastro da URL. |
| `created_at` | Data/hora RFC 3339 | Data de criação do evento de origem; não é a hora de cada tentativa HTTP. |
| `attributes` | Lista | Eventos incluídos na notificação. Percorra a lista, mesmo quando houver apenas um. |
| `attributes[].id` | String | Identificador do evento daquela entrada. |
| `attributes[].type` | Enum textual | Tipo geral, como `EVENT_TYPE_GENERAL` ou `EVENT_TYPE_ORDER`. |
| `attributes[].category` | Enum textual | Família do evento, como `EVENT_CATEGORY_DMS`. |
| `attributes[].sub` | Enum textual | Subcategoria, quando preenchida. |
| `attributes[].has_media` | Booleano | Indicação de mídia associada, quando preenchida. Não garante análise de IA concluída. |
| `attributes[].status` | Enum textual | Estado do evento; não é o status HTTP desta tentativa de entrega. |
| `attributes[].attributes` | Objeto | Dados específicos do evento: `device`, `order` e/ou `data`. |
| `attributes[].metadata` | Objeto | Metadados do evento, com valores string. |

Exemplo reduzido de um evento de ignição:

```json
{
  "id": "01J00000000000000000000001",
  "created_at": "2026-01-01T10:00:00Z",
  "attributes": [
    {
      "id": "01J00000000000000000000001",
      "created_at": "2026-01-01T10:00:00Z",
      "type": "EVENT_TYPE_GENERAL",
      "category": "EVENT_CATEGORY_TELEMETRY",
      "sub": "EVENT_SUB_TELEMETRY_IGNITION",
      "attributes": {
        "device": {
          "id": "01J00000000000000000000002",
          "uid": "123456789012345"
        },
        "data": {
          "group_name": "TRIP_EVENT",
          "trip_event": {
            "trip_id": "01J00000000000000000000008",
            "event_group_name": "TELEMETRY",
            "telemetry": {
              "id": "01J00000000000000000000001",
              "event_name": "IGNITION_EVENT",
              "ignition": {
                "name": "IGNITION_EVENT",
                "status": "IGNITION_STATUS_ON"
              }
            }
          }
        }
      }
    }
  ]
}
```

### Como localizar os dados do evento

Dentro de `attributes[].attributes`:

- `device`: identificação do dispositivo, incluindo `id`, `uid` e, quando
  preenchido, `company_group_id`.
- `order`: resultado de uma ordem, incluindo identificador, correlação e estado.
- `data.telemetry`: contexto de telemetria, hardware, conexão e métricas.
- `data.trip_event`: evento associado a uma viagem, com `trip_id`.
- `data.standalone_event`: evento sem contexto de viagem.
- `data.internal_event`: contexto de eventos de mídia.

Os três contextos de `data` são **alternativas**, não três objetos que devem
existir simultaneamente. Dentro de cada família também existem variantes:
por exemplo, DMS pode conter `on_phone` ou `drowsiness`; Vision pode conter
`face_detected` ou `camera_obstructed`.

### Catálogo de payloads

| Família | Conteúdo e variantes |
|---|---|
| [Telemetria](/docs/openapi/webhook-events/webhook-telemetry) | Ignição, bateria e posição periódica; em viagem ou fora dela. |
| [Alertas](/docs/openapi/webhook-events/webhook-alert) | Colisão, impacto, pânico e montagem/desmontagem de cartão SD. |
| [Conexão](/docs/openapi/webhook-events/webhook-connection) | Rede, plano/consumo de dados, SIM e Wi-Fi. |
| [Saúde do dispositivo](/docs/openapi/webhook-events/webhook-health) | Verificação de saúde. |
| [Sistema e upload](/docs/openapi/webhook-events/webhook-system) | Upload, ping, reinicialização, relatório e estado do dispositivo. |
| [ADAS](/docs/openapi/webhook-events/webhook-adas) | Colisão frontal, pedestres, ciclistas, sinalização, faixa e placas. |
| [DMS](/docs/openapi/webhook-events/webhook-dms) | Sonolência, olhos fechados, distração, bocejo, alimentação, bebida, celular e cigarro. |
| [Comportamento do motorista](/docs/openapi/webhook-events/webhook-driver-behavior) | Velocidade, ultrapassagem, aceleração, frenagem e curvas bruscas. |
| [Veículo](/docs/openapi/webhook-events/webhook-vehicle) | Bloqueio e motivo associado. |
| [Visão e reconhecimento facial](/docs/openapi/webhook-events/webhook-vision) | Estados de face, ocupantes, identidade, times e objetos. |
| [Identificação do motorista](/docs/openapi/webhook-events/webhook-driver-identification) | Credencial, tecnologia, resultado da identificação e timeout. |
| [Cercas eletrônicas](/docs/openapi/webhook-events/webhook-geofence) | Entrada/saída e identificador da área monitorada. |
| [Mídias de eventos](/docs/openapi/webhook-events/webhook-media) | Imagens, vídeos e arquivos associados ao evento. |
| [Resultado de ordens](/docs/openapi/webhook-events/webhook-orders) | Estado da ordem e correlação com a solicitação. |

O catálogo descreve o contrato de dados. A emissão de cada variante depende
do dispositivo e dos recursos habilitados, não apenas do cadastro do webhook.

### Vision, identidade e insights

Em um resultado facial, procure
`attributes[].attributes.data.trip_event.vision.face_detected.state`.
As alternativas incluem `pending`, `success`, `failure`, `timeout` e `no_action`.
**`success` não garante que uma identidade foi reconhecida:** examine
`success.occupants[].identity`, incluindo `known_id`, `source` e `team_ids`.

Um evento pode conter **zero a N insights**, em `trip_event.insights` ou
`standalone_event.insights`. Eles expressam compreensões sobre o contexto do
evento e, em mídias, as interpretações dos modelos de IA. Os metadados são
strings. Bounding boxes podem existir nos dados de certas variantes, mas os
insights atuais de contagem de pessoas e detecção de objetos **não entregam
essas caixas**. Consulte [Visões](./visoes.md) para interpretar cada análise.

### Regras de compatibilidade

- Os nomes JSON dos campos usam **snake_case**: `created_at`, `trip_event`,
  `known_id` e `team_ids`.
- Enums usam nomes simbólicos, não os números da enumeração.
- Inteiros de 64 bits são representados como **strings decimais**.
- Campos não preenchidos e valores padrão podem ser omitidos; ausência não é
  confirmação de uma análise negativa nem de um processamento concluído.
- Tolere novos campos e valores de enum. Não dependa da ordem das chaves JSON.

## 3. Validar a requisição

| Header | Conteúdo |
|---|---|
| `Content-Type` | `application/json` |
| `X-V3-Signature` | `sha256=` seguido do HMAC-SHA256 hexadecimal do corpo. |
| `X-V3-Idempotency-Key` | Chave estável para o mesmo evento de origem e URL de destino. |

Calcule o HMAC com o segredo configurado e **os bytes originais do corpo**,
antes de interpretar o JSON. Reformatar, reordenar ou serializar novamente o
JSON altera a assinatura.

```python
import hashlib
import hmac

def verify_signature(raw_body: bytes, signature: str, secret: str) -> bool:
    if not signature or not signature.startswith("sha256="):
        return False
    received = signature.removeprefix("sha256=")
    expected = hmac.new(
        secret.encode("utf-8"), raw_body, hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(received, expected)
```

Não registre o segredo em logs nem o inclua no código-fonte. A assinatura
autentica o corpo; não substitui HTTPS nem o controle de duplicidade.

## 4. Confirmar e processar com segurança

1. Valide a assinatura antes de processar o evento.
2. Verifique a chave de idempotência e persista ou enfileire o recebimento de
   forma durável, coordenando essa gravação com o controle de duplicidade.
3. Responda **HTTP `200 OK`** após aceitar o recebimento. Uma duplicata já
   aceita também deve receber `200`, sem repetir efeitos de negócio.
4. Execute o processamento mais demorado de forma assíncrona.

**Somente `200` confirma sucesso atualmente.** Não utilize `201`, `202` ou
`204` como confirmação. Falhas e timeouts podem resultar em reentrega; não
presuma entrega exatamente uma vez, ordem global ou intervalo fixo de
tentativas. Os limites de tentativa dependem do ambiente.

Use o ID do evento para correlação e a chave do header para reconhecer
repetições de entrega. A chave não representa o estado de uma análise de IA.
Não pressuponha uma entrega separada para cada etapa da análise.

## Diagnóstico

| Sintoma | O que verificar |
|---|---|
| Nenhuma notificação | URL cadastrada, HTTPS, DNS e acesso de rede ao endpoint. |
| Assinatura inválida | Segredo do ambiente e uso do corpo original, sem transformação. |
| Entregas repetidas | Resposta diferente de `200`, timeout ou controle de idempotência não persistido. |
| Insight ou identidade ausente | Variante recebida, estado da análise e setup descrito em Visões/Management. |
