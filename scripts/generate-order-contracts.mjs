import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import pako from "pako";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

let baseApiJsonCache = null;
let baseYamlCache = null;

function getBaseYaml() {
  if (baseYamlCache) return baseYamlCache;
  baseYamlCache = YAML.parse(readFileSync(join(root, "examples/order.yaml"), "utf8"));
  return baseYamlCache;
}

function resolveRef(ref, definitions) {
  if (!ref || !ref.startsWith("#/definitions/")) return null;
  const refName = ref.replace("#/definitions/", "");
  return definitions[refName];
}

function resolveAllRefs(schema, definitions) {
  if (!schema) return schema;
  
  // Handle primitives
  if (typeof schema !== "object") return schema;
  if (Array.isArray(schema)) {
    return schema.map(item => resolveAllRefs(item, definitions));
  }
  
  // Clone object
  const resolved = { ...schema };
  
  // Resolve $ref
  if (resolved.$ref) {
    const refSchema = resolveRef(resolved.$ref, definitions);
    if (refSchema) {
      const merged = { ...refSchema };
      delete merged.$ref;
      return resolveAllRefs(merged, definitions);
    }
  }
  
  // Resolve allOf by merging
  if (resolved.allOf && Array.isArray(resolved.allOf)) {
    const merged = { ...resolved };
    delete merged.allOf;
    
    for (const item of resolved.allOf) {
      const resolvedItem = resolveAllRefs(item, definitions);
      Object.assign(merged, resolvedItem);
    }
    return resolveAllRefs(merged, definitions);
  }
  
  // Recursively resolve nested properties
  if (resolved.properties && typeof resolved.properties === "object") {
    resolved.properties = Object.fromEntries(
      Object.entries(resolved.properties).map(([key, prop]) => [
        key,
        resolveAllRefs(prop, definitions),
      ])
    );
  }
  
  // Recursively resolve items
  if (resolved.items) {
    resolved.items = resolveAllRefs(resolved.items, definitions);
  }
  
  // Recursively resolve oneOf/anyOf/allOf arrays
  if (resolved.oneOf && Array.isArray(resolved.oneOf)) {
    resolved.oneOf = resolved.oneOf.map(item => resolveAllRefs(item, definitions));
  }
  if (resolved.anyOf && Array.isArray(resolved.anyOf)) {
    resolved.anyOf = resolved.anyOf.map(item => resolveAllRefs(item, definitions));
  }
  
  return resolved;
}

function getBaseApiJson() {
  if (baseApiJsonCache) return baseApiJsonCache;
  
  const originalPage = readFileSync(
    join(root, "docs/openapi/order/create-new-order.api.mdx"),
    "utf8"
  );
  const apiMatch = originalPage.match(/^api: (.+)$/m);
  if (!apiMatch) {
    throw new Error("Could not find api field in create-new-order.api.mdx");
  }
  
  const encoded = apiMatch[1];
  const buffer = Buffer.from(encoded, "base64");
  const uint8 = new Uint8Array(buffer);
  const decompressed = pako.ungzip(uint8);
  const str = new TextDecoder().decode(decompressed);
  baseApiJsonCache = JSON.parse(str);
  return baseApiJsonCache;
}

function generateCustomApiField(orderTypeName, orderTypeTitle, orderTypeProperties, sourceDefinitions = {}) {
  const baseJson = getBaseApiJson();
  const yaml = getBaseYaml();
  const definitions = yaml.definitions || {};
  
  // Resolve all references in orderTypeProperties
  const resolvedProperties = resolveAllRefs({ properties: orderTypeProperties }, definitions).properties;
  
  // Build example parameters
  const exampleParams = Object.fromEntries(
    Object.entries(resolvedProperties).map(([name, schema]) => [
      name,
      buildExampleObject(schema, sourceDefinitions),
    ]),
  );
  
  // Create a custom API JSON with only the specific order type
  const customJson = {
    ...baseJson,
    description: baseJson.description,
    parameters: baseJson.parameters,
    requestBody: {
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["orders"],
            properties: {
              orders: {
                type: "array",
                minItems: 1,
                maxItems: 100,
                description: baseJson.requestBody?.content?.["application/json"]?.schema?.properties?.orders?.description,
                items: {
                  type: "object",
                  required: ["type", "parameters"],
                  properties: {
                    type: {
                      type: "string",
                      enum: [orderTypeName],
                      description: "Order type"
                    },
                    correlation_id: {
                      type: "string",
                      description: "Optional request identifier",
                      minLength: 3,
                      maxLength: 50
                    },
                    parameters: {
                      type: "array",
                      minItems: 1,
                      maxItems: 100,
                      description: "Order-specific parameters",
                      items: {
                        oneOf: [
                          {
                            title: orderTypeTitle,
                            type: "object",
                            properties: resolvedProperties
                          }
                        ]
                      }
                    }
                  }
                }
              }
            }
          },
          examples: {
            "application/json": {
              orders: [
                {
                  type: orderTypeName,
                  correlation_id: `CMD_${orderTypeName}_001`,
                  parameters: [exampleParams]
                }
              ]
            }
          }
        }
      },
      required: true
    },
    security: baseJson.security,
    tags: baseJson.tags,
    operationId: baseJson.operationId,
    method: "post",
    path: "/devices/{device_id}/orders",
    servers: baseJson.servers || []
  };
  
  // Compress using pako gzip and encode to base64
  const json = JSON.stringify(customJson);
  const compressed = pako.gzip(json);
  const encoded = Buffer.from(compressed).toString("base64");
  return encoded;
}

const sourcePath = join(root, "examples/source/order.yaml");
const ptPath = join(root, "examples/order.yaml");
const enPath = join(root, "examples/en/order.yaml");
const ptOutputDir = join(root, "docs/openapi/order/contracts");
const enOutputDir = join(root, "i18n/en/docusaurus-plugin-content-docs/current/openapi/order/contracts");
const sidebarOutputPath = join(root, "sidebars/order-contracts.generated.json");
const enTranslationsPath = join(
  root,
  "i18n/en/docusaurus-plugin-content-docs/current.json",
);
const generatedMarker = "generated: order-contract";
const fallbackTitles = {
  CAM_BEHAVIOR: { pt: "Comportamento da câmera", en: "Camera behavior" },
  POSITIONING_CORNERING: { pt: "Posição em curva", en: "Cornering position" },
  GEOFENCE: { pt: "Geofence", en: "Geofence" }
};
const englishTitles = {
  ADD_WIFI: "Add Wi-Fi",
  CONFIG_AUDIO: "Configure audio",
  CONFIG_AUDIO_EVENT: "Configure audio event",
  DELETE_WIFI: "Delete Wi-Fi",
  DEVICE_STATE: "Device state",
  REQUEST_IMAGE: "Request image",
  REQUEST_VIDEO: "Request video",
  REBOOT: "Reboot",
  VISION_CONFIG: "Vision configuration",
  PERIODIC: "Periodic",
  DATAPLAN_CONFIG: "Data plan configuration",
  OPEN_STREAM: "Open stream",
  CLOSE_STREAM: "Close stream",
  CAM_BEHAVIOR: "Camera behavior",
  CARD_DRIVER: "Driver card",
  FIRMWARE_UPDATE: "Firmware update",
  GEOFENCE: "Geofence",
  POSITIONING_CORNERING: "Cornering position"
};

function readYaml(path) {
  const document = YAML.parse(readFileSync(path, "utf8"));
  if (!document?.definitions || !document?.paths) {
    throw new Error(`Expected Swagger definitions and paths in ${path}`);
  }
  return document;
}

function readOperationPageMetadata(locale) {
  const operationPage = locale === "pt"
    ? join(root, "docs/openapi/order/create-new-order.api.mdx")
    : join(
        root,
        "i18n/en/docusaurus-plugin-content-docs/current/openapi/order/create-new-order.api.mdx",
      );
  const content = readFileSync(operationPage, "utf8");
  const api = content.match(/^api: (.+)$/m)?.[1];
  const infoPath = content.match(/^info_path: (.+)$/m)?.[1];
  const sidebarClassName = content.match(/^sidebar_class_name: (.+)$/m)?.[1];

  if (!api || !infoPath) {
    throw new Error(`Missing OpenAPI page metadata in ${operationPage}`);
  }
  return { api, infoPath, sidebarClassName };
}

function refName(ref) {
  return ref?.split("/").at(-1);
}

function normalize(value) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function quote(value) {
  return JSON.stringify(String(value));
}

function exampleValue(name, schema = {}) {
  if (schema.enum?.length) return schema.enum[0];
  if (schema.type === "boolean") return false;
  if (schema.type === "integer" || schema.type === "number") return 1;
  if (schema.type === "array") return [];
  if (schema.type === "object") return {};
  const examples = {
    action: "register_driver",
    cam_behavior: "recording_and_stream",
    card_number: "CARD-12345",
    driver_id: "driver-001",
    driver_name: "Alex Morgan",
    version: "2.4.0",
    latitude: -23.5505,
    longitude: -46.6333,
  };
  return examples[name] ?? "example";
}

function buildExampleObject(schema, definitions = {}) {
  if (!schema || typeof schema !== "object") return "example";
  
  if (schema.enum?.length) return schema.enum[0];
  if (schema.type === "boolean") return false;
  if (schema.type === "integer" || schema.type === "number") return 0;
  if (schema.type === "string") return "example";
  if (schema.type === "array") return [];
  if (schema.type === "object") {
    const result = {};
    for (const [propName, propSchema] of Object.entries(schema.properties ?? {})) {
      result[propName] = buildExampleObject(propSchema, definitions);
    }
    return result;
  }
  
  if (schema.allOf?.length) {
    const refItem = schema.allOf.find(item => item.$ref);
    if (refItem) {
      const refName = refItem.$ref.split("/").pop();
      const refSchema = definitions[refName];
      return buildExampleObject(refSchema, definitions);
    }
  }
  
  if (schema.$ref) {
    const refName = schema.$ref.split("/").pop();
    const refSchema = definitions[refName];
    return buildExampleObject(refSchema, definitions);
  }
  
  return "example";
}

function operationExample(type, definition, sourceDefinitions = {}) {
  // Resolve all $ref in definition properties before building example
  const resolvedProperties = resolveAllRefs(
    { properties: definition.properties ?? {} },
    sourceDefinitions
  ).properties;
  
  const parameters = Object.fromEntries(
    Object.entries(resolvedProperties).map(([name, schema]) => [
      name,
      buildExampleObject(schema, sourceDefinitions),
    ]),
  );
  if (type === "CARD_DRIVER") parameters.action = "register_driver";
  return {
    orders: [
      {
        type,
        correlation_id: `CMD_${type}_001`,
        parameters: [parameters],
      },
    ],
  };
}

function requestSchema(type, title, definition, sourceDefinitions, locale) {
  const pt = locale === "pt";
  
  // Resolve all $ref in definition properties to prevent contamination
  const resolvedProperties = resolveAllRefs(
    { properties: definition.properties ?? {} },
    sourceDefinitions
  ).properties;
  
  return {
    type: "object",
    required: ["orders"],
    properties: {
      orders: {
        type: "array",
        description: pt ? "Lista de ordens a serem processadas." : "List of orders to be processed.",
        items: {
          type: "object",
          required: ["type", "parameters"],
          properties: {
            type: {
              type: "string",
              description: pt ? "Tipo da ordem solicitada." : "Requested order type.",
              enum: [type],
            },
            correlation_id: {
              type: "string",
              description: pt
                ? "Identificador opcional para rastrear a ordem."
                : "Optional identifier used to track the order.",
            },
            parameters: {
              type: "array",
              description: pt
                ? "Parâmetros específicos deste tipo de ordem."
                : "Parameters specific to this order type.",
              items: {
                type: "object",
                title,
                required: definition.required ?? [],
                properties: resolvedProperties,
              },
              example: [operationExample(type, definition, sourceDefinitions).orders[0].parameters[0]],
            },
          },
        },
      },
    },
  };
}

function generatedPage({ locale, type, title, definition, sourceDefinitions }) {
  const pt = locale === "pt";
  const operationMetadata = readOperationPageMetadata(locale);
  const intro = locale === "pt"
    ? `Contrato do tipo de ordem \`${type}\`.`
    : `Contract for the \`${type}\` order type.`;
  const requestHeading = pt ? "Requisição" : "Request";
  const requestBodyTitle = pt ? "Corpo" : "Body";
  const responseLabel = pt ? "Respostas" : "Responses";
  const responseDescriptions = pt
    ? {
        "202": "Ordem enviada para criação",
        "400": "Requisição inválida",
        "401": "Não autorizado",
        "500": "Erro interno do servidor",
      }
    : {
        "202": "Order sent for creation",
        "400": "Invalid request",
        "401": "Unauthorized",
        "500": "Internal server error",
      };
  const body = {
    description: pt ? "Payload para criação de ordens" : "Payload for order creation",
    required: true,
    content: {
      "application/json": {
        schema: requestSchema(type, title, definition, sourceDefinitions, locale),
        example: operationExample(type, definition, sourceDefinitions),
      },
    },
  };
  const responses = Object.fromEntries(
    Object.entries(responseDescriptions).map(([status, description]) => [
      status,
      { description, content: { "application/json": { schema: { type: "object" } } } },
    ]),
  );
  
  // Generate custom API field with only this order type
  const customApiField = generateCustomApiField(type, title, definition.properties || {}, sourceDefinitions);
  
  return [
    "---",
    `id: ${slug(type)}`,
    `title: ${quote(title)}`,
    `description: ${quote(intro)}`,
    `sidebar_label: ${quote(title)}`,
    "hide_title: true",
    "hide_table_of_contents: true",
    `api: ${customApiField}`,
    `sidebar_class_name: ${operationMetadata.sidebarClassName ?? '"post api-method"'}`,
    `info_path: ${operationMetadata.infoPath}`,
    "custom_edit_url: null",
    generatedMarker,
    "---",
    "",
    'import MethodEndpoint from "@theme/ApiExplorer/MethodEndpoint";',
    'import ParamsDetails from "@theme/ParamsDetails";',
    'import RequestSchema from "@theme/RequestSchema";',
    'import StatusCodes from "@theme/StatusCodes";',
    'import Heading from "@theme/Heading";',
    "",
    "<Heading",
    '  as={"h1"}',
    '  className={"openapi__heading"}',
    `  children={${quote(title)}}`,
    ">",
    "</Heading>",
    "",
    "<MethodEndpoint",
    '  method={"post"}',
    '  path={"/devices/{device_id}/orders"}',
    '  context={"endpoint"}',
    ">",
    "</MethodEndpoint>",
    "",
    intro,
    "",
    "<Heading",
    '  id={"request"}',
    '  as={"h2"}',
    '  className={"openapi-tabs__heading"}',
    `  children={${quote(requestHeading)}}`,
    ">",
    "</Heading>",
    "",
    "<ParamsDetails",
    `  parameters={[${JSON.stringify({ description: pt ? "ID do dispositivo" : "Device ID", in: "path", name: "device_id", required: true, schema: { type: "string" } })}]}`,
    ">",
    "</ParamsDetails>",
    "",
    "<RequestSchema",
    `  title={${quote(requestBodyTitle)}}`,
    `  body={${JSON.stringify(body)}}`,
    ">",
    "</RequestSchema>",
    "",
    "<StatusCodes",
    "  id={undefined}",
    `  label={${quote(responseLabel)}}`,
    `  responses={${JSON.stringify(responses)}}`,
    ">",
    "</StatusCodes>",
    "",
  ].join("\n");
}

function findDefinition(document, ref) {
  const name = refName(ref);
  return document.definitions?.[name];
}

const source = readYaml(sourcePath);
const pt = readYaml(ptPath);
const en = readYaml(enPath);
const orderTypes = source.definitions?.["model.OrderType"]?.enum;
if (!Array.isArray(orderTypes)) {
  throw new Error("Could not find model.OrderType.enum");
}

const ptOneOf = pt.definitions?.["dto.OrderDTO"]?.properties?.parameters?.items?.oneOf ?? [];
const enOneOf = en.definitions?.["dto.OrderDTO"]?.properties?.parameters?.items?.oneOf ?? [];
const contracts = [];

for (const orderType of orderTypes) {
  if (["CONFIG", "INTERNAL"].includes(orderType)) continue;
  const sourceDefinitionEntry = Object.entries(source.definitions).find(([name]) =>
    name.startsWith("dto.") &&
      normalize(name.replace(/^dto\./, "").replace(/DTO$/, "")) === normalize(orderType),
  );
  if (!sourceDefinitionEntry) {
    throw new Error(`No DTO schema found for order type ${orderType}`);
  }
  const [definitionKey] = sourceDefinitionEntry;
  const ref = `#/definitions/${definitionKey}`;
  const identifier = slug(orderType);
  const ptVariant = ptOneOf.find((item) => item.$ref === ref);
  const enVariant = enOneOf.find((item) => item.$ref === ref);
  const definitionName = definitionKey.replace(/^dto\./, "").replace(/DTO$/, "");
  const ptTitle = ptVariant?.title ?? fallbackTitles[orderType]?.pt ?? definitionName;
  const enTitle = englishTitles[orderType] ?? enVariant?.title ?? fallbackTitles[orderType]?.en ?? definitionName;
  const ptDefinition = findDefinition(pt, ref);
  const enDefinition = findDefinition(en, ref);
  if (!ptDefinition || !enDefinition) {
    throw new Error(`Missing localized definition for ${ref}`);
  }

  const ptFile = join(ptOutputDir, `${identifier}.api.mdx`);
  const enFile = join(enOutputDir, `${identifier}.api.mdx`);
  const ptLegacyFile = join(ptOutputDir, `${identifier}.mdx`);
  const enLegacyFile = join(enOutputDir, `${identifier}.mdx`);
  const existingPage = existsSync(ptFile) ? readFileSync(ptFile, "utf8") : existsSync(ptLegacyFile) ? readFileSync(ptLegacyFile, "utf8") : "";
  const isManaged = existingPage.includes(generatedMarker);

  if (isManaged || (!existsSync(ptFile) && !existsSync(ptLegacyFile))) {
    const sourceVariant = source.definitions?.["dto.OrderDTO"]?.properties?.parameters?.items?.oneOf?.find((item) => item.$ref === ref);
    if (
      !fallbackTitles[orderType]?.pt &&
      (!ptVariant?.title || ptVariant.title === sourceVariant?.title)
    ) {
      throw new Error(`Add a Portuguese title translation for order type ${orderType} in examples/order.yaml`);
    }

    const sourceProperties = source.definitions[definitionKey]?.properties ?? {};
    for (const [propertyName, sourceProperty] of Object.entries(sourceProperties)) {
      const sourceDescription = sourceProperty.description;
      const localizedDescription = ptDefinition.properties?.[propertyName]?.description;
      if (sourceDescription && localizedDescription === sourceDescription) {
        throw new Error(
          `Translate ${definitionKey}.${propertyName} in examples/order.yaml before generating Portuguese contract pages`,
        );
      }
    }

    mkdirSync(dirname(ptFile), { recursive: true });
    mkdirSync(dirname(enFile), { recursive: true });
    writeFileSync(ptFile, generatedPage({ locale: "pt", type: orderType, title: ptTitle, definition: ptDefinition, sourceDefinitions: source.definitions }));
    writeFileSync(enFile, generatedPage({ locale: "en", type: orderType, title: enTitle, definition: enDefinition, sourceDefinitions: source.definitions }));
    console.log(`Generated PT/EN contract: ${orderType}`);
  }

  const ptPageExists = existsSync(ptFile) || existsSync(ptLegacyFile);
  const enPageExists = existsSync(enFile) || existsSync(enLegacyFile);
  if (!ptPageExists || !enPageExists) {
    throw new Error(`Missing PT/EN contract page for ${orderType}`);
  }
  contracts.push({ id: `openapi/order/contracts/${identifier}`, label: ptTitle, enLabel: enTitle });
}

const sidebarItems = contracts.map(({ id, label }) => ({
  type: "doc",
  id,
  label,
  className: "api-method post",
}));
writeFileSync(sidebarOutputPath, `${JSON.stringify(sidebarItems, null, 2)}\n`);

const translations = JSON.parse(readFileSync(enTranslationsPath, "utf8"));
for (const { id, label, enLabel } of contracts) {
  translations[`sidebar.apiSidebar.doc.${label}`] = {
    message: enLabel,
    description: `Generated sidebar label for ${id}`,
  };
}
writeFileSync(enTranslationsPath, `${JSON.stringify(translations, null, 2)}\n`);
console.log(`Updated generated contract sidebar: ${contracts.length} item(s)`);
