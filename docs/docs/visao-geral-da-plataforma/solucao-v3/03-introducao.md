---
sidebar_position: 1
---

# Introdução

## Visão Geral

A **V3API** é o ponto central do nosso ecossistema de videotelemetria. Ela conecta as aplicações dos parceiros aos recursos da plataforma, disponibilizando dados, eventos e `Insights` para apoiar a segurança dos condutores e a gestão de frotas.

Ao redor da API, os módulos da solução integram dispositivos, software embarcado, processamento em nuvem e interfaces de visualização.

## Arquitetura Modular

![V3API no centro do ecossistema V3, conectada aos dispositivos, firmware, nuvem e interfaces de visualização](/img/docs/solucao-v3/solucao-v3-api.svg)

Os componentes que complementam a API são:

- **V3HW**: Responsável pela aquisição dos equipamentos necessários para a captura de dados. Estes equipamentos podem ser adquiridos diretamente via V3, via contato direto com os fabricantes ou através de parcerias estratégicas.

- **V3CORE**: Componentes que conectam dispositivos e processam as informações disponibilizadas pela API:
  - **V3FW**: Software embarcado V3 que amplia as capacidades dos dispositivos compatíveis. Dispositivos homologados com firmware de mercado também podem ser integrados sem utilizá-lo.
  - **V3CLOUD**: Infraestrutura em nuvem que se comunica com os dispositivos, processa e armazena seus dados e sustenta os serviços da API.

- **V3VIEW**: Interfaces para clientes que desejam acessar os recursos da solução por uma plataforma pronta. É possível utilizar a API, as interfaces ou ambas, conforme a necessidade:
  - **V3WEB**: Plataforma web WhiteLabel para clientes que desejam visualizar e gerenciar informações sem desenvolver uma interface própria. Sua aparência pode ser personalizada conforme a identidade visual da sua empresa ou dos seus clientes.
  - **V3APP**: Aplicação para dispositivos Android e iOS que oferece os mesmos recursos disponíveis na plataforma desktop web.
  - **Fleet Tools**: Aplicação de backoffice para configuração e gestão de dispositivos, incluindo provisionamento e diagnósticos.