# 🚀 Quick Start Guide - BOM AI Interface

## 5-Minute Setup

### Step 1: Open Two Terminal Windows

**Terminal 1** - Backend:
```bash
cd backend
npm install
npm run dev
```

Wait for:
```
🚀 BOM AI Interface API running on http://localhost:3001
```

**Terminal 2** - Frontend:
```bash
cd frontend
npm install
npm start
```

Browser opens at `http://localhost:3000` automatically.

---

## First Time Using the Prototype?

### 1. **Prepare Sample Data**

Copy this CSV to clipboard:
```csv
Ref,Description,Manufacturer,MPN,Qty,Unit,Unit Cost
U1,Microcontroller,STMicroelectronics,STM32F407VG,1,pcs,8.50
U2,Op-Amp Dual,Texas Instruments,LM358,2,pcs,0.45
R1,Resistor 10k,Vishay,RC0603FR-0710K,100,pcs,0.05
C1,Capacitor 100nF,Murata,GRM188R61A104KA01L,200,pcs,0.08
```

### 2. **Upload BOM**

1. Click **"Upload BOM"** tab
2. Choose **"Option 2: Paste CSV Content"**
3. Paste the sample data
4. Click **"✅ Upload & Parse BOM"**

Expected result:
```
✓ components_parsed: 4
✓ confidence: ~0.92
✓ errors: []
```

### 3. **View Parsed Components**

1. Click **"BOM Viewer"** tab
2. See the table with:
   - Reference designators (U1, U2, R1, C1)
   - Descriptions and manufacturers
   - Parse confidence scores (green = 90%+)

### 4. **Explore Alternatives**

1. Click **"Alternatives"** tab
2. Click on a component (e.g., "STM32F407VG")
3. See ranked alternatives with:
   - ✓ Pros (cost savings, fast delivery, etc.)
   - ✗ Cons (spec differences, lead time, etc.)
   - Scores for price, availability, specs

### 5. **Download Report**

1. Click **"Generate Report"** tab
2. Choose format: **JSON** (recommended for first time)
3. Click **"📥 Download Report"**
4. Open downloaded file to see:
   - Executive summary
   - Component alternatives
   - Scoring breakdowns

---

## What Each Tab Does

| Tab | Purpose | Output |
|-----|---------|--------|
| **Upload BOM** | Import component data | Parsed BOM with confidence scores |
| **BOM Viewer** | Review all components | Table with specs and confidence |
| **Alternatives** | Find replacements | Ranked options with pros/cons |
| **Generate Report** | Export findings | JSON/CSV/PDF file download |

---

## Sample BOM Files

Use these to test features:

### Simple (4 components)
```csv
Ref,Description,Manufacturer,MPN,Qty
U1,MCU,STMicroelectronics,STM32F407VG,1
R1,Resistor,Vishay,RC0603FR-0710K,100
C1,Capacitor,Murata,GRM188R61A104KA01L,200
D1,Diode,ON Semiconductor,MBRA140,30
```

### Complex (20 components)
Use file at: `docs/sample-bom.csv`

---

## Common Tasks

### Upload Your Own BOM

1. Export your BOM as CSV from ECAD tool (KiCad, Eagle, Altium, etc.)
2. Required columns: `Ref`, `Description`, `MPN` (or manufacturer info)
3. Optional: `Manufacturer`, `Qty`, `Unit Price`, `Footprint`
4. Upload via **"Upload BOM"** tab

### Change Scoring Weights

Edit `backend/src/services/comparisonEngine.ts`:
```typescript
weights: {
  price_weight: 0.25,
  availability_weight: 0.25,
  spec_match_weight: 0.30,
  lead_time_weight: 0.10,
  supplier_reliability_weight: 0.10,
}
```

### Add Custom Alternative

1. In **"Alternatives"** tab (future enhancement)
2. Click "Add Manual Alternative"
3. Enter part number, price, lead time
4. Provide reason for selection

### Understand Scoring

**Total Score = Sum of (Sub-Score × Weight)**

```
Example: STM32F427VI
├─ Price Score (0.90) × 0.25 = 0.225
├─ Availability (0.95) × 0.25 = 0.238
├─ Spec Match (0.85) × 0.30 = 0.255
├─ Lead Time (0.80) × 0.10 = 0.080
└─ Supplier (0.80) × 0.10 = 0.080
   ━━━━━━━━━━━━━━━━━━━━━
   Total Score = 0.878 (87.8%)
```

---

## Troubleshooting

### "Cannot connect to API"
```bash
# Check backend is running
curl http://localhost:3001/api/health

# Should return: { "status": "OK", "timestamp": "..." }

# If not, restart backend
cd backend && npm run dev
```

### "CSV parsing failed"
- Check CSV has header row
- Ensure at least one: `Ref`, `Reference`, `Designator`, OR `Description`
- No empty lines in middle of data
- Try the sample BOM first

### "Alternatives not showing"
- Ensure MPN or manufacturer fields are filled
- Some parts may have limited alternatives in mock data
- Check browser console for errors (F12)

### Port already in use
```bash
# Kill existing process
# macOS/Linux:
lsof -ti:3001 | xargs kill -9

# Windows PowerShell:
Get-Process -Id (Get-NetTCPConnection -LocalPort 3001).OwningProcess | Stop-Process
```

---

## Next Steps

- 📖 Read [DESIGN.md](../DESIGN.md) for architecture deep dive
- 🔌 Check [API.md](./API.md) for endpoint reference
- 🧪 Test with your own BOMs
- 🔧 Customize scoring weights
- 🚀 Plan production deployment

---

## Tips

- **Paste CSV directly** - No file upload needed, just copy-paste
- **Check confidence** - Green badges (90%+) are most reliable
- **Sorting** - Click column headers to sort alternatives
- **Reports** - Download JSON first to understand data structure
- **Feedback** - Rate alternatives to improve recommendations

---

**Happy comparing! 🎯**

For detailed info, see [README.md](../README.md) or [DESIGN.md](../DESIGN.md)
