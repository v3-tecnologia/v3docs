---
sidebar_position: 12
---

# Vision

The Vision platform processes images associated with device events and enriches
the event with computer vision information. Depending on the use cases enabled
for an operation, more than one model may analyze the same image. Results can be
delivered to the integration through webhooks.

This page describes the flow, capabilities, submission of facial training images
and interpretation of results. Availability depends on the environment
configuration, models and services enabled for the tenant.

## Capabilities and use cases

A **use case** defines the requested analysis; the pipeline runs the
corresponding step and returns its result. Selection depends on the event and
configured rules: a supported use case does not necessarily run for every event.

| Use case | Analysis | Example result |
|---|---|---|
| `USE_CASE_FACE_MATCH` | Compares a face with trained identities. | Driver identity, similarity and match indicator. |
| `USE_CASE_PEOPLE_COUNT` | Counts people detected in the image. | Number of people and confidence threshold. |
| `USE_CASE_OBJECT_DETECTION` | Detects objects of configured classes. | Object count; the current configuration includes `cell phone`. |
| `USE_CASE_SEATBELT_DETECTION` | Analyzes the image with the seatbelt model. | Classification, score and anomaly indicator. |
| `USE_CASE_GENERIC` | Generic handling when no specific step is selected. | General processing information; it does not represent a specific detection. |

The flow also has a **facial training** step, separate from inference, to index
driver images. Object detection identifies the **presence** of an object; it
does not prove that the object is being used. Results are probabilistic and
depend on the image, model and thresholds. In particular, validate seatbelt
classification for your operating conditions before using it for critical
decisions.

Labels, thresholds and steps may vary with configuration and deployed version.
Individual passenger recognition, road obstacle detection or PPE detection
should not be assumed merely because people counting or object detection exists.

## Datasets: analysis configuration

A **dataset** is a configuration record identified by `dataset_id` and
associated with a `use_case`. It is not an image or a list of drivers:
it defines reference parameters for analyzing event media, including **DMS**
events. Examples include confidence thresholds and object classes.

### Initial configuration per tenant

Existing datasets are delivered **configured and active by default for each
tenant** as part of platform provisioning. You do not need to create them to
start using the platform. The following tables describe the initial parameters
and values for each use case.

An active dataset does not mean every analysis runs for every event. Operation
rules determine which use cases apply to an event and its media. Datasets do not
replace Management records, identity training or webhook configuration.

### Parameters by use case

These tables describe the parameters currently used by each analysis, including
their names and formats. **They are not an API update contract**: adding an
arbitrary key to `config` does not guarantee that it will be applied.
Currently, the analysis fields editable through a dataset are `threshold` and
`max_faces`; the other values below belong to the default configuration of their
respective analyses.

#### Face matching — `USE_CASE_FACE_MATCH`

| Parameter | Format | Default | Purpose |
|---|---|---|---|
| `threshold` | Integer percentage from `0` to `100` | `80` | Minimum similarity for an identity match. |
| `max_faces` | Positive integer | `4` | Maximum matches returned by the search; not the number of faces or occupants analyzed in an image. |

Result similarity uses a `0` to `1` scale: `0.9653`, for example, means
`96.53%`. A higher threshold makes match selection more restrictive.

#### People counting — `USE_CASE_PEOPLE_COUNT`

| Parameter | Format | Default | Purpose |
|---|---|---|---|
| `people_count_min_confidence` | Number from `0` to `1` | `0.5` | Minimum confidence to include a person in the count. |

The target class is `person`. Counting does not identify individual occupants
or establish their position in the vehicle.

#### Object detection — `USE_CASE_OBJECT_DETECTION`

| Parameter | Format | Default | Purpose |
|---|---|---|---|
| `object_detect_classes` | Class name or list of names | `["cell phone"]` | Target object classes; the initial configuration looks for cell phones. |
| `object_detect_min_confidence` | Number from `0` to `1` | `0.5` | Minimum confidence to include an object in the result. |

Detecting a cell phone indicates its presence in an image, not its use by the
driver. A class can only be detected if the model available for the operation
supports it.

#### Seatbelt detection — `USE_CASE_SEATBELT_DETECTION`

| Parameter | Format | Default | Purpose |
|---|---|---|---|
| `seatbelt_min_confidence` | Number from `0` to `1` | `0.5` | Minimum confidence, together with a positive class, to indicate `wearing_seatbelt`. |
| `seatbelt_positive_labels` | List of names or comma-separated names | `seatbelt`, `with_seatbelt`, `wearing_seatbelt`, `seat belt` | Classes interpreted as seatbelt presence. |

The default model classification threshold is **`0.8`**, distinct from
`seatbelt_min_confidence`. Results report this threshold as `threshold` and the
classification decision as `matched`; a missing match produces
`seatbelt_not_detected`. Do not treat the `0.5` threshold alone as the complete
seatbelt decision criterion.

#### Generic processing — `USE_CASE_GENERIC`

No detection-specific parameters. It does not enable recognition, counting or
classification by itself.

### Using datasets with events and DMS

1. Use the default datasets already available for the tenant.
2. Configure the required records and associations in
   [Management](./gerenciamento.md), including Company Group, teams and devices
   when identity recognition applies.
3. Send events and their media with the identifiers required for correlation.
   Applicable analyses are selected according to operation rules, including for
   DMS events.
4. Configure the webhook and interpret each executed analysis using the
   thresholds above and considering image quality.

For face matching, the device must have its own `company_group_id`, and the
group's teams must be prepared for recognition. Device membership in a team
alone does not replace this field. Training uses the driver's active teams;
see [Management](./gerenciamento.md) for setup and image submission.

## How information flows through the platform

```mermaid
flowchart TD
    device["Device"]
    event["Event"]
    media["Asynchronously uploaded image"]
    correlation["Correlation by event identifier<br/>Waits for the required event and media"]
    selection["Use case selection<br/>Operation rules and context"]
    inference["Inference<br/>Runs the selected analyses"]
    enrichment["Enriched event<br/>Available results and insights"]
    webhook["Delivery through the configured webhook"]
    integration["Customer integration"]

    device --> event
    device --> media
    event --> correlation
    media --> correlation
    correlation --> selection
    selection --> inference
    inference --> enrichment
    enrichment --> webhook
    webhook --> integration
```

1. **Event and media:** the device sends the event and image separately. Media
   can arrive after the event because upload is asynchronous.
2. **Correlation:** the platform associates the media with the event identifier
   and waits for the required data. An incomplete upload can leave processing
   pending.
3. **Preparation:** rules select use cases and the platform gathers required
   information, such as event context, image references and identity references
   when applicable.
4. **Inference:** the pipeline runs the requested steps using the configured
   models and services. Results from different steps are consolidated.
5. **Result and notification:** the original event is enriched with available
   results, including `insights`, and a message is forwarded to the notification
   service for webhook delivery when configured.

Events without applicable context or required data must not be interpreted as a
negative inference. Skipped or failed steps may not produce an insight. A
pipeline failure can result in an error response and does not mean that all
analyses were completed.

### Example flow: face detect

For a `FACE_DETECTED` event, a device can send a `pending` facial state and an
image. After correlation, processing can run face matching and other use cases
enabled for that event. When the response includes a resolved vision, the
pending state can be updated to `success` or `failure`.

**`success` does not necessarily mean an identity was recognized.** An identity
should only be considered confirmed when the corresponding result indicates a
match; there may be occupants without an identity or no recognized occupants. A
failure can indicate, for example, no detected face or a model error. Other
insights also depend on the steps that actually ran.

## Driver facial training

Training associates an image with a registered driver and their teams. It must
be performed before expecting facial identification for that driver. Submit the
image through the **Management API**; image processing and facial indexing
happen asynchronously afterward.

### Prerequisites

- A registered driver assigned to at least one active team.
- A token authorized to write to the Management API. See
  [Authentication](./autenticacao.md) and [Management](./gerenciamento.md).
- A JPEG or PNG face image up to 512 KiB. The API also accepts WebP, but its
  compatibility depends on the configured processing and provider; prefer JPEG
  or PNG.
- Training flow, storage and facial provider configured for the environment.

### Submit an image

```http
POST /v1/management/drivers/{id}/media/training
Content-Type: multipart/form-data
Authorization: Bearer <TOKEN>
```

The `file` field is required. The optional `Idempotency-Key` header accepts up
to 256 characters. The `request_id` is derived from request data and context;
reusing the key does not prevent the endpoint from publishing again. The
training consumer handles duplicate requests by identifier.

Replace the URL, identifier, token and file with values for your environment:

```bash
curl -X POST "$BASE_URL/v1/management/drivers/$DRIVER_ID/media/training" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Idempotency-Key: driver-training-001" \
  -F "file=@./driver.jpg"
```

Optionally include a multipart field such as
`-F 'bounding_box={"left":0.1,"top":0.2,"width":0.3,"height":0.4}'`.
All four values are relative image proportions, not pixels: `left` and `top`
start at the upper-left corner; `width` and `height` must be positive. The box
helps select a face when more than one is present. Without a box, processing
prioritizes the face on the configured driver side and, among candidates, the
largest face. The box must intersect the image.

A `200` response indicates that the request was published, **not that training
has finished**:

```json
{
  "request_id": "request-identifier"
}
```

After submission, the media is stored, a face is selected and training is
indexed in collections corresponding to the driver's active teams. Completion
may be successful, partial or failed; the system may also require retries or
operational follow-up.

Keep the `request_id` for tracing. An invalid image, driver without an active
team or invalid parameters can result in `422`; a nonexistent driver in `404`;
and an unavailable publisher in `503`. Do not treat the HTTP response as
confirmation that the face is already available for recognition.

## Receiving results through webhooks

Configure a destination in the notification service and validate authentication,
signature and retry behavior as described in
[Notifications](./notificacoes.md). The Vision worker forwards results to the
notification service; internal publication alone does not prove HTTP delivery or
processing by the recipient.

The webhook body contains `id`, `created_at` and an `attributes` list. In the
enriched event, insights are found at
`attributes[].attributes.data.trip_event.insights`. Content depends on the event
and the use cases actually processed. Values in `metadata` are strings; handle
optional fields and new values compatibly.

### `FACE_DETECTED` example

The following JSON is **illustrative** and shows only relevant fields. Other
original event fields and insights may also be present.

```json
{
  "id": "01J00000000000000000000001",
  "created_at": "2026-01-01T10:00:00Z",
  "attributes": [
    {
      "id": "01J00000000000000000000001",
      "category": "EVENT_CATEGORY_VISION",
      "has_media": true,
      "attributes": {
        "data": {
          "trip_event": {
            "insights": [
              {
                "id": "01J00000000000000000000002",
                "locale": "pt_BR",
                "confidence": 0.9653,
                "threshold": 80.0,
                "text": "Identidade do condutor confirmada para a operacao: 01J00000000000000000000003",
                "metadata": {
                  "use_case": "USE_CASE_FACE_MATCH",
                  "source": "pipeline",
                  "source_event_id": "01J00000000000000000000001",
                  "matched": "true",
                  "best_driver_id": "01J00000000000000000000003",
                  "best_score": "0.9653",
                  "threshold": "80.0"
                }
              },
              {
                "id": "01J00000000000000000000004",
                "locale": "pt_BR",
                "text": "Ocupacao dentro do padrao esperado: condutor sozinho.",
                "threshold": 0.5,
                "metadata": {
                  "use_case": "USE_CASE_PEOPLE_COUNT",
                  "source": "pipeline",
                  "source_event_id": "01J00000000000000000000001",
                  "status": "processed",
                  "count": "1",
                  "min_confidence": "0.5"
                }
              },
              {
                "id": "01J00000000000000000000005",
                "locale": "pt_BR",
                "text": "Status da cena normal: nenhum objeto critico identificado.",
                "threshold": 0.5,
                "metadata": {
                  "use_case": "USE_CASE_OBJECT_DETECTION",
                  "source": "pipeline",
                  "source_event_id": "01J00000000000000000000001",
                  "status": "processed",
                  "object_count": "0",
                  "min_confidence": "0.5"
                }
              }
            ],
            "vision": {
              "id": "01J00000000000000000000001",
              "event_name": "FACE_DETECTED",
              "face_detected": {
                "state": {
                  "success": {
                    "occupants": [
                      {
                        "occupant_position": "OCCUPANT_DRIVER",
                        "confidence": 0.96,
                        "identity": {
                          "known_id": "01J00000000000000000000003",
                          "source": "face_recognition",
                          "team_ids": ["01J00000000000000000000006"]
                        },
                        "similarity": 0.9653,
                        "attributes": {
                          "identity_selection": "assumed_driver"
                        }
                      }
                    ]
                  }
                }
              }
            }
          }
        }
      }
    }
  ]
}
```

### Interpreting `vision.face_detected`

The `vision` object is located at
`attributes[].attributes.data.trip_event.vision`. It contains the event's facial
state; `insights`, in the same `trip_event`, complement it with text and
metadata from the analyses that ran.

| Field | Meaning |
|---|---|
| `vision.id` | Vision identifier used to correlate the resolved vision with the original event's vision. |
| `vision.event_name` | Vision event type; `FACE_DETECTED` in the example. |
| `face_detected.state` | Detection state. The device may send `pending`; processing can resolve it to `success` or `failure`. |
| `success.occupants` | List of occupants returned for the detection. Interpret each item separately. |
| `occupant_position` | Occupant position; `OCCUPANT_DRIVER` identifies the driver. |
| `confidence` | Occupant detection confidence, when provided by the device. It is not the facial recognition similarity. |
| `identity.known_id` | ID of the driver matched to the face. It identifies the registered driver, not the provider's internal face ID. |
| `identity.source` | Identity source; `face_recognition` in this flow. |
| `identity.team_ids` | List containing the team where the best match was found, when available. It is not necessarily a list of all the driver's teams or all teams searched. |
| `similarity` | Similarity score between the face and the matched identity. In the example, `0.9653` corresponds to 96.53%. |
| `attributes.identity_selection` | How the occupant was associated with the searched face; `assumed_driver` indicates the driver was assumed. Other values are possible. |

The example uses `team_ids` and `known_id` in **snake_case**, as in the webhook
JSON above; `teamIds` and `knownId` are the camelCase forms of the same fields
in protobuf JSON representations that use that convention.

`success` means the step has a result, but **does not guarantee an identity was
recognized**. The list may be empty or contain occupants without `identity`.
Even with an identity, `team_ids` may be empty or absent if the best match's
team is unavailable. Associating an identity with an occupant also depends on
available positions and bounding boxes; do not assume every occupant receives
the same identity.

On failure, the state may contain, for example:

```json
{
  "state": {
    "failure": {
      "error_code": "NO_FACE_DETECTED",
      "error_message": "no face found in the inference frame"
    }
  }
}
```

`NO_FACE_DETECTED` means no face was found in the analyzed image; `MODEL_ERROR`
may indicate a model error or a facial step that did not run. Handle fields and
states as received and do not confuse a failure with an unrecognized identity.

### Interpreting insights

**Insights are interpretations of events.** For media events, they are
associated with the interpretations produced by the artificial intelligence
models used to analyze images. They translate analysis results into information
and useful guidance for fleet managers about the context an image depicts or
suggests, such as cabin occupancy, object presence and safety-related indicators.

An event can contain **zero to N insights**. One image can produce insights from
different analyses, and an event can combine existing insights with new results.
The number of insights is not the number of people or objects found: a count of
three people, for example, can be summarized in a single insight.

Insights support interpretation and decision-making; they are not absolute
proof of an occurrence. Consider image quality, models, thresholds and operation
policies.

#### Insight structure

In the webhook example, the list is located at
`attributes[].attributes.data.trip_event.insights`.

| Field | Usage |
|---|---|
| `id` | Identifies the insight. |
| `text` | Human-readable summary with the context or guidance resulting from the analysis. |
| `locale` | Text language, such as `pt_BR`. |
| `confidence` | Score associated with the result, when available. Its meaning depends on the analysis; it is not a universal measure of certainty. |
| `threshold` | Threshold reported by the analysis. Interpret it using the scale and context of the corresponding use case. |
| `metadata.use_case` | Identifies the use case that produced the insight. |
| `metadata.source_event_id` | Identifies the source event for correlation. |
| `metadata.correlation_id` | Processing correlation identifier, when provided. |
| Other `metadata` fields | Analysis-specific structured values, detailed below. |

**Values in `metadata` are strings**, even when they represent numbers or
booleans: `"2"`, `"0.5"` and `"false"`, for example. Convert them explicitly
according to the field; do not treat the non-empty string `"false"` as boolean
true. The top-level `confidence` and `threshold` fields are numeric when present.

For integrations and automated rules, use `metadata.use_case` and structured
fields rather than the wording of `text`. Text can vary by language and message
variant. Fields without a value may be empty or absent; do not assume every
analysis supplies the same data.

#### Face matching — `USE_CASE_FACE_MATCH`

Reports whether the analyzed face matches a trained identity. It helps validate
who is associated with an operation or flag an unconfirmed identity.

| Field in `metadata` | Interpretation |
|---|---|
| `matched` | `"true"` for a match; `"false"` when identity was not confirmed. |
| `best_driver_id` | Driver ID associated with the best result, when available. Only consider the identity confirmed if `matched` is `"true"`. |
| `best_score` | Best result score; the recognition described on this page uses a `0` to `1` scale. |
| `threshold` | Recognition threshold; in this case, a percentage from `0` to `100`. |

The insight's `confidence` corresponds to `best_score`. For example,
`confidence: 0.9653` means `96.53%`, while `threshold: 80` means `80%`.
**Do not compare these numbers directly without converting their scales.**

An unconfirmed identity does not prove that the driver is unregistered:
framing, lighting, image quality and thresholds can affect the result.
For structured identity per occupant, also see `vision.face_detected` above.

#### People counting — `USE_CASE_PEOPLE_COUNT`

Summarizes the number of people detected in the image. It can support cabin
occupancy assessment and review against the operation's transport policies.

| Field in `metadata` | Interpretation |
|---|---|
| `count` | Number of people included in the count. |
| `status` | Analysis status; `processed` indicates completed processing. |
| `min_confidence` | Minimum confidence to include a detection, on a `0` to `1` scale. |

The insight's `threshold` corresponds to `min_confidence`. Its `confidence`
does not represent an aggregate confidence for the count and may be zero or
absent.

`count: "0"` means no people were detected under the analysis criteria, not
proof of an empty cabin. `count: "1"` indicates one person; although the text
may describe this as the driver alone, counting by itself does not identify
the person or their position. Higher counts indicate multiple people, not
proof of an operation policy violation.

#### Object detection — `USE_CASE_OBJECT_DETECTION`

Summarizes the presence of objects belonging to the selected classes. The
initial target class is `cell phone`. The insight can guide review of the
image and its operational context.

| Field in `metadata` | Interpretation |
|---|---|
| `object_count` | Number of detected objects of interest. It is not a count of every object in the scene. |
| `status` | Analysis status; `processed` indicates completed processing. |
| `min_confidence` | Minimum confidence to include an object, on a `0` to `1` scale. |

The insight's `threshold` corresponds to `min_confidence`. As with people
counting, `confidence` may be zero or absent and does not represent an
aggregate confidence across all objects.

When a cell phone is detected, the text may highlight its presence. This does
not prove that it is being used or belongs to the driver. `object_count: "0"`
means no target-class detections above the threshold, not an absence of all
risk in the scene. The `metadata` summary does not contain a list of classes
or individual object bounding boxes.

#### Seatbelt detection — `USE_CASE_SEATBELT_DETECTION`

Presents the model's interpretation of seatbelt presence and an anomaly
indicator to support safety review.

| Field in `metadata` | Interpretation |
|---|---|
| `seatbelt_status` | Processing status, such as `processed`; it does not by itself indicate seatbelt use. |
| `seatbelt_label` / `label` | Returned class, such as `seatbelt` or `no_seatbelt`. |
| `seatbelt_score` | Returned classification score; corresponds to the insight's `confidence`. |
| `seatbelt_matched` / `matched` | String indicating whether a positive seatbelt match met the model threshold. |
| `seatbelt_wearing_seatbelt` / `wearing_seatbelt` | String indicating whether class and confidence met the seatbelt-presence criteria. |
| `seatbelt_detection_type` | Decision detail: `wearing_seatbelt`, `seatbelt_but_low_confidence` or `no_seatbelt_detected`. |
| `seatbelt_anomaly_detected` / `anomaly_detected` | `"true"` when the analysis flags an anomaly due to a missing seatbelt match. |
| `seatbelt_anomaly_reason` / `anomaly_reason` | Anomaly reason, such as `no_seatbelt_match`, or `none` when no anomaly is reported. |

Names separated by `/` represent equivalent fields present in the metadata.
The insight's text follows the anomaly indicator.

The insight's `threshold` reports the model threshold on a `0` to `1` scale.
A high `confidence` score can be associated with the `no_seatbelt` class;
**a high score alone does not mean a seatbelt is being worn**. Consider the
class, indicators and detection type together, including matches with low
confidence. Validate the image before concluding a violation or automating
measures.

#### Generic processing — `USE_CASE_GENERIC`

Provides a processing summary without a specific interpretation of identity,
occupancy, objects or safety.

| Field in `metadata` | Interpretation |
|---|---|
| `status` | Reported processing status, such as `processed`. |

A generic completion message does not prove that any specific detection
occurred. Any `confidence` and `threshold` values depend on the reported
result and must not be interpreted as recognition confidence or an absence
of risk.

#### Missing insights

An empty or absent list **does not mean all analyses returned negative
results**. No analysis may apply, required data may not yet be available,
or a step may have been skipped or failed. Steps marked as skipped or failed
do not generate the result insights described above.

Interpret each insight according to its use case and the data actually
received. Do not require a fixed number or specific order of insights per event.

### Best practices

- Use the event ID and, when present, the insight correlation for tracing.
- Handle notifications idempotently: delivery may be repeated.
- Distinguish a negative result, skipped step, error and missing media.
- Restrict access to and retention of images, identities and payloads according
  to the operation's privacy policy.
- Validate inference quality with representative images before automating
  decisions.

For integration details, see [Notifications](./notificacoes.md) and
[Events](./eventos.md). The [Vision reference](/docs/category/vision-api)
describes the documented API operations; confirm their availability in your
environment.
