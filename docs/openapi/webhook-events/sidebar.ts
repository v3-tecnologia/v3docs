import type { SidebarsConfig } from "@docusaurus/plugin-content-docs";

const sidebar: SidebarsConfig = {
  apisidebar: [
    {
      type: "doc",
      id: "openapi/webhook-events/webhooks",
    },
    {
      type: "category",
      label: "Eventos recebidos",
      items: [
        {
          type: "doc",
          id: "openapi/webhook-events/webhook-telemetry",
          label: "Telemetria",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "openapi/webhook-events/webhook-alert",
          label: "Alertas",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "openapi/webhook-events/webhook-connection",
          label: "Conexão",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "openapi/webhook-events/webhook-health",
          label: "Saúde do dispositivo",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "openapi/webhook-events/webhook-system",
          label: "Sistema e upload",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "openapi/webhook-events/webhook-adas",
          label: "ADAS",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "openapi/webhook-events/webhook-dms",
          label: "DMS",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "openapi/webhook-events/webhook-driver-behavior",
          label: "Comportamento do motorista",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "openapi/webhook-events/webhook-vehicle",
          label: "Veículo",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "openapi/webhook-events/webhook-vision",
          label: "Visão e reconhecimento facial",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "openapi/webhook-events/webhook-driver-identification",
          label: "Identificação do motorista",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "openapi/webhook-events/webhook-geofence",
          label: "Cercas eletrônicas",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "openapi/webhook-events/webhook-media",
          label: "Mídias de eventos",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "openapi/webhook-events/webhook-orders",
          label: "Resultado de ordens",
          className: "api-method event",
        },
      ],
    },
  ],
};

export default sidebar.apisidebar;
