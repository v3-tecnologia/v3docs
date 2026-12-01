---
sidebar_position: 13
---

# Notifications

Webhooks deliver platform events to your integration without repeatedly polling
the API. **The platform sends an HTTP POST request to a customer-owned URL**;
your application receives, verifies and acknowledges it.

There are two separate references:

- **[Configuration REST API](/docs/category/notification-webhook):** operations
  your application calls to register, retrieve, update and remove URLs.
- **[Webhook payloads](/docs/openapi/webhook-events/webhooks):**
  messages your application **receives**. Each family has a page with headers,
  an expandable field schema and a synthetic JSON example.

## 1. Configure delivery

Expose an HTTPS URL reachable by the platform and register it using the API:

```bash
curl -X POST "$BASE_URL/v1/notifications/webhooks" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Fleet integration",
    "url": "https://integration.example.com/v3/events",
    "event_names": []
  }'
```

Registration accepts `name`, `url` and `event_names`. **The signing secret and
timeout are not registration fields**; your integration must use the signing
secret configured for the environment.

Do not rely on `event_names` as a delivery filtering guarantee: registered
URLs may currently receive events from other families. Identify and route
each event using the received content.

```mermaid
sequenceDiagram
    participant V3 as V3 platform
    participant Client as Customer endpoint
    participant Queue as Customer processing
    V3->>Client: POST JSON + signature + idempotency key
    Client->>Client: Verify signature and check duplicates
    Client->>Queue: Persist or enqueue durably
    Client-->>V3: HTTP 200 OK
    Queue->>Queue: Process event
```

## 2. Understand the envelope and attributes

The body contains an envelope and an array of events. **There are two distinct
levels named `attributes`:**

| Path | Format | Meaning |
|---|---|---|
| `id` | String | Source event identifier; not the URL registration ID. |
| `created_at` | RFC 3339 timestamp | Source event creation time; not the time of each HTTP attempt. |
| `attributes` | Array | Events included in the notification. Iterate over it even when it contains only one event. |
| `attributes[].id` | String | Identifier of this event entry. |
| `attributes[].type` | Text enum | General type, such as `EVENT_TYPE_GENERAL` or `EVENT_TYPE_ORDER`. |
| `attributes[].category` | Text enum | Event family, such as `EVENT_CATEGORY_DMS`. |
| `attributes[].sub` | Text enum | Subcategory, when populated. |
| `attributes[].has_media` | Boolean | Associated media indicator, when populated. Does not guarantee completed AI analysis. |
| `attributes[].status` | Text enum | Event state; not the HTTP status of this delivery attempt. |
| `attributes[].attributes` | Object | Event-specific data: `device`, `order` and/or `data`. |
| `attributes[].metadata` | Object | Event metadata with string values. |

Reduced example of an ignition event:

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

### Locate event data

Inside `attributes[].attributes`:

- `device`: device identification, including `id`, `uid` and, when populated,
  `company_group_id`.
- `order`: order result, including identifier, correlation and state.
- `data.telemetry`: telemetry context, hardware, connection and metrics.
- `data.trip_event`: trip-associated event, with a `trip_id`.
- `data.standalone_event`: event without trip context.
- `data.internal_event`: media event context.

The three `data` contexts are **alternatives**, not three objects that must
exist together. Each family also has variants: for example, DMS may contain
`on_phone` or `drowsiness`; Vision may contain `face_detected` or
`camera_obstructed`.

### Payload catalog

| Family | Content and variants |
|---|---|
| [Telemetry](/docs/openapi/webhook-events/webhook-telemetry) | Ignition, battery and periodic location; with or without a trip. |
| [Alerts](/docs/openapi/webhook-events/webhook-alert) | Collision, impact, panic and SD card mounting/unmounting. |
| [Connection](/docs/openapi/webhook-events/webhook-connection) | Network, data plan/usage, SIM and Wi-Fi. |
| [Device health](/docs/openapi/webhook-events/webhook-health) | Health check. |
| [System and upload](/docs/openapi/webhook-events/webhook-system) | Upload, ping, reboot, report and device state. |
| [ADAS](/docs/openapi/webhook-events/webhook-adas) | Forward collision, pedestrians, cyclists, signs, lanes and license plates. |
| [DMS](/docs/openapi/webhook-events/webhook-dms) | Drowsiness, eye closure, distraction, yawning, eating, drinking, phone and smoking. |
| [Driver behavior](/docs/openapi/webhook-events/webhook-driver-behavior) | Speed, overtaking, acceleration, braking and harsh cornering. |
| [Vehicle](/docs/openapi/webhook-events/webhook-vehicle) | Blocking and associated reason. |
| [Vision and face recognition](/docs/openapi/webhook-events/webhook-vision) | Face states, occupants, identity, teams and objects. |
| [Driver identification](/docs/openapi/webhook-events/webhook-driver-identification) | Credential, technology, identification result and timeout. |
| [Geofences](/docs/openapi/webhook-events/webhook-geofence) | Entry/exit and monitored area identifier. |
| [Event media](/docs/openapi/webhook-events/webhook-media) | Images, videos and event-associated files. |
| [Order results](/docs/openapi/webhook-events/webhook-orders) | Order state and request correlation. |

The catalog describes the data contract. Emission of each variant depends
on the device and enabled features, not just webhook registration.

### Vision, identity and insights

For face results, inspect
`attributes[].attributes.data.trip_event.vision.face_detected.state`.
Alternatives include `pending`, `success`, `failure`, `timeout` and `no_action`.
**`success` does not guarantee a recognized identity:** inspect
`success.occupants[].identity`, including `known_id`, `source` and `team_ids`.

An event can contain **zero to N insights**, in `trip_event.insights` or
`standalone_event.insights`. They express interpretations of the event context
and, for media, interpretations produced by AI models. Metadata values are
strings. Bounding boxes may exist in some event variants, but current
people-counting and object-detection insights **do not deliver those boxes**.
See [Vision](./visoes.md) to interpret each analysis.

### Compatibility rules

- JSON field names use **snake_case**: `created_at`, `trip_event`, `known_id`
  and `team_ids`.
- Enums use symbolic names rather than their numeric values.
- 64-bit integers are represented as **decimal strings**.
- Unset fields and default values may be omitted; absence does not confirm
  a negative analysis or completed processing.
- Tolerate new fields and enum values. Do not rely on JSON key ordering.

## 3. Verify the request

| Header | Content |
|---|---|
| `Content-Type` | `application/json` |
| `X-V3-Signature` | `sha256=` followed by the hexadecimal HMAC-SHA256 of the body. |
| `X-V3-Idempotency-Key` | Stable key for the same source event and destination URL. |

Compute the HMAC using the configured secret and **the original body bytes**,
before parsing the JSON. Reformatting, reordering or reserializing the JSON
changes the signature.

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

Do not log the secret or include it in source code. The signature authenticates
the body; it does not replace HTTPS or duplicate handling.

## 4. Acknowledge and process safely

1. Verify the signature before processing the event.
2. Check the idempotency key and durably persist or enqueue the delivery,
   coordinating that write with duplicate tracking.
3. Respond with **HTTP `200 OK`** after accepting receipt. An already accepted
   duplicate should also receive `200`, without repeating business effects.
4. Perform slower processing asynchronously.

**Only `200` currently confirms success.** Do not use `201`, `202` or `204`
as acknowledgment. Failures and timeouts may lead to redelivery; do not assume
exactly-once delivery, global ordering or a fixed retry interval. Retry limits
depend on the environment.

Use the event ID for correlation and the header key to recognize delivery
repetitions. The key does not represent an AI analysis state. Do not assume
a separate delivery for each analysis stage.

## Troubleshooting

| Symptom | Check |
|---|---|
| No notifications | Registered URL, HTTPS, DNS and network access to the endpoint. |
| Invalid signature | Environment secret and original body bytes, without transformation. |
| Repeated deliveries | Non-`200` responses, timeout or duplicate tracking not persisted. |
| Missing insight or identity | Received variant, analysis state and setup described in Vision/Management. |
