---
sidebar_position: 10
---

# Orders

The orders system allows you to send instructions and adjustments to field devices remotely, track the progress of each request, and know when it has been completed.

:::info[API Reference]

To consult available operations, parameters, and responses, access the [Orders documentation](/docs/category/order-api).

:::

## Device compatibility

Order availability depends on the device model and configuration. Before sending an order, consult the device page and the table below. API acceptance does not guarantee execution: track the order result on the device.

| Order | [V3 Tracker](../../visao-geral-da-plataforma/solucao-v3/03.01-v3hw/rastreador-v3.md) | [SMARTCAM-01](../../visao-geral-da-plataforma/solucao-v3/03.01-v3hw/smartcam-01.md) | [SMARTCAM-02](../../visao-geral-da-plataforma/solucao-v3/03.01-v3hw/smartcam-02.md) |
|---|---|---|---|
| `ADD_WIFI` | — | Yes | Yes |
| `DELETE_WIFI` | — | Yes | Yes |
| `DEVICE_STATE` | — | Yes | Yes |
| `REBOOT` | — | Yes | Yes |
| `FIRMWARE_UPDATE` | — | Yes | Yes |
| `REQUEST_IMAGE` | — | Yes | Yes |
| `REQUEST_VIDEO` | — | Yes | Yes |
| `OPEN_STREAM` | — | Yes | Yes |
| `CLOSE_STREAM` | — | Yes | Yes |
| `CAM_BEHAVIOR` | — | Yes | Yes |
| `GEOFENCE` | — | Yes | Yes |
| `POSITIONING_CORNERING` | Yes | Yes | Yes |
| `CARD_DRIVER` | — | Yes | Yes |
| `VISION_CONFIG` | — | Yes | Yes |
| `PERIODIC` | Yes | Yes | Yes |
| `DATAPLAN_CONFIG` | — | Yes | Yes |
| `CONFIG_AUDIO` | — | Yes | Yes |
| `CONFIG_AUDIO_EVENT` | — | Yes | Yes |
| `CONFIG` | — | Yes | Yes |

**Yes** indicates that the order is supported; **—** indicates it is not available for the model. Specific features may depend on configuration, version, peripherals, or associated services.

## Purpose

- Request actions on the device, such as reboot or information updates
- Request images or video clips from cameras
- Configure connectivity, alerts, audio, and other operational preferences
- Start or stop image streaming when applicable
- Track whether each request was received, processed, or completed

## How it works

Each request generates one or more orders. The platform records progress until the device confirms execution or reports that it could not be completed.

In general terms, the flow is:

1. Identify the desired device
2. Send the instruction with the required parameters
3. Track order progress
4. Use the result or handle pending items, if any

Multiple instructions can be sent in the same operation. When the action involves more than one camera, the platform may handle each one independently.

### Sending and tracking orders

Send one or more orders to a device with `POST /v1/devices/{device_id}/orders`, or to a fleet with `POST /v1/fleets/{fleet_id}/orders`. The public route requires authentication and permission to write orders.

The request contains an `orders` array. Each order has a `type`, `parameters`, and an optional `correlation_id`. The contents of `parameters` depend on the type. For example:

```json
{
  "orders": [
    {
      "correlation_id": "request-123",
      "type": "CAM_BEHAVIOR",
      "parameters": [
        { "cam_behavior": "recording_only" }
      ]
    }
  ]
}
```

An **HTTP 202 Accepted** response means the request was accepted, not that the device executed it. For the example above, the response has the following structure:

```json
{
  "orders": [
    {
      "id": "01J00000000000000000000000",
      "correlation_id": "request-123",
      "status": "PENDING",
      "links": [
        {
          "rel": "self",
          "href": "https://acme.v3control.com/v1/devices/device-123/orders/01J00000000000000000000000"
        }
      ]
    }
  ]
}
```

`orders` contains the orders created. Each item provides the `id`, the `correlation_id` sent in the request, the initial `PENDING` status, and a `self` link to retrieve the order. If `correlation_id` is omitted, its response value is an empty string. When sending to a fleet, the response contains an order for each device and instruction; use each item's `self` link to track its result individually.

You can also retrieve an order using `GET /v1/devices/{device_id}/orders/{id}` or list orders using `GET /v1/devices/{device_id}/orders`, with pagination and `correlation_id` filters. Some orders may return additional links, such as `streaming` for `OPEN_STREAM`.

The examples below show an individual order object. To send one, place it in the `orders` array shown above. Availability and results depend on firmware version, device configuration, and the services involved.

## Instruction types

The platform offers ready-made instructions for the most common operation scenarios:

| Category | What it allows |
|----------|----------------|
| Device | Reboot the device or request a status update |
| Media | Request a photo or video for a period, by camera |
| Connectivity | Add or remove wireless networks |
| Vision | Enable or disable detection features |
| Communication | Adjust message intervals and behavior |
| Mobile data | Set limits, cycles, and usage rules |
| Audio | Configure global or event-type sound alerts |
| Streaming | Open or close live image transmission |
| Advanced | Specific adjustments guided by the V3 team |

### Device and connectivity

#### `ADD_WIFI` — add a Wi-Fi network

Adds a network on the device. `ssid` and `password` are required, nonempty strings. Do not share passwords in examples or logs.

```json
{ "type": "ADD_WIFI", "parameters": [{ "ssid": "MyNetwork", "password": "<password>" }] }
```

#### `DELETE_WIFI` — remove a Wi-Fi network

Removes the network identified by `ssid`, a required, nonempty string.

```json
{ "type": "DELETE_WIFI", "parameters": [{ "ssid": "MyNetwork" }] }
```

#### `DEVICE_STATE` and `REBOOT`

`DEVICE_STATE` requests device status information; `REBOOT` requests a restart. Neither accepts parameters.

```json
{ "type": "DEVICE_STATE" }
```

```json
{ "type": "REBOOT" }
```

#### `FIRMWARE_UPDATE` — update firmware

`version` is required in numeric `major.minor.patch` format; `is_debug` is an optional Boolean that defaults to `false`. The requested version must be available for the device.

```json
{ "type": "FIRMWARE_UPDATE", "parameters": [{ "version": "2.2.0", "is_debug": false }] }
```

### Images, video, and streaming

#### `REQUEST_IMAGE` — request an image

Requests an image from a camera recording. Specify `cam` as `"0"` or `"1"` and `start` as an RFC 3339 date and time with a time zone. Availability depends on device recordings and storage.

```json
{ "type": "REQUEST_IMAGE", "parameters": [{ "cam": "0", "start": "2026-01-15T12:00:00Z" }] }
```

#### `REQUEST_VIDEO` — request a video clip

Specify `cam`, `start`, and `end` as strings. Dates must use RFC 3339, `end` must be later than `start`, and duration must not exceed **3 minutes**. The requested interval must be available in the device recordings.

```json
{
  "type": "REQUEST_VIDEO",
  "parameters": [{ "cam": "0", "start": "2026-01-15T12:00:00Z", "end": "2026-01-15T12:01:00Z" }]
}
```

#### `OPEN_STREAM` — open a stream

Starts sending live video to an RTMP server.

- `cam`: driver camera (`"0"`) or road camera (`"1"`).
- `rtmp_url`: optional for using your own infrastructure or as directed by V3; provide the complete publishing URL, including domain, port when needed, path, and stream identifier.
- `protocol`: optional; currently, the supported protocol is `"rtmp"`.
- `timeout_seconds`: maximum stream duration in seconds, as a string containing a positive integer. Defaults to **300 seconds** when omitted.

```json
{
  "type": "OPEN_STREAM",
  "parameters": [{ "cam": "1", "protocol": "rtmp", "timeout_seconds": "300" }]
}
```

:::warning[Default destination availability]

Using the V3 streaming service without specifying `rtmp_url` still requires implementation. Currently, the API may accept the request, but the order fails during processing if the URL is omitted.

:::

To publish to your own infrastructure or as directed by V3, include `rtmp_url` in the parameters. For example:

```json
{
  "type": "OPEN_STREAM",
  "parameters": [{
    "cam": "1",
    "protocol": "rtmp",
    "rtmp_url": "rtmp://stream.example.com:1935/live/860000000000001_1_session01",
    "timeout_seconds": "300"
  }]
}
```

The destination can be an RTMP-compatible service such as Wowza Streaming Engine, NGINX with the RTMP module, or SRS. Configure device access, the application, and the identifier according to the chosen service.

When accepting the request, the API returns two links for each order: `self`, to track its status, and `streaming`, a playback address generated by the platform. The `streaming` link follows the convention `https://DOMAIN/v1/video/live/IMEI_CAM_ORDER-ID`.

Example **202 Accepted** response:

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
          "href": "https://acme.v3control.com/v1/devices/device-123/orders/01J00000000000000000000000"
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

In the custom infrastructure example, video is published with the identifier `860000000000001_1_session01`. The returned `streaming` link instead uses the IMEI, camera, and **order ID**, not that identifier. To watch the stream, use the playback address provided by your service.

The `streaming` link is intended for the V3 streaming service and is not the playback address for a custom RTMP server. Even with the V3 service, confirm that the address and identifier match the published stream.

The `PENDING` status means the order has been accepted and is awaiting processing; video may take time to become available. Track the order using the `self` link.

To **watch** video published on the V3 service, use an HLS-compatible player and the HTTP manifest URL, with the same application (`live`) and identifier used for publishing. For the fictitious tenant `acme`, an example playback URL is:

```text
https://acme.v3control.com/v1/medias/streams/video/live/860000000000001_1_session01/index.m3u8
```

The playback domain varies by tenant and environment: `tenant.v3control.com` in production or `tenant.v3sandbox.com` in staging. The playback URL differs from the RTMP publishing URL.

If you use your own RTMP service, configure its address, port, key, and device accessibility according to that service. Playback and the player address depend on the service; it must provide an HLS output for HLS playback.

#### `CLOSE_STREAM` — close a stream

Stops the stream for the specified camera. Provide a single parameter with `cam` set to `"0"` or `"1"`; only the first item is used.

```json
{ "type": "CLOSE_STREAM", "parameters": [{ "cam": "1" }] }
```

#### `CAM_BEHAVIOR` — select video mode

`cam_behavior` is required and accepts:

| Value | Intended behavior |
|---|---|
| `normal` | Ignition-controlled video |
| `recording_only` | Continuous local recording |
| `recording_and_stream` | Continuous recording and RTMP streaming |
| `stream_only` | Continuous streaming without local recording |

```json
{ "type": "CAM_BEHAVIOR", "parameters": [{ "cam_behavior": "recording_only" }] }
```

Send `normal` to return to ignition control. Streaming presets require RTMP URLs already configured on the device; this order does not configure them. Depending on the device and firmware, switching may be asynchronous and order confirmation does not guarantee that video or streaming has started. Confirm `stream_only` behavior without local recording for your device and firmware with the V3 development team.

### Geofences, positioning, and identification

#### `GEOFENCE` — configure a geofence

The API accepts circular (`CIRCLE`) or polygonal (`POLYGON`) fences. For a circle, provide `id`, `type`, `center` with `latitude` and `longitude`, and `radius_meters`; `name`, `enabled`, and `max_speed_kmh` are optional. Polygons use `vertices` with at least three points.

Example circular geofence:

```json
{
  "type": "GEOFENCE",
  "parameters": [{
    "id": "area-01", "type": "CIRCLE", "enabled": true,
    "center": { "latitude": -23.5505, "longitude": -46.6333 },
    "radius_meters": 500
  }]
}
```

Example polygonal geofence:

```json
{
  "type": "GEOFENCE",
  "parameters": [{
    "id": "area-02",
    "name": "Operating area",
    "type": "POLYGON",
    "enabled": true,
    "vertices": [
      { "latitude": -23.5505, "longitude": -46.6333 },
      { "latitude": -23.5505, "longitude": -46.6300 },
      { "latitude": -23.5480, "longitude": -46.6300 },
      { "latitude": -23.5480, "longitude": -46.6333 }
    ]
  }]
}
```

:::warning[Compatibility]

API acceptance does not guarantee that the geofence configuration is applied. Verify device and version compatibility before use.

:::

#### `POSITIONING_CORNERING` — corner detection

Configures corner detection. Provide at least `enabled` (Boolean) or `sensitivity` (`LOW`, `MEDIUM`, or `HIGH`).

The thresholds below represent the accumulated change in direction used for detection:

| `sensitivity` | Threshold |
|---|---:|
| `LOW` | 60° |
| `MEDIUM` | 45° |
| `HIGH` | 30° |

Higher sensitivity requires a smaller change. Detection also depends on other conditions, such as speed and measurement consistency. Values may vary by device and firmware version.

```json
{ "type": "POSITIONING_CORNERING", "parameters": [{ "enabled": true, "sensitivity": "MEDIUM" }] }
```

#### `CARD_DRIVER` — driver identification by card

Configures driver identification by card and matching. For information about readers and installation, see [peripherals](../../implantacao-e-setup/perifericos.md). Feature availability and behavior depend on the device and firmware version. Send `action` in lowercase:

| Action | Use | Required fields |
|---|---|---|
| `enable_identification` | Enables or disables the module and identification. | `enabled` |
| `enable_matching` | Enables or disables the module and local card matching. | `enabled` |
| `configure_matching` | Changes one or more identification and matching settings. | At least one setting in the table below, other than `enabled` alone. |
| `register_driver` | Creates or updates a local card-to-driver association. | `card_number`, `driver_id` |
| `remove_driver` | Removes the local card association. | `card_number` |

The `enable_identification` and `enable_matching` actions with `enabled: false` disable the module, not just the named function. To change settings without disabling the module, use `configure_matching`. Omitted settings in that action retain their previous values. In some versions, `identification_enabled: false` alone does not prevent reading or the identification timeout; to disable the module, use either enabling action with `enabled: false`.

| Parameter | Type | Description |
|---|---|---|
| `enabled` | Boolean | Overall module state; optional in `configure_matching` alongside another setting. |
| `match_enabled` | Boolean | Enables card matching. |
| `identification_enabled` | Boolean | Configures the identification setting; it does not replace `enabled` for enabling the module. |
| `edge_match_enabled` | Boolean | Enables matching against cards registered on the device; also requires `match_enabled`. |
| `cloud_match_enabled` | Boolean | Configures cloud matching; see the limitations below. |
| `identification_timeout_enabled` | Boolean | Enables or disables the identification timeout. |
| `identification_timeout_seconds` | Integer | Timeout duration in seconds; use a positive value. |
| `protocol` | String | For SGBRAS readers, `AB00` uses the original number and `AB02` reverses its byte order. Available for configuration, enabling, and registration actions. |
| `card_number` | String | Card number, required for registration or removal. |
| `driver_id` | String | Driver identifier, required for registration. |
| `driver_name` | String | Driver name, optional for local registration. |

**Enable identification.** This action does not change existing matching settings:

```json
{ "type": "CARD_DRIVER", "parameters": [{ "action": "enable_identification", "enabled": true }] }
```

To identify cards without local or cloud matching, enable identification and also send:

```json
{
  "type": "CARD_DRIVER",
  "parameters": [{
    "action": "configure_matching",
    "match_enabled": false,
    "edge_match_enabled": false,
    "cloud_match_enabled": false
  }]
}
```

**Enable local matching.** For each card, send a `register_driver` order as shown in **Register or update a card** below. To send it to one device, use `POST /v1/devices/{device_id}/orders`; to send it to the devices in a fleet, use `POST /v1/fleets/{fleet_id}/orders`. In both cases, include the order in the request body's `orders` list and track its processing on each device.

Then send the following order through the same endpoint to enable verification of registered cards:

```json
{ "type": "CARD_DRIVER", "parameters": [{ "action": "enable_matching", "enabled": true }] }
```

With local matching active, an unregistered card results in a local identification failure.

**Register or update a card.** Registration is local to the device and does not replace registering the card and its teams on the platform:

```json
{
  "type": "CARD_DRIVER",
  "parameters": [{
    "action": "register_driver",
    "card_number": "123456",
    "driver_id": "driver-01",
    "driver_name": "Example Driver"
  }]
}
```

**Remove a card from the device:**

```json
{ "type": "CARD_DRIVER", "parameters": [{ "action": "remove_driver", "card_number": "123456" }] }
```

**Configure the identification timeout.** When enabled, the device may request identification and report a failure if the timeout expires. To disable the timeout, send `identification_timeout_enabled: false`.

```json
{
  "type": "CARD_DRIVER",
  "parameters": [{
    "action": "configure_matching",
    "identification_timeout_enabled": true,
    "identification_timeout_seconds": 240
  }]
}
```

**Configure the SGBRAS protocol.** For [SGBRAS readers](../../implantacao-e-setup/perifericos/leitores-sgbras.md), `AB00` preserves the decimal number sent by the reader; `AB02` reverses the order of its four bytes and represents the result in decimal. The protocol does not change the card's frequency.

For example, for the number `1728862311` read by the reader, the bytes are `67 0C 58 67` in hexadecimal:

| Protocol | Bytes | Number to register |
|---|---|---|
| `AB00` | `67 0C 58 67` | `1728862311` |
| `AB02` | `67 58 0C 67` | `1733823591` |

Use the number corresponding to the configured protocol in `card_number`. In SGBRAS reader examples, 125 kHz cards are used with `AB00` and 13.56 MHz cards with `AB02`; frequency alone does not determine the number format. Select the protocol based on the number supplied by the reader and the number used for registration:

```json
{ "type": "CARD_DRIVER", "parameters": [{ "action": "configure_matching", "protocol": "AB02" }] }
```

You can also provide `protocol` in `register_driver` to associate it with a card.

```json
{
  "type": "CARD_DRIVER",
  "parameters": [{
    "action": "register_driver",
    "card_number": "123456",
    "driver_id": "driver-01",
    "protocol": "AB02"
  }]
}
```

**Configure cloud matching:**

```json
{
  "type": "CARD_DRIVER",
  "parameters": [{
    "action": "configure_matching",
    "match_enabled": true,
    "cloud_match_enabled": true
  }]
}
```

When an identification event contains match data and cloud validation is not disabled, the platform checks whether the card and device share at least one team. This validation may change the result reported by the device; a missing association or a lookup failure may result in `NOT_MATCHED`. Local registration with `register_driver` does not create these associations. The example changes only the specified settings and does not enable the module or change `edge_match_enabled`.

:::warning[Compatibility]

Enabling `cloud_match_enabled` does not by itself guarantee cloud validation. When local matching is disabled, the event may be sent without match data and is not subject to that validation. Confirm compatibility with the V3 development team before relying on cloud-only validation.

:::

**Disable the module:**

```json
{ "type": "CARD_DRIVER", "parameters": [{ "action": "enable_identification", "enabled": false }] }
```

In some versions, the reader starts on the ignition-on transition; enabling the module when ignition is already on does not guarantee immediate reading. Order confirmation indicates processing, not that a card was read or that validation succeeded.

### Vision, connectivity, and audio

#### `VISION_CONFIG` — face detection

`active_face_detect` is a required Boolean that enables or disables facial detection. Facial detection is enabled by default, but can be disabled with this order. This order is not a general setting for the vision module or camera obstruction detection.

```json
{ "type": "VISION_CONFIG", "parameters": [{ "active_face_detect": true }] }
```

#### `PERIODIC` — periodic telemetry

Configures periodic transmission of basic device telemetry, also known as periodic positioning. This event always contains geographic coordinates; other data and semantics may vary by device.

The fields are optional and, when provided, must be positive integers in seconds:

| Field | Description |
|---|---|
| `on_message_first_seconds` | Time until the first message after ignition is turned on. |
| `on_message_period_seconds` | Interval between periodic messages while ignition is on. |
| `off_message_periodic_seconds` | Interval between periodic messages while ignition is off. |

In the example, the first message with ignition on is scheduled for 180 seconds after the state changes; subsequent messages are sent every 180 seconds. With ignition off, the periodic interval is 3,600 seconds:

```json
{
  "type": "PERIODIC",
  "parameters": [{
    "on_message_period_seconds": 180,
    "on_message_first_seconds": 180,
    "off_message_periodic_seconds": 3600
  }]
}
```

#### `DATAPLAN_CONFIG` — data plan

Configures the mobile data plan and blocking, subject to device support. Data usage is measured by the device itself; the V3 cloud does not integrate with mobile operators or connectivity providers for this measurement.

`total_mb` is an integer in megabytes; `cycle_day` is the renewal day; `is_blocked` is a Boolean and `block_reason` is a string. To configure the plan, provide both `total_mb` and `cycle_day`. If `is_blocked` is `true`, provide `block_reason`; for `false`, omit the reason.

```json
{
  "type": "DATAPLAN_CONFIG",
  "parameters": [{ "total_mb": 2048, "cycle_day": 10, "is_blocked": false }]
}
```

The renewal day must be between 1 and 31.

#### `CONFIG_AUDIO` — global audio settings

Changes global audio state and/or `globalVolume`. Supply at least one field: `enabled` is a Boolean and `globalVolume` is numeric, between 0 and 100.

```json
{ "type": "CONFIG_AUDIO", "parameters": [{ "enabled": true, "globalVolume": 75 }] }
```

Event playback volume may be set in each event's configuration. Changing `globalVolume` does not necessarily change that volume.

#### `CONFIG_AUDIO_EVENT` — event audio

Use `action: "config"` to adjust an event: `eventName`, `eventEnabled`, `soundEnabled`, `voiceEnabled`, `packageName`, `folderName`, `volume`, and `isPriority`. Flags are Boolean and `volume` is an integer from 0 to 100. Provide the event name to apply the configuration to it.

```json
{
  "type": "CONFIG_AUDIO_EVENT",
  "parameters": [{
    "action": "config", "eventName": "CAMERA_OBSTRUCTED_EVENT",
    "eventEnabled": true, "soundEnabled": true, "voiceEnabled": false,
    "packageName": "100", "folderName": "EVENT_REASON_CAMERA_OBSTRUCTED", "volume": 50
  }]
}
```

Sound or voice files must be installed on the device. To install an audio ZIP, use `action: "assets"` with `eventName`, `tenant`, `assetId`, `assetType` (`sound` or `voice`), and the ZIP's SHA-256 `checksum`. Configure the event before installation. Order confirmation does not guarantee successful installation; contact V3 support if needed. If voice is enabled and no voice file exists, sound playback can also be interrupted.

### `CONFIG` — advanced configuration

Sends generic parameters to device module settings. Each item in `parameters` must contain `module`, `key`, `type`, and `value`, all as strings. Depending on the device, `type` may be `boolean`, `int`, `long`, `float`, `double`, `string`, or `json`; numeric and Boolean values are also sent as text.

This is a low-level operation: modules and keys depend on the device version and configuration. Use it only with values recommended by the V3 team. API acceptance does not guarantee that the device recognizes the module, key, or type.

## Advanced instructions

Some settings require deeper knowledge of the equipment and operational environment. They are generally used under guidance from the V3 team.

There are also instructions reserved for administrative profiles, intended for diagnostics and special operations. Access to this type of resource depends on the permissions granted to your integration.

## Order statuses

During its lifecycle, an order can be:

- **Pending** — not yet processed
- **In progress** — already forwarded or being executed
- **Completed** — the device confirmed execution
- **Not completed** — there was a refusal, failure, or the order was removed

Consult the API reference for the complete list of statuses and the meaning of each one.

## Cancellation

An order can only be cancelled while it has not yet been forwarded to the device. After that, you must wait for the result or send a new instruction, as appropriate.

## Best practices

1. Confirm the status before repeating the same request
2. Test on one device before applying to the entire fleet
3. Consider that field equipment may be temporarily unavailable
4. Keep a tracking identifier per request when your operation requires auditing or reconciliation
5. For advanced scenarios or custom integrations, contact [dev@v3.com.br](mailto:dev@v3.com.br)

## Relationship with other APIs

Orders depend on correct device registration on the platform. Before sending an instruction, make sure the equipment is registered and linked to the desired organizational structure. See also [Management](./gerenciamento.md).
