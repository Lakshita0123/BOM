# 🏛️ BOM AI Interface - System Architecture

## High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                      🌐 User Browser                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────┐  ┌────────────────┐  ┌──────────────────┐ │
│  │  Upload UI      │  │  BOM Viewer    │  │  Alternatives    │ │
│  │  - File Upload  │  │  - Component   │  │  - Ranked List   │ │
│  │  - CSV Paste    │  │    Table       │  │  - Scores        │ │
│  │                 │  │  - Confidence  │  │  - Pros/Cons     │ │
│  └────────┬────────┘  │    Badges      │  │  - Links         │ │
│           │           └────────────────┘  └──────────────────┘ │
│           │                                                      │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  Report Generator                                          │ │
│  │  - Format Selection (JSON, CSV, PDF)                      │ │
│  │  - Download Button                                        │ │
│  └────────────────────────────────────────────────────────────┘ │
│                           │                                      │
└───────────────────────────┼──────────────────────────────────────┘
                            │ HTTP REST
                    ┌───────▼───────┐
                    │   CORS Policy │
                    └───────┬───────┘
                            │
┌───────────────────────────▼──────────────────────────────────────┐
│              🔌 Express.js API Server (Port 3001)                │
├───────────────────────────────────────────────────────────────────┤
│                                                                   │
│  Routes:                                                         │
│  ├─ POST /bom/upload         ──────────────┐                    │
│  ├─ GET  /bom/{id}                         │                    │
│  ├─ GET  /bom/{id}/alternatives            ├─ Route Handler    │
│  ├─ POST /bom/{id}/report                  │                    │
│  ├─ POST /bom/{id}/component/{id}/alt      │                    │
│  └─ POST /feedback           ──────────────┘                    │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ Business Logic Layer                                    │  │
│  ├──────────────────────────────────────────────────────────┤  │
│  │                                                          │  │
│  │  ┌─────────────────┐  ┌──────────────────────────────┐ │  │
│  │  │ BOM Parser      │  │ Comparison Engine           │ │  │
│  │  ├─────────────────┤  ├──────────────────────────────┤ │  │
│  │  │ • CSV Parser    │  │ • Multi-Factor Scoring      │ │  │
│  │  │ • Column        │  │ • Ranking Algorithm         │ │  │
│  │  │   Detection     │  │ • Lead-Time Estimation      │ │  │
│  │  │ • Validation    │  │ • Supplier Matching         │ │  │
│  │  │ • Confidence    │  │ • Pros/Cons Generation      │ │  │
│  │  │   Scoring       │  │                             │ │  │
│  │  └──────┬──────────┘  └────────────┬─────────────────┘ │  │
│  │         │                         │                    │  │
│  │  ┌──────────────────────────────────────┐             │  │
│  │  │ Report Service                       │             │  │
│  │  ├──────────────────────────────────────┤             │  │
│  │  │ • JSON Export                        │             │  │
│  │  │ • CSV/XLSX Export                    │             │  │
│  │  │ • PDF/Text Export                    │             │  │
│  │  │ • Executive Summary Generation       │             │  │
│  │  └──────────────────────────────────────┘             │  │
│  └──────────────────────────────────────────────────────────┘  │
│                         │                                       │
│  ┌──────────────────────▼───────────────────────────────────┐  │
│  │ Data Access Layer (Mock In-Memory DB)                   │  │
│  ├──────────────────────────────────────────────────────────┤  │
│  │                                                          │  │
│  │  ┌────────────┐  ┌──────────────┐  ┌─────────────────┐ │  │
│  │  │ BOMs       │  │ Components   │  │ Alternatives    │ │  │
│  │  │ Storage    │  │ Storage      │  │ Storage         │ │  │
│  │  │            │  │              │  │                 │ │  │
│  │  │ {id, name} │  │ {id, bom_id} │  │ {id, component} │ │  │
│  │  │ {version}  │  │ {ref, desc}  │  │ {score, price}  │ │  │
│  │  │ {uploaded} │  │ {mfg, mpn}   │  │ {pros, cons}    │ │  │
│  │  └────────────┘  └──────────────┘  └─────────────────┘ │  │
│  │                                                          │  │
│  │  ┌─────────────────────┐  ┌───────────────────────────┐ │  │
│  │  │ Quotes Storage      │  │ Feedback Storage        │ │  │
│  │  │ {supplier, price}   │  │ {rating, action}        │ │  │
│  │  │ {availability}      │  │ {comments, timestamp}   │ │  │
│  │  │ {lead_time}         │  │                         │ │  │
│  │  └─────────────────────┘  └───────────────────────────┘ │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                   │
└───────────────────────────────────────────────────────────────────┘
                            │
         ┌──────────────────┼──────────────────┐
         │                  │                  │
    ┌────▼────┐        ┌────▼─────┐     ┌────▼────┐
    │ TypeScript Type   │ Mock Data │     │ Future: │
    │ Definitions       │ (Suppliers)      │ Real APIs│
    │                   │                   │         │
    │ ✓ Component       │ ✓ STM32 Alts    │ ✗ Octopart
    │ ✓ Alternative     │ ✓ LM358 Alts    │ ✗ Digi-Key
    │ ✓ BOM            │ ✓ R/C/L Alts    │ ✗ Mouser
    │ ✓ Feedback        │ ✓ Pricing       │
    │                   │ ✓ Lead Times    │
    └───────────────────┘                   │
                                           └────────┘
```

---

## Data Flow Diagram

```
User Upload
    │
    ▼
┌──────────────────────┐
│ Frontend Upload UI   │
└──────────┬───────────┘
           │
           │ CSV Content
           │
    ┌──────▼──────────┐
    │ POST /upload    │
    └──────┬──────────┘
           │
    ┌──────▼──────────────┐
    │ BOM Parser          │
    │ - Detect columns    │
    │ - Parse rows        │
    │ - Score confidence  │
    └──────┬──────────────┘
           │
    ┌──────▼──────────┐
    │ Store in DB     │
    └──────┬──────────┘
           │
    ┌──────▼──────────────┐
    │ Return BOM ID       │
    └──────┬──────────────┘
           │
    ┌──────▼──────────────┐
    │ Frontend Viewer     │
    │ - Display Table     │
    │ - Show Confidence   │
    └─────────────────────┘


Component Comparison Flow
    │
    ▼
┌──────────────────────┐
│ User Clicks on Comp  │
└──────────┬───────────┘
           │
    ┌──────▼──────────────────┐
    │ GET /alternatives       │
    └──────┬───────────────────┘
           │
    ┌──────▼──────────────┐
    │ Check if cached     │
    │ (in DB)             │
    └──────┬──────────────┘
           │
      ┌────┴─────────┐
      │              │
     YES             NO
      │              │
      ▼              ▼
  [Return]    ┌──────────────────┐
              │ Comparison       │
              │ Engine           │
              ├──────────────────┤
              │ • Fetch mock     │
              │   alternatives   │
              │ • Score each     │
              │ • Generate       │
              │   pros/cons      │
              │ • Cache result   │
              └──────┬───────────┘
                     │
              ┌──────▼───────────┐
              │ Return top-5     │
              │ alternatives     │
              └──────┬───────────┘
                     │
              ┌──────▼───────────┐
              │ Frontend         │
              │ - Display table  │
              │ - Show pros/cons │
              └──────────────────┘


Report Generation Flow
    │
    ▼
┌──────────────────────┐
│ User Requests        │
│ Report               │
└──────────┬───────────┘
           │
    ┌──────▼──────────────────┐
    │ POST /report            │
    │ {format: 'json', ...}   │
    └──────┬───────────────────┘
           │
    ┌──────▼──────────────┐
    │ Report Service      │
    │ - Load BOM          │
    │ - Load alternatives │
    │ - Format by type    │
    │ - Calculate summary │
    └──────┬──────────────┘
           │
      ┌────┴──────────────┬────────┐
      │                   │        │
    JSON              CSV/XLSX    PDF
      │                   │        │
      ▼                   ▼        ▼
   [JSON]         [Text CSV]  [Text]
      │                   │        │
      └───┬──────┬────────┴────────┘
          │      │
      ┌───▼──────▼──────┐
      │ HTTP Response   │
      │ + Attachment    │
      └───┬─────────────┘
          │
      ┌───▼───────────┐
      │ Browser Download
      └────────────────┘
```

---

## Component Scoring Process

```
Input Component:
  STM32F407VG (Cost: $8.50)

         │
         ▼

Get Alternatives from Mock DB:
  ├─ STM32F427VI (Cost: $8.45, Stock: 5000, LT: 3d)
  ├─ STM32F429VI (Cost: $9.12, Stock: 3000, LT: 5d)
  └─ STM32F437VI (Cost: $7.80, Stock: 2000, LT: 7d)

         │
         ▼

Score Each Alternative:
  ┌────────────────────────────────────────┐
  │ STM32F427VI                           │
  ├────────────────────────────────────────┤
  │ Price Score:      0.90 (0.90 × $8.50) │
  │ Availability:     0.95 (5000 units)   │
  │ Spec Match:       0.88 (85% compat)   │
  │ Lead Time:        0.80 (3 days)       │
  │ Supplier Reliability: 0.80 (Digi-Key) │
  │                                        │
  │ Total = (0.90×0.25) + (0.95×0.25) +  │
  │         (0.88×0.30) + (0.80×0.10) +  │
  │         (0.80×0.10) = 0.878 (87.8%)  │
  └────────────────────────────────────────┘

         │
         ▼

Generate Pros & Cons:
  PROS:
  ├─ 0.6% cheaper ($0.05 reduction)
  ├─ Excellent availability (5000+ units)
  ├─ Fast delivery (≤3 days)
  └─ Full specification match

  CONS:
  └─ No significant issues

         │
         ▼

Return to Frontend:
  {
    alternative_mpn: "STM32F427VI",
    total_score: 0.878,
    sub_scores: {...},
    price: 8.45,
    pros: [...],
    cons: [...]
  }
```

---

## Database Schema (In-Memory for MVP)

```
┌─────────────────────────────────────┐
│ BOMs Table                          │
├─────────────────────────────────────┤
│ id          UUID PK                 │
│ name        string                  │
│ uploaded_at timestamp               │
│ version     integer                 │
│ metadata    JSON                    │
└────────┬──────────────────┬─────────┘
         │                  │
         │ 1:M              │ 1:M
         │                  │
    ┌────▼──────────────┐   │
    │ Components Table  │   │
    ├───────────────────┤   │
    │ id         UUID PK   │
    │ bom_id     UUID FK──┘
    │ ref_des    string   │
    │ description string  │
    │ manufacturer string │
    │ mpn         string  │
    │ quantity    int     │
    │ cost_est    decimal │
    │ confidence  float   │
    │ provenance  JSON    │
    └────┬────────────────┘
         │
         │ 1:M
         │
    ┌────▼──────────────┐
    │ Alternatives Tbl  │
    ├───────────────────┤
    │ id         UUID PK   │
    │ comp_id    UUID FK──┐
    │ alt_mpn    string   │
    │ supplier   string   │
    │ price      decimal  │
    │ lead_days  int      │
    │ avail_qty  int      │
    │ scores     JSON     │
    │ pros_cons  JSON     │
    │ spec_comp  JSON     │
    └────────────────────┘


│ Quotes Table        │ Feedback Table      │
├───────────────────┤ ├───────────────────┤
│ id (PK)          │ │ id (PK)           │
│ comp_id (FK)     │ │ alt_id (FK)       │
│ supplier         │ │ user_id           │
│ part_number      │ │ rating (1-5)      │
│ price            │ │ action            │
│ availability     │ │ comments          │
│ lead_time        │ │ timestamp         │
│ last_checked     │ └───────────────────┘
│ url              │
└───────────────────┘
```

---

## API Response Flow

```
Client Request:
┌──────────────────────────────┐
│ POST /bom/upload             │
│ Content-Type: application/json
│ {                            │
│   "content": "CSV data...",  │
│   "filename": "bom.csv"      │
│ }                            │
└──────────────────────────────┘

         │
         ▼

Express Router:
┌──────────────────────────────┐
│ app.post('/bom/upload', ...) │
│ 1. Validate input            │
│ 2. Generate BOM ID           │
│ 3. Call parser               │
│ 4. Store in DB               │
│ 5. Return 201 + response     │
└──────────────────────────────┘

         │
         ▼

Success Response:
┌──────────────────────────────────┐
│ HTTP 201 Created                 │
│ Content-Type: application/json    │
│ {                                │
│   "bom_id": "550e...",          │
│   "name": "bom.csv",            │
│   "components_parsed": 45,       │
│   "total_rows": 50,             │
│   "confidence": 0.92,           │
│   "errors": [],                 │
│   "warnings": []                │
│ }                                │
└──────────────────────────────────┘

         │
         ▼

Client Receives:
┌──────────────────────────────┐
│ Frontend updates state        │
│ Sets bomId = "550e..."       │
│ Enables BOM Viewer tab       │
│ Displays success message     │
└──────────────────────────────┘
```

---

## Error Handling Flow

```
User Action
    │
    ▼
Validation Layer
    │
    ├─ Check input present?
    │  └─ NO → 400 Bad Request
    │
    ├─ Valid format?
    │  └─ NO → 400 + error message
    │
    └─ OK → Continue
    │
    ▼
Business Logic
    │
    ├─ Processing succeeds?
    │  └─ YES → 200 + data
    │
    └─ Processing fails?
       ├─ Resource not found? → 404
       ├─ Internal error?     → 500
       └─ Rate limit?         → 429
    │
    ▼
Response to Client
    │
    ├─ Success: Display data
    ├─ 4xx: Show user error
    └─ 5xx: Show generic message
```

---

## Deployment Architecture (Future)

```
┌──────────────────────────────────────────┐
│ User (Browser)                           │
└──────────────────┬───────────────────────┘
                   │
        ┌──────────▼──────────┐
        │ CloudFront / CDN    │ (Static assets)
        └──────────┬──────────┘
                   │
    ┌──────────────┴──────────────┐
    │                             │
┌───▼────────┐          ┌────────▼────┐
│ ALB        │          │ ALB          │
└───┬────────┘          └────────┬─────┘
    │                           │
    │ (Backend)                 │
    │                           │
┌───▼──────────┐      ┌────────▼────┐
│ Auto Scaling │      │ Auto Scaling │
│ Group        │      │ Group        │
├──────────────┤      ├─────────────┤
│ ECS Instance │      │ ECS Instance │
│ (Node.js)    │      │ (Node.js)    │
│              │      │              │
│ • Port 3001  │      │ • Port 3001  │
│ • Memory X   │      │ • Memory X   │
│ • CPU Y      │      │ • CPU Y      │
└──────────────┘      └──────────────┘

    ┌─────────────────────────────────┐
    │ RDS PostgreSQL                  │
    │ (Multi-AZ for HA)               │
    │                                 │
    │ • BOMs & Components             │
    │ • Alternatives & Quotes         │
    │ • Feedback & Ratings            │
    │ • User Sessions                 │
    └─────────────────────────────────┘

    ┌─────────────────────────────────┐
    │ ElastiCache (Redis)             │
    │                                 │
    │ • Alternative cache             │
    │ • Session store                 │
    │ • Rate limit counters           │
    └─────────────────────────────────┘

    ┌─────────────────────────────────┐
    │ S3                              │
    │                                 │
    │ • Uploaded BOM files            │
    │ • Generated reports             │
    │ • Backup data                   │
    └─────────────────────────────────┘
```

---

## Technology Stack

```
FRONTEND
├─ React 18.2 (UI)
├─ Axios (HTTP Client)
├─ CSS3 (Styling)
└─ HTML5

BACKEND
├─ Node.js 16+
├─ Express.js 4.18
├─ TypeScript 5.1
├─ Jest (Testing)
└─ ESLint (Linting)

PERSISTENCE (MVP)
├─ In-Memory Map
└─ Upgrade to PostgreSQL

PERSISTENCE (Production)
├─ PostgreSQL (Main DB)
├─ Redis (Cache)
├─ S3 (File Storage)
└─ Elasticsearch (Search - future)

EXTERNAL APIs (Future)
├─ Octopart API
├─ Digi-Key API
├─ Mouser API
└─ Google Maps API (for suppliers)

DEVOPS
├─ Docker (Containerization)
├─ Kubernetes (Orchestration)
├─ GitHub Actions (CI/CD)
├─ Terraform (IaC)
└─ ECS/ECR (AWS)
```

---

**Diagram Version:** 0.1.0  
**Last Updated:** February 21, 2026  
**For Questions:** See DESIGN.md or API.md
