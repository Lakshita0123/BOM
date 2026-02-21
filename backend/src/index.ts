// Main Express API Server

import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import { BOMParser } from './parsers/bomParser';
import { ComparisonEngine } from './services/comparisonEngine';
import { ReportService, ReportOptions } from './services/reportService';
import { CADOutputGenerator, CADExportOptions } from './services/cadOutputGenerator';
import { mockDb } from './models/database';
import { BOM } from './models/types';

const app: Express = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Request logging middleware
app.use((req: Request, res: Response, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// === API Routes ===

// Health check
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Upload and parse BOM file (CSV)
app.post('/api/bom/upload', (req: Request, res: Response) => {
  try {
    const { content, filename } = req.body;
    console.log(`[Upload] Received upload request. Filename: ${filename}, Content length: ${content?.length || 0}`);

    if (!content) {
      console.log('[Upload] Error: Missing BOM content');
      return res.status(400).json({ error: 'Missing BOM content' });
    }

    const bomId = uuidv4();
    console.log(`[Upload] Generated BOM ID: ${bomId}`);
    
    const parseResult = BOMParser.parseCSV(content, bomId);
    console.log(`[Upload] Parse result: ${parseResult.metadata.successful_rows} components parsed, ${parseResult.errors.length} errors`);

    // Create BOM object
    const bom: BOM = {
      id: bomId,
      name: filename || `BOM-${new Date().toISOString().split('T')[0]}`,
      uploaded_at: new Date(),
      version: 1,
      components: parseResult.components,
      metadata: {
        total_lines: parseResult.metadata.total_rows,
        parsed_lines: parseResult.metadata.successful_rows,
        confidence_score: parseResult.metadata.average_confidence,
        parser_used: parseResult.metadata.parser_used || 'csv-parser',
      },
    };

    // Save to database
    mockDb.saveBOM(bom);
    console.log(`[Upload] BOM saved to database: ${bomId}`);

    res.json({
      bom_id: bomId,
      name: bom.name,
      components_parsed: parseResult.metadata.successful_rows,
      total_rows: parseResult.metadata.total_rows,
      confidence: parseResult.metadata.average_confidence,
      errors: parseResult.errors,
      warnings: parseResult.warnings,
    });
  } catch (error) {
    console.error('[Upload] Error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Get BOM by ID
app.get('/api/bom/:bomId', (req: Request, res: Response) => {
  try {
    const { bomId } = req.params;
    const bom = mockDb.getBOM(bomId);

    if (!bom) {
      return res.status(404).json({ error: 'BOM not found' });
    }

    res.json(bom);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// List all BOMs
app.get('/api/bom', (req: Request, res: Response) => {
  try {
    const boms = mockDb.listBOMs();
    res.json({ boms, count: boms.length });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Get component alternatives
app.get('/api/bom/:bomId/component/:componentId/alternatives', (req: Request, res: Response) => {
  try {
    const { componentId } = req.params;
    const component = mockDb.getComponent(componentId);

    if (!component) {
      return res.status(404).json({ error: 'Component not found' });
    }

    // Check if alternatives already exist in DB
    let alternatives = mockDb.getAlternativesByComponent(componentId);

    // If no alternatives exist, generate them
    if (alternatives.length === 0) {
      alternatives = ComparisonEngine.generateAlternatives(component);
      alternatives.forEach(alt => mockDb.saveAlternative(alt));
    }

    res.json({
      component_id: componentId,
      original_mpn: component.manufacturer_part_number,
      alternatives: alternatives.sort((a, b) => b.total_score - a.total_score).slice(0, 5),
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Get all alternatives for a BOM
app.get('/api/bom/:bomId/alternatives', (req: Request, res: Response) => {
  try {
    const { bomId } = req.params;
    console.log(`[Alternatives] Fetching alternatives for BOM: ${bomId}`);
    
    const bom = mockDb.getBOM(bomId);

    if (!bom) {
      console.log(`[Alternatives] BOM not found: ${bomId}`);
      return res.status(404).json({ error: 'BOM not found' });
    }

    console.log(`[Alternatives] Found BOM with ${bom.components.length} components`);
    const alternativesMap = new Map();

    bom.components.forEach(component => {
      console.log(`[Alternatives] Processing component: ${component.id} (${component.manufacturer_part_number})`);
      let alternatives = mockDb.getAlternativesByComponent(component.id);

      if (alternatives.length === 0) {
        console.log(`[Alternatives] Generating new alternatives for ${component.manufacturer_part_number}`);
        alternatives = ComparisonEngine.generateAlternatives(component);
        alternatives.forEach(alt => mockDb.saveAlternative(alt));
      }

      console.log(`[Alternatives] Found ${alternatives.length} alternatives`);
      alternativesMap.set(component.id, alternatives.sort((a, b) => b.total_score - a.total_score));
    });

    const result = {
      bom_id: bomId,
      total_components: bom.components.length,
      alternatives: Object.fromEntries(alternativesMap),
    };
    
    console.log(`[Alternatives] Returning ${Object.keys(result.alternatives).length} component alternatives`);
    res.json(result);
  } catch (error) {
    console.error(`[Alternatives] Error:`, error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Generate report
app.post('/api/bom/:bomId/report', (req: Request, res: Response) => {
  try {
    const { bomId } = req.params;
    const { format = 'json', includeExecutiveSummary = true, includeDetailedAnalysis = true } = req.body;

    const bom = mockDb.getBOM(bomId);
    if (!bom) {
      return res.status(404).json({ error: 'BOM not found' });
    }

    // Gather alternatives for all components
    const alternativesMap = new Map();
    bom.components.forEach(component => {
      let alternatives = mockDb.getAlternativesByComponent(component.id);
      if (alternatives.length === 0) {
        alternatives = ComparisonEngine.generateAlternatives(component);
        alternatives.forEach(alt => mockDb.saveAlternative(alt));
      }
      alternativesMap.set(component.id, alternatives);
    });

    const options: ReportOptions = {
      format: format as any,
      includeExecutiveSummary,
      includeDetailedAnalysis,
      includeProsCons: true,
      includeRawSupplierData: false,
    };

    const report = ReportService.generateReport(bom, alternativesMap, options);

    res.setHeader('Content-Type', format === 'json' ? 'application/json' : 'text/plain');
    res.send(report);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Add manual alternative
app.post('/api/bom/:bomId/component/:componentId/alternative', (req: Request, res: Response) => {
  try {
    const { componentId } = req.params;
    const { alternative_mpn, alternative_manufacturer, supplier, price, lead_time_days, reason } = req.body;

    const component = mockDb.getComponent(componentId);
    if (!component) {
      return res.status(404).json({ error: 'Component not found' });
    }

    const alt = {
      id: uuidv4(),
      component_id: componentId,
      original_mpn: component.manufacturer_part_number || 'UNKNOWN',
      alternative_mpn,
      alternative_manufacturer,
      supplier,
      similarity_score: 0.85,
      total_score: 0.75,
      sub_scores: {
        price_score: 0.75,
        availability_score: 0.8,
        spec_match_score: 0.85,
        lead_time_score: 0.7,
      },
      price,
      currency: 'USD',
      availability_qty: 1000,
      lead_time_days,
      pros: [`User-entered alternative: ${reason}`],
      cons: [],
      spec_comparison: {},
    };

    mockDb.saveAlternative(alt);

    res.json({
      success: true,
      alternative_id: alt.id,
      message: 'Alternative added successfully',
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Submit feedback on alternative
app.post('/api/feedback', (req: Request, res: Response) => {
  try {
    const { alternative_id, user_id, rating, action, comments } = req.body;

    const feedback = {
      id: uuidv4(),
      alternative_id,
      user_id: user_id || 'anonymous',
      rating,
      action,
      comments,
      timestamp: new Date(),
    };

    mockDb.saveFeedback(feedback);

    res.json({
      success: true,
      feedback_id: feedback.id,
      message: 'Feedback recorded',
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// CAD Export - Generate CAD-compatible output files
app.post('/api/bom/:bomId/cad-export', (req: Request, res: Response) => {
  try {
    const { bomId } = req.params;
    const { format, includeAlternatives } = req.body;

    const bom = mockDb.getBOM(bomId);
    if (!bom) {
      return res.status(404).json({ error: 'BOM not found' });
    }

    // Generate alternatives for all components
    const alternatives = new Map();
    bom.components.forEach((component) => {
      const componentAlts = ComparisonEngine.generateAlternatives(component);
      alternatives.set(component.id, componentAlts);
      componentAlts.forEach(alt => mockDb.saveAlternative(alt));
    });

    const exportOptions: CADExportOptions = {
      format: format || 'generic',
      includeAlternatives: includeAlternatives !== false,
      bomId,
    };

    const result = CADOutputGenerator.generateOutput(bom, alternatives, exportOptions);

    res.setHeader('Content-Type', result.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.send(result.content);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Get available CAD export formats
app.get('/api/cad-formats', (req: Request, res: Response) => {
  res.json({
    formats: [
      { id: 'kicad', name: 'KiCad', description: 'KiCad BOM format (semicolon-separated)', extension: '.csv' },
      { id: 'altium', name: 'Altium Designer', description: 'Altium BOM format (comma-separated)', extension: '.csv' },
      { id: 'eagle', name: 'Eagle/Autodesk', description: 'Eagle BOM format (tab-separated)', extension: '.txt' },
      { id: 'generic', name: 'Generic CSV', description: 'Standard CSV with all fields', extension: '.csv' },
      { id: 'substitution-report', name: 'Substitution Report', description: 'Detailed component substitution report', extension: '.txt' },
      { id: 'step', name: 'STEP 3D Mapping', description: 'STEP file component-to-3D-model mapping CSV', extension: '.csv' },
      { id: 'step-metadata', name: 'STEP Metadata', description: 'STEP-compatible JSON metadata for 3D assembly', extension: '.json' },
    ],
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 BOM AI Interface API running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
});
