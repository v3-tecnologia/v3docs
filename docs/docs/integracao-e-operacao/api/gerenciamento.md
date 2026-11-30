---
sidebar_position: 9
---

# Gerenciamento

A API de gerenciamento organiza as informações essenciais da operação: quem conduz, como os times estão estruturados, quais frotas existem e quais dispositivos estão associados a cada contexto.

:::info[Referência da API]

Para consultar operações, parâmetros e respostas disponíveis, acesse a [documentação de Gerenciamento](/docs/category/management-api).

:::

## Estrutura organizacional

A plataforma organiza os dados em níveis complementares:

```
Conta
  └── Company Group
       ├── Times
       │    ├── Motoristas
       │    └── Frotas
       └── Dispositivos
```

### Relacionamentos principais

- Um motorista pode estar vinculado a mais de um time, e um time pode ter vários motoristas
- Um dispositivo pertence a uma frota; uma frota pode reunir vários dispositivos
- Frotas e motoristas se conectam aos times, que representam unidades operacionais
- Times e dispositivos podem ser associados diretamente a um Company Group; essas associações são independentes

## O que pode ser gerenciado

### Company Groups

Um **Company Group** agrupa times e dispositivos de uma operação. Seu `id`,
gerado pela Management, é o valor utilizado como `company_group_id` nos vínculos.
O `correlation_id` é uma referência opcional para correlacionar o grupo com um
sistema externo; não substitui o `id` do grupo nas associações.

No reconhecimento facial, a Vision usa o Company Group do dispositivo para
identificar os times cujos escopos de reconhecimento serão consultados. Por
isso, antes de processar eventos de visão, como por exemplo `FACE_MATCH`, o dispositivo deve estar
vinculado ao grupo correto e o grupo deve ter ao menos um time associado. Os
escopos de reconhecimento desses times também precisam estar prontos. Sem essa
configuração, a preparação da inferência facial não é concluída.

Essa exigência é específica do caminho de reconhecimento facial: o treinamento
recebe os times ativos do motorista e não consulta o grupo do dispositivo.
Consulte [Visões](./visoes.md) para os demais pré-requisitos.

#### Criar e associar

As operações usam a [autenticação da Management](./autenticacao.md): um token
com permissão de escrita para criar ou associar e de leitura para consultar.
Os exemplos usam os IDs internos dos cadastros existentes.

1. Crie o grupo ou utilize um grupo já cadastrado:

```bash
curl -X POST "$BASE_URL/v1/management/company-groups" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Grupo Exemplo","correlation_id":"empresa-exemplo-01"}'
```

Uma criação bem-sucedida retorna `201` e o objeto do grupo. Guarde o campo
`id` da resposta como `COMPANY_GROUP_ID`. O `correlation_id` pode ser omitido;
nesse caso, é gerado pela plataforma. Ele é pesquisável, mas não possui
restrição de unicidade no cadastro: mantenha referências externas consistentes.

2. Associe o time ao grupo. Se o dispositivo ainda não tiver o
`company_group_id` correto, associe-o na mesma chamada:

```bash
curl -X PATCH "$BASE_URL/v1/management/company-groups/$COMPANY_GROUP_ID/associations" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"team_ids\":[\"$TEAM_ID\"],\"device_ids\":[\"$DEVICE_ID\"]}"
```

O campo `device_ids` é opcional: omita-o se o dispositivo já estiver associado
ao grupo correto. Também é possível identificar dispositivos pelo array
`imeis`.

Associar um time **não associa automaticamente** seus dispositivos. No fluxo
atual de reconhecimento facial, a Vision usa o `company_group_id` informado
no evento ou consulta esse campo no cadastro do dispositivo; não o deduz a
partir dos times ou da frota. Portanto, o vínculo do dispositivo ao grupo deve
estar configurado, mesmo quando `device_ids` for omitido nesta chamada. A
associação bem-sucedida retorna `200`.

3. Consulte o grupo e confira os times:

```bash
curl "$BASE_URL/v1/management/company-groups/$COMPANY_GROUP_ID" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

Confira também o `company_group_id` no cadastro de cada dispositivo. Verifique
se os times vinculados são os esperados para a operação e se seus escopos de
reconhecimento estão prontos antes de iniciar a utilização. Não confunda
`company_group_id`, `team_id`, ID do motorista e ID do dispositivo: cada um
identifica um recurso diferente.

### Times

Agrupam a operação do dia a dia. São o ponto de partida para organizar motoristas, frotas e permissões de visibilidade na plataforma.

Ao criar um time com `POST /v1/management/teams`, informe o
`company_group_id` do grupo da operação:

```json
{
  "name": "Time Exemplo",
  "company_group_id": "01J00000000000000000000006",
  "correlation_id": "time-exemplo-01"
}
```

Para validar o vínculo, consulte `GET /v1/management/teams/{id}` ou
`GET /v1/management/teams?company_group_id={id}`. A Vision considera os times do
grupo do dispositivo, não apenas os times ligados à sua frota. Criar ou
associar um time ao grupo não configura o grupo dos dispositivos nem prepara
automaticamente os escopos de reconhecimento.

No `PUT /v1/management/teams/{id}`, envie `name`, `company_group_id` e
`correlation_id` com os valores que deseja manter: não é uma atualização
parcial. Ao mudar o grupo, confira os escopos dos times e o contexto de
reconhecimento dos dispositivos afetados.

### Frotas

Representam conjuntos de veículos ou equipamentos sob a mesma gestão. Cada dispositivo deve estar associado a uma frota.

### Motoristas

Identificam quem conduz ou está relacionado à operação. Podem ser associados a um ou mais times conforme a regra do negócio.

### Dispositivos

Registram o equipamento em campo: identificação, vínculo com a frota, dados de contato e configurações operacionais. Também podem exibir informações recentes de conectividade e localização, quando disponíveis.

Ao criar um dispositivo com `POST /v1/management/devices`, configure
explicitamente `company_group_id` para o reconhecimento facial:

```json
{
  "imei": "123456789012345",
  "fleet_id": "01J00000000000000000000007",
  "company_group_id": "01J00000000000000000000006"
}
```

Os IDs são ilustrativos; use os IDs internos dos cadastros existentes. O vínculo
com uma frota ou time não preenche automaticamente o grupo do dispositivo.
Confira `company_group_id` em `GET /v1/management/devices/{id}`; para listar os
dispositivos diretamente associados a um grupo, use
`GET /v1/management/devices?company_group_id={id}` sem combinar outros filtros.

No `PUT /v1/management/devices/{id}`, reenvie os campos editáveis que deseja
preservar, incluindo `company_group_id` e `fleet_id`. Omiti-los não preserva os
vínculos automaticamente. Para alterar somente o grupo, use a operação de
associações do Company Group. O `PATCH /v1/management/devices/{id}` atualiza
status e informações específicas do equipamento; não altera esse vínculo.

## Informações do dispositivo

Além do cadastro, a plataforma pode disponibilizar um retrato atualizado do equipamento, como última comunicação, posição aproximada e indicadores de conexão. Esses dados ajudam a entender se o aparelho está ativo antes de enviar ordens ou consultar eventos.

Nem todo dispositivo terá todas as informações preenchidas o tempo todo — isso depende da comunicação recente com a plataforma.

## Consultas e filtros

É possível listar dispositivos de forma paginada ou localizar registros específicos por identificadores conhecidos, como o número do equipamento ou códigos de integração definidos pela sua operação.

Ao combinar filtros incompatíveis na mesma consulta, a plataforma pode recusar a requisição. Use um critério por vez, conforme descrito na referência da API.

## Cadastro e atualização

Há operações para criar, consultar, alterar e remover as entidades da estrutura organizacional. Alterações em dispositivos podem envolver tanto dados de cadastro quanto informações operacionais recebidas automaticamente pela plataforma.

Integrações externas normalmente utilizam as operações de cadastro e consulta. Atualizações automáticas de status em tempo real costumam ser tratadas pelos fluxos internos da V3.

## Treinamento facial de motoristas

Para habilitar o reconhecimento facial de um motorista, envie uma imagem pela
Management API. O motorista deve estar cadastrado e vinculado a pelo menos um
time ativo; a imagem será processada para as coleções correspondentes aos times.
O ambiente também precisa ter o fluxo de treinamento e o provedor facial
configurados.

### Enviar a imagem

Use um token com permissão de escrita na Management API e envie o arquivo no
campo `file`, em `multipart/form-data`:

```bash
curl -X POST "$BASE_URL/v1/management/drivers/$DRIVER_ID/media/training" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Idempotency-Key: treinamento-motorista-001" \
  -F "file=@./motorista.jpg"
```

Substitua as variáveis e o arquivo pelos valores da sua integração. A imagem
deve ter entre 1 e 524.288 bytes. JPEG e PNG são recomendados: a API aceita
WebP, mas sua compatibilidade depende do provedor configurado.

O cabeçalho `Idempotency-Key` é opcional e aceita até 256 caracteres. Repetir
uma solicitação pode publicá-la novamente; o consumidor de treinamento trata
duplicatas pelo identificador. Se houver mais de uma face, é possível orientar a
seleção com o campo multipart opcional:

```bash
-F 'bounding_box={"left":0.1,"top":0.2,"width":0.3,"height":0.4}'
```

Os valores são proporções da imagem, não pixels: `left` e `top` partem do canto
superior esquerdo; `width` e `height` devem ser positivos. A caixa deve
intersectar a imagem. Sem ela, o processamento prioriza o lado do motorista
configurado e, entre as candidatas, a maior face.

### Resposta e acompanhamento

Uma resposta `200` informa que a solicitação foi publicada:

```json
{
  "request_id": "identificador-da-solicitacao"
}
```

O treinamento ocorre **de forma assíncrona**. A resposta não confirma que a
face já foi indexada. Guarde o `request_id` para rastrear a solicitação.

Uma imagem ou parâmetros inválidos, ou um motorista sem time ativo, podem
resultar em `422`; motorista inexistente em `404`; e falha de publicação em
`503`. Consulte [Visões](./visoes.md) para entender como a identidade treinada
é utilizada e como os resultados são entregues nos eventos.

## Integração com ordens

Para enviar uma instrução a um equipamento, é necessário primeiro identificá-lo no gerenciamento. O fluxo usual é:

1. Localizar o dispositivo desejado
2. Enviar a ordem correspondente
3. Acompanhar o resultado na API de ordens

Veja [Ordens](./ordens.md) para mais detalhes sobre instruções remotas.

## Boas práticas

1. Mantenha frotas e dispositivos alinhados à estrutura real da operação
2. Use identificadores de integração consistentes para facilitar conciliação com sistemas externos
3. Antes de comandos em massa, valide cadastro e comunicação recente do equipamento
4. Para modelos de organização específicos, consulte o time V3 em [dev@v3.com.br](mailto:dev@v3.com.br)
