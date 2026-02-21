# 🔌 BOM AI Interface - API Reference

## Base URL
```
http://localhost:3001/api
```

## Authentication
MVP: No authentication required. Production: Add API keys and OAuth.

---

## Endpoints

### Health Check
Check if API is running.

```http
GET /health
```

**Response:**
```json
{
  "status": "OK",
  "timestamp": "2026-02-21T14:30:00.000Z"
}
```

---

### Upload BOM

Parse and store a BOM file (CSV/JSON format).

```http
POST /bom/upload
Content-Type: application/json

{
  "content": "Ref,Description,MPN\nU1,MCU,STM32F407VG",
  "filename": "my-bom.csv"
}
```

**Request Parameters:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `content` | string | ✅ | CSV/JSON content as string |
| `filename` | string | ✅ | Original filename or display name |

**Response (201 Created):**
```json
{
  "bom_id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "my-bom.csv",
  "components_parsed": 45,
  "total_rows": 50,
  "confidence": 0.92,
  "errors": [],
  "warnings": []
}
```

**Error Response (400 Bad Request):**
```json
{
  "error": "Missing BOM content"
}
```

---

### Get BOM

Retrieve a previously uploaded BOM.

```http
GET /bom/{bomId}
```

**Response:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "my-bom.csv",
  "uploaded_at": "2026-02-21T14:30:00.000Z",
  "version": 1,
  "components": [
    {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "bom_id": "550e8400-e29b-41d4-a716-446655440000",
      "line_number": 2,
      "reference_designator": "U1",
      "description": "Microcontroller",
      "manufacturer": "STMicroelectronics",
      "manufacturer_part_number": "STM32F407VG",
      "quantity": 1,
      "unit": "pcs",
      "cost_estimate": 8.50,
      "provenance": {
        "parsed_from_line": 2,
        "parser_confidence": 0.95,
        "user_confirmed": false,
        "source": "auto-parsed"
      }
    }
  ],
  "metadata": {
    "total_lines": 50,
    "parsed_lines": 45,
    "confidence_score": 0.92,
    "parser_used": "csv-parser"
  }
}
```

---

### List BOMs

Get all uploaded BOMs.

```http
GET /bom
```

**Response:**
```json
{
  "boms": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "my-bom.csv",
      "uploaded_at": "2026-02-21T14:30:00.000Z",
      "version": 1,
      "components": [...]
    }
  ],
  "count": 1
}
```

---

### Get Component Alternatives

Find replacement components for a single part.

```http
GET /bom/{bomId}/component/{componentId}/alternatives
```

**Path Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `bomId` | UUID | BOM identifier |
| `componentId` | UUID | Component identifier |

**Response:**
```json
{
  "component_id": "123e4567-e89b-12d3-a456-426614174000",
  "original_mpn": "STM32F407VG",
  "alternatives": [
    {
      "id": "alt-001",
      "component_id": "123e4567-e89b-12d3-a456-426614174000",
      "original_mpn": "STM32F407VG",
      "alternative_mpn": "STM32F427VI",
      "alternative_manufacturer": "STMicroelectronics",
      "supplier": "Digi-Key",
      "similarity_score": 0.88,
      "total_score": 0.87,
      "sub_scores": {
        "price_score": 0.90,
        "availability_score": 0.95,
        "spec_match_score": 0.88,
        "lead_time_score": 0.80
      },
      "price": 8.45,
      "currency": "USD",
      "availability_qty": 5000,
      "lead_time_days": 3,
      "pros": [
        "20% cheaper",
        "Excellent availability (5000+ units)",
        "Fast delivery (≤3 days)",
        "Full specification match"
      ],
      "cons": [],
      "spec_comparison": {
        "flash_memory": {
          "original": "1024KB",
          "alternative": "1024KB",
          "match": true
        },
        "ram": {
          "original": "192KB",
          "alternative": "256KB",
          "match": false
        }
      },
      "url": "https://www.digikey.com/..."
    }
  ]
}
```

---

### Get All BOM Alternatives

Find replacements for all components in a BOM.

```http
GET /bom/{bomId}/alternatives
```

**Response:**
```json
{
  "bom_id": "550e8400-e29b-41d4-a716-446655440000",
  "total_components": 45,
  "alternatives": {
    "component-id-1": [
      { "alternative_mpn": "...", "total_score": 0.87, ... },
      { "alternative_mpn": "...", "total_score": 0.82, ... }
    ],
    "component-id-2": [
      { "alternative_mpn": "...", "total_score": 0.91, ... }
    ]
  }
}
```

---

### Generate Report

Export BOM analysis in various formats.

```http
POST /bom/{bomId}/report
Content-Type: application/json

{
  "format": "json",
  "includeExecutiveSummary": true,
  "includeDetailedAnalysis": true
}
```

**Request Parameters:**
| Field | Type | Options | Description |
|-------|------|---------|-------------|
| `format` | string | `json`, `xlsx`, `pdf` | Output format |
| `includeExecutiveSummary` | boolean | `true`, `false` | Include summary section |
| `includeDetailedAnalysis` | boolean | `true`, `false` | Include component details |

**Response (200 OK):**

Format: `json`
```json
{
  "metadata": {
    "bomId": "550e8400-e29b-41d4-a716-446655440000",
    "bomName": "my-bom.csv",
    "generatedAt": "2026-02-21T14:35:00.000Z",
    "totalComponents": 45
  },
  "executiveSummary": {
    "totalComponents": 45,
    "componentsWithAlternatives": 42,
    "alternativesFound": 210,
    "estimatedCostSavings": "1250.75",
    "percentageWithAlternatives": "93.3"
  },
  "components": [
    {
      "id": "...",
      "reference_designator": "U1",
      "description": "Microcontroller",
      "manufacturer": "STMicroelectronics",
      "mpn": "STM32F407VG",
      "quantity": 1,
      "originalCost": 8.50,
      "alternatives": [...]
    }
  ]
}
```

Format: `xlsx` or `csv`
```csv
Reference,Description,Manufacturer,MPN,Qty,Original Cost,Best Alternative,Alt Price,Lead Time,Score
U1,Microcontroller,STMicroelectronics,STM32F407VG,1,8.50,STM32F427VI,8.45,3days,0.87
```

---

### Add Manual Alternative

Submit a custom alternative component.

```http
POST /bom/{bomId}/component/{componentId}/alternative
Content-Type: application/json

{
  "alternative_mpn": "STM32F429VI",
  "alternative_manufacturer": "STMicroelectronics",
  "supplier": "Mouser",
  "price": 9.12,
  "lead_time_days": 5,
  "reason": "Higher performance variant with more RAM, approved by design team"
}
```

**Request Parameters:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `alternative_mpn` | string | ✅ | Part number of alternative |
| `alternative_manufacturer` | string | ✅ | Manufacturer name |
| `supplier` | string | ✅ | Supplier name |
| `price` | number | ✅ | Unit price in USD |
| `lead_time_days` | number | ✅ | Delivery lead time in days |
| `reason` | string | ❌ | Justification for selection |

**Response (200 OK):**
```json
{
  "success": true,
  "alternative_id": "alt-custom-001",
  "message": "Alternative added successfully"
}
```

---

### Submit Feedback

Rate and comment on an alternative.

```http
POST /feedback
Content-Type: application/json

{
  "alternative_id": "alt-001",
  "user_id": "user@example.com",
  "rating": 4,
  "action": "accepted",
  "comments": "Successfully procured, works as expected"
}
```

**Request Parameters:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `alternative_id` | string | ✅ | Alternative ID |
| `user_id` | string | ❌ | User identifier (defaults to 'anonymous') |
| `rating` | number | ✅ | Score 1-5 |
| `action` | string | ✅ | `accepted`, `rejected`, `under-review` |
| `comments` | string | ❌ | Optional feedback text |

**Response (200 OK):**
```json
{
  "success": true,
  "feedback_id": "fb-001",
  "message": "Feedback recorded"
}
```

---

## Status Codes

| Code | Meaning |
|------|---------|
| 200 | ✅ Success |
| 201 | ✅ Created |
| 400 | ❌ Bad Request (validation error) |
| 404 | ❌ Not Found (resource doesn't exist) |
| 500 | ❌ Server Error (internal error) |

---

## Error Responses

### 400 Bad Request
```json
{
  "error": "Missing required field: MPN"
}
```

### 404 Not Found
```json
{
  "error": "BOM not found"
}
```

### 500 Server Error
```json
{
  "error": "Internal server error: database connection failed"
}
```

---

## Scoring Formula

```
total_score = (price_score × 0.25) 
            + (availability_score × 0.25)
            + (spec_match_score × 0.30)
            + (lead_time_score × 0.10)
            + (supplier_reliability × 0.10)
```

**Score Interpretation:**
- **0.80 - 1.00**: Excellent replacement
- **0.60 - 0.79**: Good replacement
- **0.40 - 0.59**: Moderate replacement (verify carefully)
- **< 0.40**: Poor replacement (not recommended)

---

## Rate Limiting (Future)

- 100 requests per minute per API key
- 10 concurrent uploads
- Contact support for higher limits

---

## CORS Headers

```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization
```

---

## Example Curl Commands

### Upload BOM
```bash
curl -X POST http://localhost:3001/api/bom/upload \
  -H "Content-Type: application/json" \
  -d '{"content":"Ref,Description,MPN\nU1,MCU,STM32F407VG","filename":"test.csv"}'
```

### Get Alternatives
```bash
curl "http://localhost:3001/api/bom/550e8400-e29b-41d4-a716-446655440000/alternatives"
```

### Download Report
```bash
curl -X POST http://localhost:3001/api/bom/550e8400-e29b-41d4-a716-446655440000/report \
  -H "Content-Type: application/json" \
  -d '{"format":"json","includeExecutiveSummary":true}' \
  -o report.json
```

---

## Webhooks (Future)

Subscribe to events:
- `bom.uploaded`
- `alternatives.generated`
- `feedback.submitted`

---

**API Version:** 0.1.0  
**Last Updated:** February 21, 2026  
**Status:** MVP / Prototype
