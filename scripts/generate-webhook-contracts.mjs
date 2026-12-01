import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

// Contract sources: protocol-cloud/proto/domain/v1/{events,notifications},
// event-handler-worker/internal/shared/parser and notification-receiver-worker.
const root = new URL("../", import.meta.url);
const eventId = "01J00000000000000000000001";
const timestamp = "2026-01-01T10:00:00Z";
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const str = (description) => ({ type: "string", ...(description && { description }) });
const num = () => ({ type: "number" });
const int = () => ({ type: "integer" });
const bool = () => ({ type: "boolean" });
const date = () => ({ type: "string", format: "date-time" });
const list = (items) => ({ type: "array", items });
const map = () => ({ type: "object", additionalProperties: str() });
const obj = (properties, description) => ({
  type: "object",
  ...(description && { description }),
  properties,
});
const enumeration = (...values) => ({ type: "string", enum: values });

for (const locale of ["pt", "en"]) {
  const t = (pt, en) => (locale === "pt" ? pt : en);
  const int64 = () => str(t(
    "Inteiro de 64 bits representado como string decimal no JSON.",
    "64-bit integer represented as a decimal string in JSON.",
  ));
  const exclusive = t(
    "As variantes deste objeto são mutuamente exclusivas: no máximo uma é enviada. Campos não preenchidos podem ser omitidos.",
    "Variants in this object are mutually exclusive: at most one is sent. Unset fields may be omitted.",
  );
  const variant = (common, branches) => ({
    ...obj({ ...common, ...branches }, exclusive),
    ...(Object.keys(branches).length > 1 && {
      allOf: Object.keys(branches).flatMap((a, i, names) =>
        names.slice(i + 1).map((b) => ({ not: { required: [a, b] } })),
      ),
    }),
  });
  const schemas = {
    EventSub: enumeration(
      "EVENT_SUB_UNSPECIFIED", "EVENT_SUB_ALERT_INFO", "EVENT_SUB_ALERT_CRITICAL", "EVENT_SUB_ALERT_WARNING",
      "EVENT_SUB_CONNECTION_STATUS_CHANGED", "EVENT_SUB_DMS_ADVANCED", "EVENT_SUB_DMS_BASIC",
      "EVENT_SUB_DRIVER_BEHAVIOR_ADVANCED", "EVENT_SUB_DRIVER_BEHAVIOR_BASIC", "EVENT_SUB_HEALTH",
      "EVENT_SUB_ORDER_STATUS", "EVENT_SUB_SYSTEM_UPLOAD", "EVENT_SUB_TELEMETRY_BATTERY",
      "EVENT_SUB_TELEMETRY_IGNITION", "EVENT_SUB_TELEMETRY_LOCATION", "EVENT_SUB_VEHICLE_BLOCK",
      "EVENT_SUB_VISION_ADVANCED", "EVENT_SUB_VISION_BASIC", "EVENT_SUB_DRIVER_IDENTIFICATION",
      "EVENT_SUB_DRIVER_UNIDENTIFIED", "EVENT_SUB_GEOFENCE",
    ),
    Location: obj({
      method: enumeration("LOCATION_METHOD_UNSPECIFIED", "LOCATION_METHOD_GPS", "LOCATION_METHOD_ANDROID_FUSE", "LOCATION_METHOD_WIFI"),
      coordinates: obj({ latitude: num(), longitude: num(), altitude: num(), speed: num() }),
      gnss: obj({
        gnss_class: enumeration("GNSS_CLASS_UNSPECIFIED", "GNSS_CLASS_GPS", "GNSS_CLASS_GLONASS", "GNSS_CLASS_GALILEO", "GNSS_CLASS_BEIDOU", "GNSS_CLASS_QZSS"),
        satellites: int(), fixed: bool(), gps_heading: num(), hdop: num(), vdop: num(),
      }),
      connectivity: obj({ connection_type: str(), signal_strength: int(), cell_id: int64(), timing_advance: int() }),
      fix: obj({ timestamp: int64(), last_timestamp_of_fix: int64() }),
    }),
    BoundingBox: obj({
      x: num(), y: num(), width: num(), height: num(), label: str(),
    }, t(
      "Caixa normalizada (0 a 1), com origem no canto superior esquerdo. Só existe quando fornecida no evento; não é garantida pelos insights de contagem ou detecção.",
      "Normalized box (0 to 1), originating at the top-left corner. Only present when supplied in the event; not guaranteed by count or detection insights.",
    )),
    Insight: obj({
      id: str(), text: str(), locale: str(), confidence: num(), threshold: num(), metadata: map(),
    }, t(
      "Compreensão sobre o contexto do evento. Um evento pode ter de zero a N insights. metadata contém strings; a escala de threshold depende da análise.",
      "An interpretation of the event context. An event may have zero to N insights. metadata values are strings; the threshold scale depends on the analysis.",
    )),
    Version: obj({ major: int(), minor: int(), patch: int() }),
    Hardware: obj({
      model: obj({ name: str(), vendor: str(), version: ref("Version"), attributes: map() }),
      firmware_version: obj({ name: str(), version: ref("Version") }),
      pid: obj({ main: str(), sub: str() }), details: str(), uptime: int64(),
    }),
    ConnectionDetails: obj({
      type: enumeration("CONNECTION_TYPE_UNSPECIFIED", "CONNECTION_TYPE_CELLULAR", "CONNECTION_TYPE_WIFI", "CONNECTION_TYPE_ETHERNET", "CONNECTION_TYPE_BLUETOOTH", "CONNECTION_TYPE_SATELLITE"),
      area: int(), cell_id: int(), mcc: str(), mnc: str(), imei: str(), signal_strength: int(),
      iccid: str(), ip_address: str(), carrier_name: str(), carrier_code: str(),
    }),
    WifiDetails: obj({ ssid: str(), signal_strength: int() }),
    Parameter: obj({ module: str(), key: str(), value: str(), type: str(), additional_params: map() }),
    DeviceOrder: variant({
      id: str(), type: str(), group: ref("OrderGroup"), operation: enumeration("ORDER_OPERATION_TYPE_UNSPECIFIED", "ORDER_OPERATION_TYPE_CREATE", "ORDER_OPERATION_TYPE_DELETE", "ORDER_OPERATION_TYPE_UPDATE"),
      metadata: obj({ status: ref("OrderStatus"), correlation_id: str(), device_id: str(), device_correlation_id: str(), uid: str(), additional_metadata: { type: "object", additionalProperties: true } }),
      parameters: list({ type: "object", additionalProperties: true }),
    }, {
      command: obj({ name: str(), parameters: list(ref("Parameter")) }),
      config: obj({ parameters: list(ref("Parameter")) }),
      ack: obj({ parameters: list(ref("Parameter")) }),
    }),
    Device: obj({
      id: str(), uid: str(), correlation_id: str(), account_id: str(), company_group_id: str(),
      orders: list(ref("DeviceOrder")),
    }),
    OrderGroup: enumeration("ORDER_GROUP_UNSPECIFIED", "ORDER_GROUP_COMMAND", "ORDER_GROUP_CONFIG"),
    OrderStatus: enumeration("ORDER_STATUS_UNSPECIFIED", "ORDER_STATUS_PENDING", "ORDER_STATUS_SENT", "ORDER_STATUS_FAILED", "ORDER_STATUS_ACK", "ORDER_STATUS_NACK", "ORDER_STATUS_DELETED"),
    OrderResult: obj({
      id: str(), correlation_id: str(), group: ref("OrderGroup"), status: ref("OrderStatus"),
      type: str(), created_at: date(), updated_at: date(), deleted_at: date(),
    }),
    BatteryMeasure: obj({
      component: enumeration("BATTERY_COMPONENT_UNSPECIFIED", "BATTERY_COMPONENT_DEVICE", "BATTERY_COMPONENT_VEHICLE"),
      status: enumeration("BATTERY_STATUS_UNSPECIFIED", "BATTERY_STATUS_ONLINE", "BATTERY_STATUS_OFFLINE"), voltage: num(),
    }),
    TelemetryDetails: obj({
      id: str(), status: enumeration("IGNITION_STATUS_UNSPECIFIED", "IGNITION_STATUS_ON", "IGNITION_STATUS_OFF"),
      hardware: ref("Hardware"), connection: ref("ConnectionDetails"), connectivity: ref("WifiDetails"),
      metrics: obj({ device_battery: ref("BatteryMeasure"), vehicle_battery: ref("BatteryMeasure"), odometer: obj({ value: int64() }) }),
      timestamp: date(),
    }),
    DetectedObject: obj({
      id: str(), name: str(), confidence: num(), bounding_boxes: list(ref("BoundingBox")), attributes: map(),
    }),
    OccupantIdentity: obj({
      known_id: str(t("Identificador da identidade reconhecida.", "Recognized identity identifier.")),
      team_ids: list(str()), source: str(),
    }),
    OccupantPosition: enumeration("VEHICLE_OCCUPANT_POSITION_UNSPECIFIED", "OCCUPANT_DRIVER", "OCCUPANT_FRONT_PASSENGER", "OCCUPANT_REAR_LEFT", "OCCUPANT_REAR_CENTER", "OCCUPANT_REAR_RIGHT"),
    Occupant: obj({
      identity: ref("OccupantIdentity"), confidence: num(), similarity: num(), occupant_position: ref("OccupantPosition"),
      bounding_box: ref("BoundingBox"), attributes: map(),
    }),
    FirmwareOccupant: obj({
      occupant_position: ref("OccupantPosition"), confidence: num(), bounding_box: ref("BoundingBox"),
      attributes: map(), provisional_label: str(),
    }),
    FaceState: variant({}, {
      pending: obj({ reason: str(), occupants: list(ref("FirmwareOccupant")) }),
      success: obj({ occupants: list(ref("Occupant")) }, t(
        "Processamento resolvido; não garante identidade reconhecida. Verifique identity em cada ocupante.",
        "Processing resolved; does not guarantee a recognized identity. Inspect each occupant's identity.",
      )),
      failure: obj({ error_code: str(), error_message: str() }),
      timeout: obj({ expired_at: date(), waited_ms: int(), aborted: bool() }),
      no_action: obj({}),
    }),
    FileAddress: obj({
      id: str(), source_id: str(), url: str(),
      metadata: obj({ cam_channel: str(), compression: str(), content_type: str(), file_size: int64(), quality: str(), width: int(), height: int(), checksum: str() }),
      created_at: date(), updated_at: date(),
    }),
    Checksum: obj({
      value: str(), checksum_algorithm: enumeration("CHECKSUM_ALGORITHM_UNSPECIFIED", "CHECKSUM_ALGORITHM_SHA256", "CHECKSUM_ALGORITHM_MD5", "CHECKSUM_ALGORITHM_SHA1", "CHECKSUM_ALGORITHM_SHA512"),
    }),
    VideoCodec: enumeration("VIDEO_CODEC_UNSPECIFIED", "VIDEO_CODEC_H264", "VIDEO_CODEC_H265", "VIDEO_CODEC_MP4", "VIDEO_CODEC_CUSTOM"),
    File: obj({
      metadata: obj({
        id: str(), event_id: str(), name: str(),
        mime_type: enumeration("MIME_TYPE_UNSPECIFIED", "MIME_TYPE_JPEG", "MIME_TYPE_PNG", "MIME_TYPE_WEBP", "MIME_TYPE_MP4", "MIME_TYPE_WEBM", "MIME_TYPE_MOV", "MIME_TYPE_AVI", "MIME_TYPE_OCTET_STREAM"),
        total_size: int64(), chunk_size: int(), total_chunks: int(), archive_checksum: ref("Checksum"), created_at: date(),
        editing: obj({
          operation: enumeration("MEDIA_EDITING_OPERATION_UNSPECIFIED", "MEDIA_EDITING_OPERATION_EXTRACT_FRAME", "MEDIA_EDITING_OPERATION_VIDEO", "MEDIA_EDITING_OPERATION_TIMELAPSE"),
          input_video_codec: ref("VideoCodec"), frame_rate_numerator: int(), frame_rate_denominator: int(), timelapse_interval_us: int64(),
          segments: list(obj({ sequence: int(), byte_offset: int64(), byte_length: int64(), start_offset_us: int64(), end_offset_us: int64(), frame_index: int64(), frame_rate_numerator: int(), frame_rate_denominator: int() })),
        }),
      }),
      chunks: list(obj({
        sequence: int(), data: { type: "string", format: "byte" }, checksum: ref("Checksum"), size: int(), created_at: date(), received_at: date(),
      })),
    }),
  };
  const located = (fields = {}) => obj({ name: str(), ...fields, location: ref("Location") });
  const family = (branches, common = {}) => variant({
    id: str(), event_name: str(), ...common, timestamp: date(),
  }, branches);
  const sameBranches = (names, fields = {}) => Object.fromEntries(names.map((name) => [name, located(fields)]));
  schemas.Telemetry = family({
    battery: located({
      status: enumeration("BATTERY_STATUS_UNSPECIFIED", "BATTERY_STATUS_ONLINE", "BATTERY_STATUS_OFFLINE"),
      component: enumeration("BATTERY_COMPONENT_UNSPECIFIED", "BATTERY_COMPONENT_DEVICE", "BATTERY_COMPONENT_VEHICLE"),
    }),
    ignition: located({ status: enumeration("IGNITION_STATUS_UNSPECIFIED", "IGNITION_STATUS_ON", "IGNITION_STATUS_OFF") }),
    periodic: located(),
  });
  schemas.Alert = family(sameBranches(["collision", "impact", "panic", "sd_card_mounted", "sd_card_unmounted"]));
  schemas.Health = family({ health_check: located() });
  schemas.Connection = family({
    network: located({
      data_plan: obj({ plan_name: str(), status: enumeration("DATA_PLAN_STATUS_UNSPECIFIED", "DATA_PLAN_STATUS_ACTIVE", "DATA_PLAN_STATUS_BLOCKED"), total_mb: int64(), cycle_start: date(), cycle_end: date() }),
      data_usage: obj({ used_mb: num(), total_used_mb: num(), usage_percentage: num() }),
    }),
    sim_card: located({ status: enumeration("SIM_CARD_STATUS_UNSPECIFIED", "SIM_CARD_STATUS_PRESENT", "SIM_CARD_STATUS_ABSENT", "SIM_CARD_STATUS_ERROR") }),
    wifi_connection: located({ wifi_details: ref("WifiDetails"), status: enumeration("WIFI_STATUS_UNSPECIFIED", "WIFI_STATUS_CONNECTED", "WIFI_STATUS_DISCONNECTED", "WIFI_STATUS_CONNECTING", "WIFI_STATUS_FAILED") }),
  }, { details: ref("ConnectionDetails") });
  schemas.System = family({
    upload: located({ source_id: str(), files: list(ref("FileAddress")) }),
    reboot: located({ reason: str() }),
    ping: located({ type: enumeration("PING_TYPE_UNSPECIFIED", "PING_TYPE_ECONOMIC_MODE", "PING_TYPE_TEST_MODE") }),
    report_sent: located({ reason: str() }),
    device_state: located({ source_id: str(), state: str() }),
  });
  schemas.Dms = family(sameBranches([
    "drowsiness", "eye_closure", "gaze_distraction", "gaze_fixation", "pose_distraction_pitch",
    "pose_distraction_yaw", "yawning", "eating", "drinking", "on_phone", "smoking",
  ], { confidence: num(), bounding_box: ref("BoundingBox"), attributes: map() }));
  schemas.DriverBehavior = family(sameBranches([
    "exceeded_max_speed", "persistent_max_speed", "return_to_normal_speed",
    "start_overtaking_speed", "acceleration_harsh", "braking_harsh", "cornering_harsh",
  ], { profile_type: enumeration("DRIVER_BEHAVIOR_PROFILE_TYPE_UNSPECIFIED", "DRIVER_BEHAVIOR_PROFILE_TYPE_BASIC", "DRIVER_BEHAVIOR_PROFILE_TYPE_ADVANCED") }));
  schemas.Vehicle = family({ block: located({ reason: str() }) });
  schemas.Adas = family({
    ...sameBranches(["forward_collision", "pedestrian_detection", "cyclist_detection", "traffic_sign", "lane_departure", "lane_keeping", "generic"], {
      confidence: num(), side: enumeration("SIDE_UNSPECIFIED", "SIDE_LEFT", "SIDE_RIGHT"),
      objects: list(ref("DetectedObject")), attributes: map(),
    }),
    license_plate_detection: located({ confidence: num(), plates: list(str()), detected_objects: list(ref("DetectedObject")), attributes: map() }),
  });
  schemas.Vision = family({
    camera_obstructed: located(),
    face_tracking: located({
      type: enumeration("FACE_EVENT_TYPE_UNSPECIFIED", "FACE_EVENT_TYPE_FACE_TRACKED", "FACE_EVENT_TYPE_FACE_LOST"),
      description: str(), state: ref("FaceState"),
    }),
    face_detected: located({ state: ref("FaceState") }),
    no_face_detected: located(),
    object_detected: located({ objects: list(ref("DetectedObject")) }),
  });
  schemas.DriverIdentification = family({
    identified: obj({
      credential_identifier: str(),
      match: obj({
        result: enumeration("MATCH_RESULT_UNSPECIFIED", "MATCH_RESULT_MATCHED", "MATCH_RESULT_NOT_MATCHED", "MATCH_RESULT_PENDING", "MATCH_RESULT_ERROR"),
        driver_id: str(), correlation_id: str(), metadata: map(),
      }),
      metadata: map(), location: ref("Location"),
    }),
    unidentified: obj({
      cause: obj({ timeout: obj({ timeout_source: enumeration("TIMEOUT_SOURCE_UNSPECIFIED", "TIMEOUT_SOURCE_READER_DEVICE", "TIMEOUT_SOURCE_CAMERA_VIRTUAL"), metadata: map() }) }),
      location: ref("Location"),
    }),
  }, {
    technology: enumeration("IDENTIFICATION_TECHNOLOGY_UNSPECIFIED", "IDENTIFICATION_TECHNOLOGY_RFID", "IDENTIFICATION_TECHNOLOGY_QR_CODE", "IDENTIFICATION_TECHNOLOGY_NFC", "IDENTIFICATION_TECHNOLOGY_BIOMETRY", "IDENTIFICATION_TECHNOLOGY_APP", "IDENTIFICATION_TECHNOLOGY_MANUAL", "IDENTIFICATION_TECHNOLOGY_OTHER"),
    metadata: map(),
  });
  const transition = obj({
    geofence_type: enumeration("GEOFENCE_SHAPE_TYPE_UNSPECIFIED", "GEOFENCE_SHAPE_TYPE_CIRCULAR", "GEOFENCE_SHAPE_TYPE_POLYGONAL"),
    transition: enumeration("TRANSITION_TYPE_UNSPECIFIED", "TRANSITION_TYPE_ENTER", "TRANSITION_TYPE_EXIT"),
  });
  schemas.Geofence = obj({
    id: str(), event_name: str(), metadata: map(), timestamp: date(),
    event: variant({ geofence_id: str(), metadata: map() }, { enter_event: transition, exit_event: transition }),
  });
  const bucket = enumeration("MEDIA_BUCKET_TYPE_UNSPECIFIED", "MEDIA_BUCKET_TYPE_FACES", "MEDIA_BUCKET_TYPE_IMAGES", "MEDIA_BUCKET_TYPE_VIDEOS", "MEDIA_BUCKET_TYPE_ASSETS", "MEDIA_BUCKET_TYPE_AUDIOS", "MEDIA_BUCKET_TYPE_UPLOADS");
  schemas.Media = family({
    image: obj({ file: ref("File"), image_type: enumeration("IMAGE_TYPE_UNSPECIFIED", "IMAGE_TYPE_GIF", "IMAGE_TYPE_JPEG", "IMAGE_TYPE_JPG", "IMAGE_TYPE_PNG", "IMAGE_TYPE_WEBP"), bucket_type: bucket }),
    video: obj({ file: ref("File"), video_codec: ref("VideoCodec"), audio_codec: enumeration("AUDIO_CODEC_UNSPECIFIED", "AUDIO_CODEC_AAC", "AUDIO_CODEC_OPUS", "AUDIO_CODEC_CUSTOM"), bucket_type: bucket }),
    raw: obj({ file: ref("File"), bucket_type: bucket }),
  });

  const definitions = [
    ["telemetry", "Telemetry", "TELEMETRY", t("Telemetria", "Telemetry"), ["trip_event", "standalone_event"], "EVENT_SUB_TELEMETRY_IGNITION", "ignition", { name: "IGNITION_EVENT", status: "IGNITION_STATUS_ON" }],
    ["alert", "Alert", "ALERT", t("Alertas", "Alerts"), ["standalone_event"], "EVENT_SUB_ALERT_CRITICAL", "panic", { name: "PANIC_BUTTON_EVENT" }],
    ["connection", "Connection", "CONNECTION", t("Conexão", "Connection"), ["standalone_event"], "EVENT_SUB_CONNECTION_STATUS_CHANGED", "wifi_connection", { name: "WIFI_CONNECTION_EVENT", status: "WIFI_STATUS_CONNECTED", wifi_details: { ssid: "fleet-network", signal_strength: -55 } }],
    ["health", "Health", "HEALTH", t("Saúde do dispositivo", "Device health"), ["standalone_event"], "EVENT_SUB_HEALTH", "health_check", { name: "HEALTH_CHECK_EVENT" }],
    ["system", "System", "SYSTEM", t("Sistema e upload", "System and upload"), ["standalone_event"], "EVENT_SUB_SYSTEM_UPLOAD", "upload", { name: "UPLOAD_EVENT", source_id: eventId, files: [{ id: "01J00000000000000000000004", source_id: eventId, url: "https://media.example.com/event-image.jpg" }] }],
    ["adas", "Adas", "ADAS", "ADAS", ["trip_event"], "EVENT_SUB_UNSPECIFIED", "forward_collision", { name: "FORWARD_COLLISION_WARNING_EVENT", confidence: 0.94 }],
    ["dms", "Dms", "DMS", "DMS", ["trip_event"], "EVENT_SUB_DMS_ADVANCED", "on_phone", { name: "ON_PHONE_EVENT", confidence: 0.93 }],
    ["driver-behavior", "DriverBehavior", "DRIVER_BEHAVIOR", t("Comportamento do motorista", "Driver behavior"), ["trip_event"], "EVENT_SUB_DRIVER_BEHAVIOR_BASIC", "braking_harsh", { name: "BRAKING_HARSH_EVENT", profile_type: "DRIVER_BEHAVIOR_PROFILE_TYPE_BASIC" }],
    ["vehicle", "Vehicle", "VEHICLE", t("Veículo", "Vehicle"), ["trip_event"], "EVENT_SUB_VEHICLE_BLOCK", "block", { name: "BLOCK_EVENT", reason: "requested" }],
    ["vision", "Vision", "VISION", t("Visão e reconhecimento facial", "Vision and face recognition"), ["trip_event"], "EVENT_SUB_VISION_ADVANCED", "face_detected", {
      name: "FACE_DETECTED", state: { success: { occupants: [{
        occupant_position: "OCCUPANT_DRIVER",
        identity: { known_id: "01J00000000000000000000003", source: "face_recognition", team_ids: ["01J00000000000000000000005"] },
        similarity: 0.9653,
      }] } },
    }],
    ["driver-identification", "DriverIdentification", "DRIVER_IDENTIFICATION", t("Identificação do motorista", "Driver identification"), ["trip_event"], "EVENT_SUB_DRIVER_IDENTIFICATION", "identified", {
      credential_identifier: "card-example",
      match: { result: "MATCH_RESULT_MATCHED", driver_id: "01J00000000000000000000003" },
    }],
    ["geofence", "Geofence", "GEOFENCE", t("Cercas eletrônicas", "Geofences"), ["trip_event"], "EVENT_SUB_GEOFENCE", "event", {
      geofence_id: "01J00000000000000000000006",
      enter_event: { geofence_type: "GEOFENCE_SHAPE_TYPE_CIRCULAR", transition: "TRANSITION_TYPE_ENTER" },
    }],
    ["media", "Media", "SYSTEM", t("Mídias de eventos", "Event media"), ["internal_event"], "EVENT_SUB_SYSTEM_UPLOAD", "image", {
      file: { metadata: { id: "01J00000000000000000000004", event_id: eventId, name: "event-image.jpg", mime_type: "MIME_TYPE_JPEG", total_size: "1024" } },
      image_type: "IMAGE_TYPE_JPEG", bucket_type: "MEDIA_BUCKET_TYPE_IMAGES",
    }],
    ["orders", "OrderResult", "ORDER", t("Resultado de ordens", "Order results"), [], "EVENT_SUB_ORDER_STATUS", null, null],
  ];
  const webhooks = {};
  const envelope = (event) => ({ id: eventId, created_at: timestamp, attributes: [event] });
  const baseEvent = (category, sub, type = "EVENT_TYPE_GENERAL") => ({
    id: eventId, created_at: timestamp, type, category: `EVENT_CATEGORY_${category}`, sub,
  });
  for (const [key, schemaName, category, title, contexts, sub, branch, detail] of definitions) {
    const field = key.replaceAll("-", "_");
    const contextProperties = {};
    for (const context of contexts) {
      contextProperties[context] = obj({
        ...(context === "trip_event" && { trip_id: str() }),
        event_group_name: str(), [field]: ref(schemaName),
        ...(context !== "internal_event" && { location: ref("Location"), insights: list(ref("Insight")) }),
      });
    }
    const attributes = obj({
      device: ref("Device"),
      ...(key === "orders"
        ? { order: ref("OrderResult") }
        : { data: variant({ group_name: str(), telemetry: ref("TelemetryDetails") }, contextProperties) }),
    }, t(
      "Objeto com os atributos deste evento. Não confundir com a lista attributes do envelope.",
      "Object containing this event's attributes. Not the envelope's attributes array.",
    ));
    const event = obj({
      id: str(), created_at: date(),
      type: enumeration(key === "orders" ? "EVENT_TYPE_ORDER" : "EVENT_TYPE_GENERAL"),
      category: enumeration(`EVENT_CATEGORY_${category}`), sub: ref("EventSub"),
      has_media: bool(), status: enumeration("STATUS_UNSPECIFIED", "STATUS_RECEIVED", "STATUS_DELIVERED", "STATUS_FAILED"),
      attributes, metadata: map(),
    });
    const payload = obj({
      id: str(t("Identificador do evento de origem; não é o ID do cadastro do webhook.", "Source event identifier; not the webhook configuration ID.")),
      created_at: date(),
      attributes: list(event),
    }, t(
      "Envelope enviado por POST à URL do cliente. attributes é uma lista de eventos.",
      "Envelope sent by POST to the customer's URL. attributes is an array of events.",
    ));
    const exampleEvent = baseEvent(category, sub, key === "orders" ? "EVENT_TYPE_ORDER" : "EVENT_TYPE_GENERAL");
    exampleEvent.attributes = { device: { id: "01J00000000000000000000002", uid: "123456789012345" } };
    if (key === "orders") {
      exampleEvent.attributes.order = { id: "01J00000000000000000000007", correlation_id: "integration-order-001", group: "ORDER_GROUP_COMMAND", status: "ORDER_STATUS_ACK", type: "REBOOT", updated_at: timestamp };
    } else {
      const context = contexts[0];
      const group = key === "media" ? "MEDIA" : category;
      exampleEvent.attributes.data = {
        group_name: context.replace("_event", "").toUpperCase() + "_EVENT",
        [context]: {
          ...(context === "trip_event" && { trip_id: "01J00000000000000000000008" }),
          event_group_name: group,
          [field]: { id: eventId, event_name: key === "vision" ? "FACE_DETECTED" : detail.name ?? group, [branch]: detail },
        },
      };
      if (key === "vision") {
        exampleEvent.attributes.data[context].insights = [{
          id: "01J00000000000000000000009", text: t("Motorista reconhecido.", "Driver recognized."),
          locale: locale === "pt" ? "pt_BR" : "en_US", confidence: 0.9653, threshold: 80,
          metadata: { use_case: "USE_CASE_FACE_MATCH", matched: "true" },
        }];
      }
    }
    payload.example = envelope(exampleEvent);
    webhooks[key] = {
      post: {
        operationId: `webhook-${key}`,
        summary: title,
        tags: [t("Eventos recebidos", "Received events")],
        description: t(
          `A plataforma envia este payload por **POST para a URL cadastrada pelo cliente**. Não é uma operação REST da V3. O schema apresenta as variantes da família **${title}**; o exemplo é sintético e mostra uma delas. A emissão depende do dispositivo e dos recursos habilitados. Campos opcionais e valores padrão podem ser omitidos; nomes JSON usam snake_case e enums usam nomes simbólicos. Consulte o [guia de Notificações](/docs/docs/integracao-e-operacao/api/notificacoes) para assinatura e confirmação.`,
          `The platform sends this payload by **POST to the customer's registered URL**. This is not a V3 REST operation. The schema describes variants in the **${title}** family; the synthetic example illustrates one variant. Emission depends on the device and enabled features. Optional fields and default values may be omitted; JSON names use snake_case and enums use symbolic names. See the [Notifications guide](/docs/docs/integracao-e-operacao/api/notificacoes) for signature verification and acknowledgment.`,
        ),
        parameters: [
          { name: "X-V3-Signature", in: "header", required: true, description: t("HMAC-SHA256 dos bytes originais do corpo: sha256=<hexadecimal>.", "HMAC-SHA256 of the original body bytes: sha256=<hexadecimal>."), schema: str() },
          { name: "X-V3-Idempotency-Key", in: "header", required: true, description: t("Chave estável para o mesmo evento de origem e URL de destino.", "Stable key for the same source event and destination URL."), schema: str() },
        ],
        requestBody: {
          required: true,
          content: { "application/json": { schema: payload, example: payload.example } },
        },
        responses: {
          "200": { description: t("Recebimento confirmado pelo cliente.", "Receipt acknowledged by the customer.") },
          default: { description: t("Entrega não confirmada. Outros códigos, inclusive 201 e 204, não são considerados sucesso.", "Delivery not acknowledged. Other codes, including 201 and 204, are not treated as success.") },
        },
      },
    };
  }
  const document = {
    openapi: "3.1.0",
    info: {
      title: "Webhooks",
      version: "1.0.0",
      description: t(
        "Referência dos eventos recebidos pela integração do cliente. Cada página contém headers, schema expansível e um exemplo sintético. Estas mensagens são enviadas pela plataforma, não chamadas REST que o cliente deve executar. A presença de um campo no contrato não garante seu preenchimento. Veja o guia de Notificações e a API REST separada para cadastrar URLs.",
        "Reference for events received by the customer's integration. Each page contains headers, an expandable schema and a synthetic example. These messages are sent by the platform, not REST calls for customers to execute. A field in the contract is not guaranteed to be populated. See the Notifications guide and the separate REST API for URL registration.",
      ),
    },
    paths: {},
    webhooks,
    components: { schemas },
  };
  const path = new URL(`examples/${locale === "en" ? "en/" : ""}webhook-events.yaml`, root);
  writeFileSync(path, YAML.stringify(document, { lineWidth: 0, aliasDuplicateObjects: false }));
  console.log(`Generated ${fileURLToPath(path)}`);
}
