---
sidebar_position: 10
---

# Ordens

O sistema de ordens permite enviar instruções e ajustes para dispositivos em campo de forma remota, acompanhar o andamento de cada solicitação e saber quando ela foi concluída.

:::info[Referência da API]

Para consultar operações, parâmetros e respostas disponíveis, acesse a [documentação de Ordens](/docs/category/order-api).

:::

## Compatibilidade por dispositivo

A disponibilidade das ordens depende do modelo e da configuração do dispositivo. Antes de enviar uma ordem, consulte a página do equipamento e a tabela abaixo. A aceitação pela API não garante a execução: acompanhe o resultado da ordem no dispositivo.

| Ordem | [Rastreador V3](../../visao-geral-da-plataforma/solucao-v3/03.01-v3hw/rastreador-v3.md) | [SMARTCAM-01](../../visao-geral-da-plataforma/solucao-v3/03.01-v3hw/smartcam-01.md) | [SMARTCAM-02](../../visao-geral-da-plataforma/solucao-v3/03.01-v3hw/smartcam-02.md) |
|---|---|---|---|
| `ADD_WIFI` | — | Sim | Sim |
| `DELETE_WIFI` | — | Sim | Sim |
| `DEVICE_STATE` | — | Sim | Sim |
| `REBOOT` | — | Sim | Sim |
| `FIRMWARE_UPDATE` | — | Sim | Sim |
| `REQUEST_IMAGE` | — | Sim | Sim |
| `REQUEST_VIDEO` | — | Sim | Sim |
| `OPEN_STREAM` | — | Sim | Sim |
| `CLOSE_STREAM` | — | Sim | Sim |
| `CAM_BEHAVIOR` | — | Sim | Sim |
| `GEOFENCE` | — | Sim | Sim |
| `POSITIONING_CORNERING` | Sim | Sim | Sim |
| `CARD_DRIVER` | — | Sim | Sim |
| `VISION_CONFIG` | — | Sim | Sim |
| `PERIODIC` | Sim | Sim | Sim |
| `DATAPLAN_CONFIG` | — | Sim | Sim |
| `CONFIG_AUDIO` | — | Sim | Sim |
| `CONFIG_AUDIO_EVENT` | — | Sim | Sim |
| `CONFIG` | — | Sim | Sim |

**Sim** indica suporte à ordem; **—** indica que ela não está disponível para o modelo. Recursos específicos podem depender de configuração, versão, periféricos ou serviços associados.

## Para que serve

- Solicitar ações no dispositivo, como reinício ou atualização de informações
- Pedir imagens ou trechos de vídeo das câmeras
- Configurar conectividade, alertas, áudio e outras preferências operacionais
- Iniciar ou encerrar transmissões de imagem quando aplicável
- Acompanhar se cada solicitação foi recebida, processada ou concluída

## Como funciona

Cada solicitação gera uma ou mais ordens. A plataforma registra o progresso até que o dispositivo confirme a execução ou informe que não foi possível concluir.

Em termos gerais, o fluxo é:

1. Identificar o dispositivo desejado
2. Enviar a instrução com os parâmetros necessários
3. Acompanhar o andamento da ordem
4. Utilizar o resultado ou tratar pendências, se houver

Várias instruções podem ser enviadas na mesma operação. Quando a ação envolve mais de uma câmera, a plataforma pode tratar cada uma de forma independente.

### Envio e acompanhamento

Envie uma ou mais ordens para um dispositivo com `POST /v1/devices/{device_id}/orders` ou para uma frota com `POST /v1/fleets/{fleet_id}/orders`. A rota pública exige autenticação e permissão de escrita de ordens.

O corpo contém uma lista `orders`; cada ordem possui `type`, `parameters` e, opcionalmente, `correlation_id`. O conteúdo de `parameters` depende do tipo. Por exemplo:

```json
{
  "orders": [
    {
      "correlation_id": "solicitacao-123",
      "type": "CAM_BEHAVIOR",
      "parameters": [
        { "cam_behavior": "recording_only" }
      ]
    }
  ]
}
```

Uma resposta **202 Accepted** informa que a solicitação foi aceita, não que o dispositivo executou a instrução. Para o exemplo acima, a resposta tem a seguinte estrutura:

```json
{
  "orders": [
    {
      "id": "01J00000000000000000000000",
      "correlation_id": "solicitacao-123",
      "status": "PENDING",
      "links": [
        {
          "rel": "self",
          "href": "https://acme.v3control.com/v1/devices/dispositivo-123/orders/01J00000000000000000000000"
        }
      ]
    }
  ]
}
```

`orders` contém as ordens criadas. Cada item informa o `id`, o `correlation_id` enviado na solicitação, o status inicial `PENDING` e um link `self` para consultar a ordem. Se `correlation_id` não for informado, seu valor na resposta será uma string vazia. No envio para uma frota, a resposta contém uma ordem para cada dispositivo e instrução; use o link `self` de cada item para acompanhar o resultado individualmente.

Também é possível consultar uma ordem por `GET /v1/devices/{device_id}/orders/{id}` ou listar as ordens por `GET /v1/devices/{device_id}/orders`, com filtros de paginação e `correlation_id`. Algumas ordens podem retornar links adicionais, como `streaming` em `OPEN_STREAM`.

Os exemplos abaixo mostram o objeto de uma ordem. Para enviá-lo, coloque-o dentro da lista `orders` do corpo acima. A disponibilidade e o resultado dependem da versão do firmware, da configuração do dispositivo e dos serviços envolvidos.

## Tipos de instrução

A plataforma oferece instruções prontas para os cenários mais comuns da operação:

| Categoria | O que permite |
|-----------|----------------|
| Dispositivo | Reiniciar o aparelho ou solicitar uma atualização de status |
| Mídia | Pedir foto ou vídeo de um período, por câmera |
| Conectividade | Incluir ou remover redes sem fio |
| Visão | Ativar ou desativar recursos de detecção |
| Comunicação | Ajustar intervalos e comportamento de mensagens |
| Dados móveis | Definir limites, ciclos e regras de uso |
| Áudio | Configurar alertas sonoros globais ou por tipo de ocorrência |
| Transmissão | Abrir ou fechar envio de imagem ao vivo |
| Avançado | Ajustes específicos orientados pelo time V3 |

### Dispositivo e conectividade

#### `ADD_WIFI` — adicionar rede Wi-Fi

Adiciona uma rede no dispositivo. `ssid` e `password` são strings obrigatórias e não vazias. Evite compartilhar a senha em exemplos ou logs.

```json
{
  "type": "ADD_WIFI",
  "parameters": [
    {
      "ssid": "MinhaRede",
      "password": "<senha>"
    }
  ]
}
```

#### `DELETE_WIFI` — remover rede Wi-Fi

Remove a rede identificada pelo `ssid`, uma string obrigatória e não vazia.

```json
{
  "type": "DELETE_WIFI",
  "parameters": [
    {
      "ssid": "MinhaRede"
    }
  ]
}
```

#### `DEVICE_STATE` e `REBOOT`

`DEVICE_STATE` solicita informações de estado do dispositivo; `REBOOT` solicita seu reinício. Nenhuma das duas aceita parâmetros.

```json
{ "type": "DEVICE_STATE" }
```

```json
{ "type": "REBOOT" }
```

#### `FIRMWARE_UPDATE` — atualizar firmware

`version` é obrigatório no formato numérico `major.minor.patch`; `is_debug` é booleano opcional e, se omitido, assume `false`. A versão indicada precisa estar disponível para o dispositivo.

```json
{
  "type": "FIRMWARE_UPDATE",
  "parameters": [
    {
      "version": "2.6.03",
      "is_debug": false
    }
  ]
}
```

### Imagens, vídeo e transmissão

#### `REQUEST_IMAGE` — solicitar imagem

Solicita uma imagem existente na gravação de uma câmera. Informe `cam` como `"0"` ou `"1"` e `start` como data e hora RFC 3339 com fuso. A disponibilidade depende das gravações e do armazenamento do dispositivo.

```json
{
  "type": "REQUEST_IMAGE",
  "parameters": [
    {
      "cam": "0",
      "start": "2026-01-15T12:00:00Z"
    }
  ]
}
```

#### `REQUEST_VIDEO` — solicitar trecho de vídeo

Informe `cam`, `start` e `end` como strings; as datas devem estar em RFC 3339, `end` deve ser posterior a `start` e a duração não pode exceder **3 minutos**. O trecho precisa estar disponível nas gravações do dispositivo.

```json
{
  "type": "REQUEST_VIDEO",
  "parameters": [
    {
      "cam": "0",
      "start": "2026-01-15T12:00:00Z",
      "end": "2026-01-15T12:01:00Z"
    }
  ]
}
```

#### `OPEN_STREAM` — abrir transmissão

Inicia o envio de vídeo ao vivo para um servidor RTMP.

- `cam`: câmera do motorista (`"0"`) ou da estrada (`"1"`).
- `rtmp_url`: opcional, para usar infraestrutura própria ou conforme orientação da V3; informe a URL completa de publicação, incluindo domínio, porta quando necessária, caminho e identificador da transmissão.
- `protocol`: opcional; atualmente, o protocolo suportado é `"rtmp"`.
- `timeout_seconds`: duração máxima da transmissão, em segundos, como string com inteiro positivo. Se omitido, o padrão é **300 segundos**.

```json
{
  "type": "OPEN_STREAM",
  "parameters": [
    {
      "cam": "1",
      "timeout_seconds": "300"
    }
  ]
}
```

Para publicar em **infraestrutura própria** ou conforme orientação da V3, inclua `rtmp_url` nos parâmetros. Por exemplo:

```json
{
  "type": "OPEN_STREAM",
  "parameters": [{
    "cam": "1",
    "protocol": "rtmp",
    "rtmp_url": "rtmp://stream.example.com:1935/live/860000000000001_1_sessao01",
    "timeout_seconds": "300"
  }]
}
```

O destino pode ser um serviço compatível com RTMP, como Wowza Streaming Engine, NGINX com módulo RTMP ou SRS entre outros. Configure o acesso do dispositivo, a aplicação e o identificador conforme o serviço escolhido.

Ao aceitar a solicitação, a API retorna, para cada ordem, dois links: `self`, para acompanhar seu status, e `streaming`, com um endereço de reprodução gerado pela plataforma. O link `streaming` segue a convenção `https://DOMINIO/v1/video/live/IMEI_CAM_ID-DA-ORDEM`.

Exemplo de resposta **202 Accepted**:

```json
{
  "orders": [
    {
      "id": "01J00000000000000000000000",
      "correlation_id": "",
      "status": "PENDING",
      "links": [
        {
          "rel": "self",
          "href": "https://acme.v3control.com/v1/devices/dispositivo-123/orders/01J00000000000000000000000"
        },
        {
          "rel": "streaming",
          "href": "https://acme.v3control.com/v1/video/live/860000000000001_1_01J00000000000000000000000"
        }
      ]
    }
  ]
}
```

No exemplo de infraestrutura própria, o vídeo é publicado com o identificador `860000000000001_1_sessao01`. Já o link `streaming` retornado usa o IMEI, a câmera e o **ID da ordem**, não esse identificador. Para assistir, use o endereço de reprodução fornecido pelo seu serviço.

O link `streaming` é destinado ao serviço de transmissão da V3 e não é o endereço de reprodução de um servidor RTMP próprio. Mesmo usando o serviço da V3, confirme que o endereço e o identificador correspondem à transmissão publicada.

O status `PENDING` indica que a ordem foi aceita e ainda aguarda processamento; o vídeo pode demorar a ficar disponível. Acompanhe a ordem pelo link `self`.

Para **assistir** ao vídeo publicado no serviço da V3, use um player compatível com HLS e a URL HTTP do manifesto, com a mesma aplicação (`live`) e identificador usados na publicação. Para o tenant fictício `acme`, um exemplo de URL de reprodução é:

```text
https://acme.v3control.com/v1/medias/streams/video/live/860000000000001_1_sessao01/index.m3u8
```

O domínio de reprodução varia conforme o tenant e o ambiente: `tenant.v3control.com` em produção ou `tenant.v3sandbox.com` em homologação. A URL de reprodução é diferente da URL RTMP de publicação.

Se usar um serviço RTMP próprio, configure o endereço, a porta, a chave e a disponibilidade para o dispositivo conforme o serviço escolhido. A reprodução e o endereço do player dependem desse serviço; para assistir via HLS, ele precisa disponibilizar uma saída HLS.

#### `CLOSE_STREAM` — fechar transmissão

Encerra a transmissão da câmera indicada. Informe um único parâmetro com `cam` igual a `"0"` ou `"1"`; apenas o primeiro item é utilizado.

```json
{ "type": "CLOSE_STREAM", "parameters": [{ "cam": "1" }] }
```

#### `CAM_BEHAVIOR` — selecionar modo de vídeo

`cam_behavior` é obrigatório e aceita:

| Valor | Comportamento pretendido |
|---|---|
| `normal` | Vídeo controlado pela ignição |
| `recording_only` | Gravação contínua local |
| `recording_and_stream` | Gravação contínua e transmissão RTMP |
| `stream_only` | Transmissão contínua sem gravação local |

```json
{
  "type": "CAM_BEHAVIOR",
  "parameters": [
    {
      "cam_behavior": "recording_only"
    }
  ]
}
```

Para voltar ao controle pela ignição, envie `normal`. Os presets de streaming exigem URLs RTMP já configuradas no dispositivo; esta ordem não configura as URLs padrão do streaming. Dependendo do dispositivo e do firmware, a troca pode ser assíncrona e a confirmação da ordem não garante que o vídeo ou a transmissão tenha iniciado. Valide com o time de desenvolvimento da V3 o comportamento de `stream_only` sem gravação local no dispositivo e firmware utilizados.

### Cerca, posicionamento e identificação

#### `GEOFENCE` — configurar cerca virtual

A API aceita cercas circulares (`CIRCLE`) ou poligonais (`POLYGON`). Para círculo, informe `id`, `type`, `center` com `latitude` e `longitude`, e `radius_meters`; opcionalmente, `name`, `enabled` e `max_speed_kmh`. Polígonos usam `vertices`, com pelo menos três pontos.

Exemplo de cerca circular:

```json
{
  "type": "GEOFENCE",
  "parameters": [
    {
      "id": "circle-area-01",
      "type": "CIRCLE",
      "enabled": true,
      "center": {
        "latitude": -23.5505,
        "longitude": -46.6333
      },
      "radius_meters": 500
    }
  ]
}
```

Exemplo de cerca poligonal:

```json
{
  "type": "GEOFENCE",
  "parameters": [
    {
      "id": "polygon-area-02",
      "name": "Area de operacao",
      "type": "POLYGON",
      "enabled": true,
      "vertices": [
        {
          "latitude": -23.5505,
          "longitude": -46.6333
        },
        {
          "latitude": -23.5505,
          "longitude": -46.63
        },
        {
          "latitude": -23.548,
          "longitude": -46.63
        },
        {
          "latitude": -23.548,
          "longitude": -46.6333
        }
      ]
    }
  ]
}
```

#### `POSITIONING_CORNERING` — detecção de curvas

Configura a detecção de curvas. Envie pelo menos `enabled` (booleano) ou `sensitivity` (`LOW`, `MEDIUM` ou `HIGH`).

Os limiares abaixo representam a variação angular acumulada de direção usada na detecção:

| `sensitivity` | Limiar |
|---|---:|
| `LOW` | 60° |
| `MEDIUM` | 45° |
| `HIGH` | 30° |

Quanto maior a sensibilidade, menor a variação necessária. A detecção também depende de outras condições, como velocidade e consistência das medições. Os valores podem variar conforme o dispositivo e a versão do firmware.

```json
{
  "type": "POSITIONING_CORNERING",
  "parameters": [
    {
      "enabled": true,
      "sensitivity": "MEDIUM"
    }
  ]
}
```

#### `CARD_DRIVER` — identificação por cartão

Configura a identificação de motoristas por cartão e a verificação de correspondência. Para informações sobre leitores e instalação, consulte [periféricos](../../implantacao-e-setup/perifericos.md). A disponibilidade dos recursos e seu comportamento dependem do equipamento e da versão do firmware. Envie `action` em letras minúsculas:

| Ação | Uso | Campos obrigatórios |
|---|---|---|
| `enable_identification` | Habilita ou desabilita o módulo e a identificação. | `enabled` |
| `enable_matching` | Habilita ou desabilita o módulo e a verificação local de cartões. | `enabled` |
| `configure_matching` | Altera uma ou mais opções de identificação e correspondência. | Ao menos uma opção da tabela abaixo, exceto `enabled` isoladamente. |
| `register_driver` | Cadastra ou atualiza a associação local entre cartão e motorista. | `card_number`, `driver_id` |
| `remove_driver` | Remove a associação local do cartão. | `card_number` |

As ações `enable_identification` e `enable_matching` com `enabled: false` desabilitam o módulo, não apenas a função indicada. Para alterar opções sem desabilitar o módulo, use `configure_matching`. Campos de configuração omitidos nessa ação mantêm seus valores anteriores. Em algumas versões, `identification_enabled: false` isoladamente não impede a leitura nem o prazo de identificação; para desabilitar o módulo, use uma das ações de habilitação com `enabled: false`.

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `enabled` | Booleano | Estado geral do módulo; opcional em `configure_matching`, junto com outra opção. |
| `match_enabled` | Booleano | Habilita a correspondência de cartões. |
| `identification_enabled` | Booleano | Configura a opção de identificação; não substitui `enabled` para ligar o módulo. |
| `edge_match_enabled` | Booleano | Habilita a correspondência com os cartões cadastrados no equipamento; requer também `match_enabled`. |
| `cloud_match_enabled` | Booleano | Configura a opção de correspondência na nuvem; consulte as limitações abaixo. |
| `identification_timeout_enabled` | Booleano | Habilita ou desabilita o prazo de identificação. |
| `identification_timeout_seconds` | Inteiro | Duração do prazo em segundos; use um valor positivo. |
| `protocol` | String | Para leitores SGBRAS, `AB00` usa o número original e `AB02` inverte a ordem dos bytes. Disponível nas ações de configuração, habilitação e registro. |
| `card_number` | String | Número do cartão, obrigatório para registrar ou remover. |
| `driver_id` | String | Identificador do motorista, obrigatório para registrar. |
| `driver_name` | String | Nome do motorista, opcional no registro local. |

**Habilitar identificação.** Essa ação não altera as opções de correspondência já configuradas:

```json
{
  "type": "CARD_DRIVER",
  "parameters": [
    {
      "action": "enable_identification",
      "enabled": true
    }
  ]
}
```

Para somente identificar cartões, sem correspondência local nem na nuvem, habilite a identificação e envie também:

```json
{
  "type": "CARD_DRIVER",
  "parameters": [
    {
      "action": "configure_matching",
      "match_enabled": false,
      "edge_match_enabled": false,
      "cloud_match_enabled": false
    }
  ]
}
```

**Habilitar correspondência local.** Para cada cartão, envie uma ordem `register_driver`, conforme o exemplo em **Cadastrar ou atualizar um cartão** abaixo. Para enviá-la a um dispositivo, use `POST /v1/devices/{device_id}/orders`; para enviá-la aos dispositivos de uma frota, use `POST /v1/fleets/{fleet_id}/orders`. Em ambos os casos, inclua a ordem na lista `orders` do corpo da requisição e acompanhe seu processamento em cada dispositivo.

Depois, envie a ordem a seguir pela mesma rota para habilitar a verificação dos cartões cadastrados:

```json
{
  "type": "CARD_DRIVER",
  "parameters": [
    {
      "action": "enable_matching",
      "enabled": true
    }
  ]
}
```

Com a correspondência local ativa, um cartão não cadastrado resulta em falha de identificação local.

**Cadastrar ou atualizar um cartão.** O cadastro é local no equipamento e não substitui o cadastro do cartão e suas equipes na plataforma:

```json
{
  "type": "CARD_DRIVER",
  "parameters": [
    {
      "action": "register_driver",
      "card_number": "123456",
      "driver_id": "motorista-foo",
      "driver_name": "Motorista Foo"
    }
  ]
}
```

**Remover um cartão do equipamento:**

```json
{
  "type": "CARD_DRIVER",
  "parameters": [
    {
      "action": "remove_driver",
      "card_number": "123456"
    }
  ]
}
```

**Configurar o prazo de identificação.** Quando habilitado, o equipamento pode solicitar a identificação e registrar uma falha se o prazo expirar. Para desativar o prazo, envie `identification_timeout_enabled: false`.

```json
{
  "type": "CARD_DRIVER",
  "parameters": [
    {
      "action": "configure_matching",
      "identification_timeout_enabled": true,
      "identification_timeout_seconds": 240
    }
  ]
}
```

**Configurar o protocolo SGBRAS.** Para [leitores SGBRAS](../../implantacao-e-setup/perifericos/leitores-sgbras.md), `AB00` mantém o número decimal enviado pelo leitor; `AB02` inverte a ordem dos quatro bytes desse número e representa o resultado em decimal. O protocolo não altera a frequência do cartão.

Por exemplo, para o número lido `1728862311`, os bytes são `67 0C 58 67` em hexadecimal:

| Protocolo | Bytes | Número para cadastro |
|---|---|---|
| `AB00` | `67 0C 58 67` | `1728862311` |
| `AB02` | `67 58 0C 67` | `1733823591` |

Use em `card_number` o número correspondente ao protocolo configurado. Em exemplos de leitores SGBRAS, cartões de 125 kHz são usados com `AB00` e cartões de 13,56 MHz com `AB02`; a frequência, por si só, não determina o formato do número. Para selecionar o protocolo, considere o número fornecido pelo leitor e o usado no cadastro:

```json
{
  "type": "CARD_DRIVER",
  "parameters": [
    {
      "action": "configure_matching",
      "protocol": "AB02"
    }
  ]
}
```

Também é possível informar `protocol` em `register_driver` para associá-lo a um cartão.

```json
{
  "type": "CARD_DRIVER",
  "parameters": [
    {
      "action": "register_driver",
      "card_number": "123456",
      "driver_id": "motorista-01",
      "protocol": "AB02"
    }
  ]
}
```

**Configurar correspondência na nuvem:**

```json
{
  "type": "CARD_DRIVER",
  "parameters": [
    {
      "action": "configure_matching",
      "match_enabled": true,
      "cloud_match_enabled": true
    }
  ]
}
```

Quando um evento de identificação contém dados de correspondência e a validação na nuvem não está desabilitada, a plataforma verifica se o cartão e o dispositivo compartilham ao menos uma equipe. Essa validação pode alterar o resultado informado pelo equipamento; a falta de vínculo ou uma falha na consulta pode resultar em `NOT_MATCHED`. O cadastro local por `register_driver` não cria esses vínculos. O exemplo altera apenas as opções informadas e não liga o módulo nem modifica `edge_match_enabled`.

:::warning[Compatibilidade]

Habilitar `cloud_match_enabled` não garante, por si só, a validação na nuvem. Quando a correspondência local está desabilitada, o evento pode ser enviado sem dados de correspondência e não passa por essa validação. Confirme a compatibilidade com o time de desenvolvimento da V3 antes de depender da validação exclusivamente na nuvem.

:::

**Desabilitar o módulo:**

```json
{
  "type": "CARD_DRIVER",
  "parameters": [
    {
      "action": "enable_identification",
      "enabled": false
    }
  ]
}
```

Em algumas versões, o leitor é iniciado na transição de ignição ligada; habilitar o módulo com a ignição já ligada não garante início imediato da leitura. A confirmação da ordem indica seu processamento, não a leitura de um cartão nem o resultado de uma validação.

### Visão, comunicação e áudio

#### `VISION_CONFIG` — detecção facial

`active_face_detect` é um booleano obrigatório que habilita ou desabilita o processo de detecção facial. Por padrão, a detecção facial é habilitada, mas pode ser desabilitada por esta ordem. Esta ordem não é uma configuração geral do módulo de `visão` nem da detecção de câmera obstruída.

```json
{
  "type": "VISION_CONFIG",
  "parameters": [
    {
      "active_face_detect": true
    }
  ]
}
```

#### `PERIODIC` — telemetria periódica

Configura o envio periódico da telemetria básica do dispositivo, também conhecido como posicionamento periódico. Esse evento sempre contém as coordenadas geográficas; os demais dados e a semântica podem variar conforme o dispositivo.

Os campos são opcionais e, quando informados, devem ser inteiros positivos em segundos:

| Campo | Descrição |
|---|---|
| `on_message_first_seconds` | Tempo até a primeira mensagem após ligar a ignição. |
| `on_message_period_seconds` | Intervalo entre as mensagens periódicas com a ignição ligada. |
| `off_message_periodic_seconds` | Intervalo entre as mensagens periódicas com a ignição desligada. |

No exemplo, a primeira mensagem com a ignição ligada é programada para 180 segundos após a mudança de estado; as seguintes são enviadas a cada 180 segundos. Com a ignição desligada, o intervalo periódico é de 3.600 segundos:

```json
{
  "type": "PERIODIC",
  "parameters": [
    {
      "on_message_period_seconds": 180,
      "on_message_first_seconds": 180,
      "off_message_periodic_seconds": 3600
    }
  ]
}
```

#### `DATAPLAN_CONFIG` — plano de dados

Configura o plano e o bloqueio de dados móveis, conforme o suporte do dispositivo. O consumo é contabilizado pelo próprio dispositivo; a nuvem V3 não possui integração com operadoras de telefonia ou provedores de conectividade para essa contabilização.

`total_mb` é um inteiro em megabytes; `cycle_day` é o dia de renovação; `is_blocked` é booleano e `block_reason` é uma string. Para configurar o plano, forneça `total_mb` e `cycle_day` juntos. Se `is_blocked` for `true`, informe `block_reason`; para `false`, não informe motivo.

```json
{
  "type": "DATAPLAN_CONFIG",
  "parameters": [
    {
      "total_mb": 2048,
      "cycle_day": 10,
      "is_blocked": false
    }
  ]
}
```

O dia de renovação deve estar entre 1 e 31.

#### `CONFIG_AUDIO` — configuração global de áudio

Altera o estado global do áudio e/ou `globalVolume`. Envie ao menos um dos campos: `enabled` é booleano e `globalVolume` é numérico entre 0 e 100.

```json
{
  "type": "CONFIG_AUDIO",
  "parameters": [
    {
      "enabled": true,
      "globalVolume": 75
    }
  ]
}
```

O volume de reprodução dos eventos pode ser definido na configuração de cada evento. Alterar `globalVolume` não necessariamente altera esse volume.

#### `CONFIG_AUDIO_EVENT` — áudio de um evento

Use `action: "config"` para ajustar um evento: `eventName`, `eventEnabled`, `soundEnabled`, `voiceEnabled`, `packageName`, `folderName`, `volume` e `isPriority`. As flags são booleanas e `volume` é inteiro de 0 a 100. Informe o nome do evento para aplicar a configuração a ele.

```json
{
  "type": "CONFIG_AUDIO_EVENT",
  "parameters": [
    {
      "action": "config",
      "eventName": "CAMERA_OBSTRUCTED_EVENT",
      "eventEnabled": true,
      "soundEnabled": true,
      "voiceEnabled": false,
      "packageName": "100",
      "folderName": "EVENT_REASON_CAMERA_OBSTRUCTED",
      "volume": 50
    }
  ]
}
```

### `CONFIG` — configuração avançada

Envia parâmetros genéricos para as configurações de módulos do dispositivo. Cada item de `parameters` deve conter `module`, `key`, `type` e `value`, todos como strings. Dependendo do dispositivo, `type` pode ser `boolean`, `int`, `long`, `float`, `double`, `string` ou `json`; mesmo valores numéricos e booleanos são enviados como texto.

Esta é uma operação de baixo nível: módulos e chaves dependem da versão e da configuração do dispositivo. Use-a somente com valores orientados pelo time V3. O aceite da API não garante que o módulo, a chave ou o tipo sejam reconhecidos pelo equipamento.

## Instruções avançadas

Algumas configurações exigem conhecimento mais profundo do equipamento e do ambiente operacional. Em geral, são utilizadas sob orientação do time V3.

Há também instruções reservadas a perfis administrativos, destinadas a diagnóstico e operações especiais. O acesso a esse tipo de recurso depende das permissões concedidas à sua integração.

## Situações da ordem

Durante o ciclo de vida, a ordem pode estar:

- **Aguardando** — ainda não foi processada
- **Em andamento** — já foi encaminhada ou está sendo executada
- **Concluída** — o dispositivo confirmou a execução
- **Não concluída** — houve recusa, falha ou a ordem foi removida

Consulte a referência da API para ver a lista completa de situações e o significado de cada uma.

## Cancelamento

Uma ordem só pode ser cancelada enquanto ainda não foi encaminhada ao dispositivo. Depois disso, é necessário aguardar o resultado ou enviar uma nova instrução, conforme o caso.

## Boas práticas

1. Confirme o status antes de repetir a mesma solicitação
2. Teste em um dispositivo antes de aplicar em toda a frota
3. Considere que equipamentos em campo podem estar temporariamente indisponíveis
4. Mantenha um identificador de rastreio por solicitação quando sua operação exigir auditoria ou conciliação
5. Para cenários avançados ou integrações customizadas, entre em contato com [dev@v3.com.br](mailto:dev@v3.com.br)

## Relação com outras APIs

Ordens dependem do cadastro correto de dispositivos na plataforma. Antes de enviar uma instrução, certifique-se de que o equipamento está registrado e vinculado à estrutura organizacional desejada. Veja também [Gerenciamento](./gerenciamento.md).
