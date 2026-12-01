import type { SidebarsConfig } from "@docusaurus/plugin-content-docs";

const sidebar: SidebarsConfig = {
  apisidebar: [
    {
      type: "doc",
      id: "current/openapi/webhook-events/webhooks",
    },
    {
      type: "category",
      label: "Received events",
      items: [
        {
          type: "doc",
          id: "current/openapi/webhook-events/webhook-telemetry",
          label: "Telemetry",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "current/openapi/webhook-events/webhook-alert",
          label: "Alerts",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "current/openapi/webhook-events/webhook-connection",
          label: "Connection",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "current/openapi/webhook-events/webhook-health",
          label: "Device health",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "current/openapi/webhook-events/webhook-system",
          label: "System and upload",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "current/openapi/webhook-events/webhook-adas",
          label: "ADAS",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "current/openapi/webhook-events/webhook-dms",
          label: "DMS",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "current/openapi/webhook-events/webhook-driver-behavior",
          label: "Driver behavior",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "current/openapi/webhook-events/webhook-vehicle",
          label: "Vehicle",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "current/openapi/webhook-events/webhook-vision",
          label: "Vision and face recognition",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "current/openapi/webhook-events/webhook-driver-identification",
          label: "Driver identification",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "current/openapi/webhook-events/webhook-geofence",
          label: "Geofences",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "current/openapi/webhook-events/webhook-media",
          label: "Event media",
          className: "api-method event",
        },
        {
          type: "doc",
          id: "current/openapi/webhook-events/webhook-orders",
          label: "Order results",
          className: "api-method event",
        },
      ],
    },
  ],
};

export default sidebar.apisidebar;
