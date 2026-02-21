# 📦 BOM AI Interface - Prototype Build

A full-stack, AI-powered Bill of Materials (BOM) interface for intelligent component comparison, analysis, and replacement recommendations.

## ✨ Key Features

- **📤 Smart BOM Upload**: Parse CSV/XLSX with auto-column detection
- **🔄 Component Comparison**: Find alternatives with intelligent ranking
- **📊 Scoring System**: Multi-factor evaluation (price, availability, specs, lead time)
- **👁️ Pros & Cons Analysis**: Automatic assessment of replacements
- **📋 Report Generation**: Export to JSON, CSV, or PDF
- **💬 User Feedback**: Rate and track alternative performance
- **🎨 Intuitive UI**: Modern, responsive interface

## 🏗️ Architecture

- **Backend**: Node.js + Express + TypeScript
- **Frontend**: React + CSS3
- **Database**: In-memory (MVP) / PostgreSQL (production)
- **Parser**: Smart CSV/XLSX handler with confidence scoring
- **Comparison Engine**: Multi-weighted scoring algorithm

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ and npm
- Windows, macOS, or Linux

### 1. Backend Setup

```bash
cd backend
npm install
npm run dev
```

Output:
```
🚀 BOM AI Interface API running on http://localhost:3001
📊 Health check: http://localhost:3001/api/health
```

### 2. Frontend Setup (New Terminal)

```bash
cd frontend
npm install
npm start
```

Opens automatically at `http://localhost:3000`

## 📝 Sample BOM Data

When prompted, paste this CSV:

```csv
Ref,Description,Manufacturer,MPN,Qty,Unit,Unit Cost
U1,Microcontroller,STMicroelectronics,STM32F407VG,1,pcs,8.50
U2,Op-Amp Dual,Texas Instruments,LM358,2,pcs,0.45
R1,Resistor 10k,Vishay,RC0603FR-0710K,100,pcs,0.05
C1,Capacitor 100nF,Murata,GRM188R61A104KA01L,200,pcs,0.08
```

Or upload a file from `docs/sample-bom.csv`.

## 🎯 Usage Workflow

1. **Upload**: Paste or upload your BOM file
2. **View**: Review parsed components with confidence scores
3. **Compare**: Explore alternatives ranked by relevance
4. **Analyze**: Review pros/cons for each option
5. **Report**: Download findings in JSON/CSV/PDF format
6. **Feedback**: Rate alternatives to improve AI

## 📊 What the Prototype Does

### ✅ Implemented

- [x] CSV parser with smart column detection
- [x] Component canonicalization and validation
- [x] Multi-factor comparison scoring (25-weighted factors)
- [x] Mock supplier database with realistic alternatives
- [x] Pros/cons generation based on rules
- [x] Lead-time estimation with confidence
- [x] Report export (JSON, CSV, text)
- [x] React UI with tabs and responsive tables
- [x] Feedback API for ratings and comments
- [x] API documentation (Swagger-ready)

### 🔮 Future (Phase 2+)

- [ ] Real supplier APIs (Octopart, Digi-Key, Mouser)
- [ ] PDF table extraction + OCR
- [ ] ML-based ranking improvements
- [ ] User accounts & saved searches
- [ ] Email and Slack notifications
- [ ] ERP integrations
- [ ] Mobile app
- [ ] Enterprise features (SSO, audit logs, RBAC)

## 📚 Documentation

- **[DESIGN.md](./DESIGN.md)** - Full system design, data model, and specifications
- **[API.md](./docs/API.md)** - Complete API reference with examples
- **[USER_GUIDE.md](./docs/USER_GUIDE.md)** - Step-by-step user manual

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm test
```

Test coverage includes:
- CSV parsing accuracy
- Scoring algorithm correctness
- Pros/cons generation
- Report export functionality

### Manual Testing

1. Upload the sample BOM
2. Check parse confidence ≥ 90%
3. Navigate to Alternatives view
4. Verify top-5 alternatives load
5. Download report in each format
6. Submit test feedback

## 🔌 API Examples

### Upload BOM
```bash
curl -X POST http://localhost:3001/api/bom/upload \
  -H "Content-Type: application/json" \
  -d '{"content":"Ref,Description,MPN\nU1,MCU,STM32F407VG", "filename":"bom.csv"}'
```

### Get Alternatives
```bash
curl http://localhost:3001/api/bom/{BOM_ID}/alternatives
```

### Generate Report
```bash
curl -X POST http://localhost:3001/api/bom/{BOM_ID}/report \
  -H "Content-Type: application/json" \
  -d '{"format":"json","includeExecutiveSummary":true}'
```

## 📂 Project Structure

```
bom/
├── backend/               # Node.js + Express API
│   ├── src/
│   │   ├── index.ts      # Main server
│   │   ├── models/       # Data types & DB
│   │   ├── parsers/      # BOM parser
│   │   └── services/     # Business logic
│   └── package.json
│
├── frontend/             # React app
│   ├── src/
│   │   ├── App.js       # Main component
│   │   ├── App.css      # Styling
│   │   └── components/  # UI components
│   └── package.json
│
├── docs/                 # Documentation
│   ├── DESIGN.md        # Architecture
│   ├── API.md          # API spec
│   └── sample-bom.csv  # Example data
│
└── README.md            # This file
```

## ⚙️ Configuration

### Change Scoring Weights

Edit `backend/src/services/comparisonEngine.ts`:

```typescript
private static DEFAULT_CONFIG: ComparisonConfig = {
  weights: {
    price_weight: 0.25,           // Cost importance
    availability_weight: 0.25,    // Stock availability
    spec_match_weight: 0.30,      // Spec compatibility
    lead_time_weight: 0.10,       // Delivery speed
    supplier_reliability_weight: 0.10
  },
};
```

### Add Custom Supplier Data

Edit `backend/src/services/comparisonEngine.ts` `getMockAlternatives()` method to add alternatives for specific MPNs.

## 🔒 Security Notes

**For Production:**
- [ ] Use environment variables for API keys
- [ ] Implement user authentication (OAuth/SSO)
- [ ] Add database encryption for sensitive data
- [ ] Enable CORS with allowed origins
- [ ] Add rate limiting and request validation
- [ ] Implement audit logging
- [ ] Use HTTPS/TLS
- [ ] Add input sanitization

## 🎓 Learning Resources

- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Express.js Guide](https://expressjs.com/)
- [React Docs](https://react.dev/)
- [REST API Best Practices](https://restfulapi.net/)

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Kill process on port 3001
lsof -ti:3001 | xargs kill -9

# Or use different port
PORT=3002 npm run dev
```

### Module Not Found
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### CORS Errors
- Ensure backend is running on port 3001
- Check CORS middleware in `backend/src/index.ts`
- Frontend expects `http://localhost:3001`

## 💡 Tips & Tricks

- **Paste CSV directly** - No need to upload files, just copy-paste content
- **Check confidence scores** - Green (90%+), Yellow (70-89%), Red (<70%)
- **Filter alternatives** - Click table headers to sort by score, price, lead time
- **Keyboard shortcuts** - Tab between tabs, Enter to submit forms

## 📞 Support

- 📖 Check [DESIGN.md](./DESIGN.md) for architecture details
- 🔌 See [API.md](./docs/API.md) for endpoint reference
- 👥 Submit issues or feature requests on GitHub
- 💬 Questions? Check the troubleshooting section above

## 🎯 Next Steps

1. ✅ Run the prototype (this document)
2. 📖 Read [DESIGN.md](./DESIGN.md) for deep dive
3. 🧪 Test with sample BOMs
4. 🔧 Integrate real supplier APIs
5. 📱 Build mobile companion app
6. 🚀 Deploy to production

## 📄 License

MIT License - Free to use and modify

---

**Built with ❤️ for engineering teams**  
**Version:** 0.1.0 (MVP Prototype)  
**Last Updated:** February 21, 2026
