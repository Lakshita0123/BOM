// BOM Parser - supports CSV, XLSX, and CAD file formats (KiCad, Altium, Eagle, OrCAD)

import { Component, ParseResult, ParseWarning, ParseError } from '../models/types';
import { v4 as uuidv4 } from 'uuid';

interface ColumnMapping {
  [key: string]: string; // canonical field name -> column name in source
}

// Column pattern mapping for various CAD tools and BOM formats
const DEFAULT_COLUMN_MAPPING: ColumnMapping = {
  // Reference designators - very flexible matching (includes electrical architecture formats)
  reference_designator: 'Ref|Reference|Designator|RefDes|Part Reference|Ref Des|Item|Component|ID|Part|Part ID|Component ID|Ref Designator|Component Name|Source Component|Destination Component',
  // Descriptions - flexible matching (includes "Part Name" variations)
  description: 'Description|Desc|Part Name|Part Type|Value|Component Type|Name|Comment|Part Description|Specification|Spec|Source Component Part Name|WireSpecifications|FunctionalGroup',
  // Manufacturer info - common variations
  manufacturer: 'Manufacturer|Mfg|Mfr|Vendor|Brand|MFR|Maker|Mfgr|Manufacturer Name|Mfg Name',
  // MPN - also use Part Name as fallback for schemas that don't have explicit MPN
  manufacturer_part_number: 'MPN|Part Number|Manufacturer P/N|Mfg P/N|Mfr Part No|PartNumber|P/N|Part No|Mfg Part Number|Mfr P/N|Manufacturer Part|Part Num|PartNo|Mfg PN|Mfr PN|Source Component Part Name',
  // Quantity - various forms
  quantity: 'Qty|Quantity|Qty:|Num|Count|QTY|Amount|Number|Qty Per|Qty Required|Total Qty',
  // Units
  unit: 'Unit|UoM|Unit of Measure|Units|UOM',
  // Footprint/Package (important for CAD)
  footprint: 'Footprint|Package|Case|Case/Package|SMD|Housing|Land Pattern|Package Type|Case Size|Pkg',
  // Cost - various formats
  cost_estimate: 'Unit Price|Cost|Unit Cost|Price|Each|Price Each|Unit|Price/Unit|Per Unit|Cost Each|$ Each|Amount',
  // Supplier
  supplier: 'Supplier|Distributor|Source|Digi-Key|Mouser|Vendor|Supplier Name',
  supplier_part_number: 'Supplier P/N|Supplier Part|Digi-Key P/N|Mouser P/N|Vendor P/N|Supplier PN|Dist P/N|Dist PN',
  // Notes
  notes: 'Notes|Comment|Comments|Remarks|DNP|Do Not Place|Note|Status|Power Direction',
  // CAD-specific fields
  library: 'Library|Lib|Symbol Library|Library Ref',
  symbol: 'Symbol|Symbol Ref|Schematic Symbol',
  datasheet: 'Datasheet|Data Sheet|PDF|URL|Link|Source Component Datasheet Link',
  // Stock/inventory
  stock: 'Stock|In Stock|Available|Inventory|On Hand|Stock Qty',
  // Electrical Architecture specific fields
  architecture_type: 'Architecture Type|Type|Connection Type',
  wire_name: 'FunctionalWireName|Wire Name|Signal Name|Net Name',
  power_info: 'Average Power|Max Continuous Power|Peak Power',
  compartment: 'SourceComponentCompartment|DestinationComponentCompartment|Location|Compartment',
};

// CAD tool format identifiers
const CAD_FORMATS = {
  KICAD: 'kicad',
  ALTIUM: 'altium',
  EAGLE: 'eagle',
  ORCAD: 'orcad',
  GENERIC: 'generic',
};

export class BOMParser {
  /**
   * Parse CSV content (works for KiCad, Altium exports, generic CSV)
   */
  static parseCSV(fileContent: string, bomId: string): ParseResult {
    try {
      // Detect CAD format from content
      const format = this.detectCADFormat(fileContent);
      console.log(`[Parser] Detected format: ${format}`);
      
      // Parse CSV manually for better control
      const lines = fileContent.split(/\r?\n/).filter(line => line.trim());
      console.log(`[Parser] Found ${lines.length} lines in file`);
      
      if (lines.length === 0) {
        return this.createErrorResult(bomId, 'Empty file');
      }

      // First line is header
      const headerLine = lines[0];
      const headers = this.parseCSVLine(headerLine);
      console.log(`[Parser] Detected headers: ${headers.join(', ')}`);
      
      const records: Record<string, string>[] = [];
      
      for (let i = 1; i < lines.length; i++) {
        const values = this.parseCSVLine(lines[i]);
        const record: Record<string, string> = {};
        
        headers.forEach((header, index) => {
          record[header.trim()] = values[index]?.trim() || '';
        });
        
        // Skip empty records
        if (Object.values(record).some(v => v.trim())) {
          records.push(record);
        }
      }

      console.log(`[Parser] Parsed ${records.length} records`);
      return this.parseRecords(records, bomId, format);
    } catch (error) {
      console.error(`[Parser] Error:`, error);
      return this.createErrorResult(
        bomId,
        `CSV parse error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Parse XLSX/XLS files (Altium, generic Excel BOMs)
   */
  static parseXLSX(buffer: Buffer, bomId: string): ParseResult {
    try {
      // Dynamic import for xlsx
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const XLSX = require('xlsx');
      
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const records = XLSX.utils.sheet_to_json(sheet) as Record<string, string>[];

      const format = this.detectCADFormatFromRecords(records);
      return this.parseRecords(records, bomId, format);
    } catch (error) {
      return this.createErrorResult(
        bomId,
        `XLSX parse error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Parse KiCad-specific BOM format
   */
  static parseKiCad(fileContent: string, bomId: string): ParseResult {
    // KiCad BOMs typically have these columns:
    // "Id";"Designator";"Footprint";"Quantity";"Value";"Part"
    const result = this.parseCSV(fileContent, bomId);
    result.metadata.parser_used = 'kicad';
    return result;
  }

  /**
   * Parse Altium Designer BOM format
   */
  static parseAltium(fileContent: string, bomId: string): ParseResult {
    // Altium exports often use different delimiters
    const result = this.parseCSV(fileContent, bomId);
    result.metadata.parser_used = 'altium';
    return result;
  }

  /**
   * Parse CSV line handling quoted fields correctly
   */
  private static parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      const nextChar = line[i + 1];

      if (char === '"') {
        if (inQuotes && nextChar === '"') {
          current += '"';
          i++; // Skip next quote
        } else {
          inQuotes = !inQuotes;
        }
      } else if ((char === ',' || char === ';' || char === '\t') && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current);
    return result;
  }

  /**
   * Detect CAD format from file content
   */
  private static detectCADFormat(content: string): string {
    const lowerContent = content.toLowerCase();
    
    if (lowerContent.includes('kicad') || lowerContent.includes('eeschema')) {
      return CAD_FORMATS.KICAD;
    }
    if (lowerContent.includes('altium') || lowerContent.includes('designator')) {
      return CAD_FORMATS.ALTIUM;
    }
    if (lowerContent.includes('eagle') || lowerContent.includes('autodesk')) {
      return CAD_FORMATS.EAGLE;
    }
    if (lowerContent.includes('orcad') || lowerContent.includes('cadence')) {
      return CAD_FORMATS.ORCAD;
    }
    return CAD_FORMATS.GENERIC;
  }

  /**
   * Detect CAD format from parsed records
   */
  private static detectCADFormatFromRecords(records: Record<string, string>[]): string {
    if (records.length === 0) return CAD_FORMATS.GENERIC;
    
    const columns = Object.keys(records[0]).join(' ').toLowerCase();
    
    if (columns.includes('designator') && columns.includes('footprint')) {
      return CAD_FORMATS.KICAD;
    }
    if (columns.includes('comment') && columns.includes('designator')) {
      return CAD_FORMATS.ALTIUM;
    }
    return CAD_FORMATS.GENERIC;
  }

  /**
   * Create error result helper
   */
  private static createErrorResult(bomId: string, errorMsg: string): ParseResult {
    return {
      bom_id: bomId,
      components: [],
      errors: [
        {
          line_number: 0,
          field: 'file',
          error: errorMsg,
          raw_value: '',
        },
      ],
      warnings: [],
      metadata: {
        total_rows: 0,
        successful_rows: 0,
        failed_rows: 1,
        average_confidence: 0,
        parser_used: 'unknown',
      },
    };
  }

  /**
   * Parse records into components
   */
  private static parseRecords(
    records: Record<string, string>[],
    bomId: string,
    format: string
  ): ParseResult {
    const components: Component[] = [];
    const errors: ParseError[] = [];
    const warnings: ParseWarning[] = [];
    let confidence_sum = 0;

    records.forEach((record, index) => {
      const lineNumber = index + 2; // Row 1 is header
      try {
        const component = this.parseRow(record, lineNumber, bomId);
        if (component) {
          components.push(component);
          confidence_sum += component.provenance.parser_confidence;
        }
      } catch (error) {
        errors.push({
          line_number: lineNumber,
          field: 'unknown',
          error: error instanceof Error ? error.message : 'Unknown parsing error',
          raw_value: JSON.stringify(record),
        });
      }
    });

    const average_confidence = components.length > 0 ? confidence_sum / components.length : 0;

    return {
      bom_id: bomId,
      components,
      errors,
      warnings,
      metadata: {
        total_rows: records.length,
        successful_rows: components.length,
        failed_rows: errors.length,
        average_confidence,
        parser_used: format,
      },
    };
  }

  /**
   * Parse a single row into a component
   */
  private static parseRow(
    record: Record<string, string>,
    lineNumber: number,
    bomId: string
  ): Component | null {
    // Smart column detection
    const columns = Object.keys(record);
    const mapping = this.detectColumns(columns);

    // UNIVERSAL APPROACH: If no standard columns detected, use first column as ID
    // and second column as description
    let reference_designator = '';
    let description = '';
    let manufacturer_part_number = '';

    if (mapping.reference_designator) {
      reference_designator = String(record[mapping.reference_designator] || '');
    }
    if (mapping.description) {
      description = String(record[mapping.description] || '');
    }
    if (mapping.manufacturer_part_number) {
      manufacturer_part_number = String(record[mapping.manufacturer_part_number] || '');
    }

    // FALLBACK: If no standard mapping found, use columns intelligently
    if (!reference_designator && !description) {
      // Use first non-empty column as reference, second as description
      const values = columns.map(col => ({ col, val: String(record[col] || '').trim() })).filter(x => x.val);
      if (values.length > 0) {
        reference_designator = values[0].val;
        console.log(`[Parser] Fallback: Using "${values[0].col}" as reference: ${reference_designator}`);
      }
      if (values.length > 1) {
        description = values[1].val;
        console.log(`[Parser] Fallback: Using "${values[1].col}" as description: ${description}`);
      }
    }

    // If still no reference, skip this row
    if (!reference_designator && !description) {
      console.log(`[Parser] Skipping empty row at line ${lineNumber}`);
      return null;
    }

    // Use description or second meaningful column as MPN fallback
    if (!manufacturer_part_number) {
      manufacturer_part_number = description || reference_designator;
    }

    let confidence = 0.95;

    // Extract other fields with fuzzy matching
    const manufacturer = String(this.getField(record, mapping, 'manufacturer', '') || '');
    const quantity = parseInt(String(this.getField(record, mapping, 'quantity', '1'))) || 1;
    const unit = String(this.getField(record, mapping, 'unit', 'pcs') || 'pcs');
    const footprint = String(this.getField(record, mapping, 'footprint', '') || '');
    const cost_str = String(this.getField(record, mapping, 'cost_estimate', '0') || '0');
    const cost_estimate = parseFloat(cost_str.replace(/[^0-9.]/g, '')) || 0;
    
    // CAD-specific fields
    const supplier = String(this.getField(record, mapping, 'supplier', '') || '');
    const supplier_part_number = String(this.getField(record, mapping, 'supplier_part_number', '') || '');
    const datasheet = String(this.getField(record, mapping, 'datasheet', '') || '');
    const stock = parseInt(String(this.getField(record, mapping, 'stock', '0'))) || 0;
    const notes = String(this.getField(record, mapping, 'notes', '') || '');

    // PRESERVE ALL ORIGINAL DATA as attributes
    const allAttributes: Record<string, string> = {};
    columns.forEach(col => {
      const val = record[col];
      if (val !== undefined && val !== null && String(val).trim()) {
        // Use clean column name as key
        const cleanKey = col.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
        allAttributes[cleanKey] = String(val);
      }
    });

    // Adjust confidence based on data completeness
    if (!mapping.reference_designator) {
      confidence -= 0.2; // Lower confidence when using fallback
    }
    if (!manufacturer || !manufacturer_part_number) {
      confidence -= 0.1;
    }

    console.log(`[Parser] Row ${lineNumber}: ref="${reference_designator}", desc="${description}", mpn="${manufacturer_part_number}"`);

    const component: Component = {
      id: uuidv4(),
      bom_id: bomId,
      line_number: lineNumber,
      reference_designator: reference_designator || `ROW_${lineNumber}`,
      description: description || reference_designator,
      manufacturer: manufacturer || undefined,
      manufacturer_part_number: manufacturer_part_number || undefined,
      supplier_part_numbers: supplier_part_number ? { [supplier || 'unknown']: supplier_part_number } : undefined,
      quantity,
      unit,
      footprint: footprint || undefined,
      attributes: {
        ...(datasheet ? { datasheet } : {}),
        ...allAttributes, // Include ALL original fields
      },
      cost_estimate: cost_estimate || undefined,
      existing_stock: stock > 0 ? { qty: stock } : undefined,
      notes: notes || undefined,
      provenance: {
        parsed_from_line: lineNumber,
        parser_confidence: Math.max(0, confidence),
        user_confirmed: false,
        source: 'auto-parsed',
      },
    };

    return component;
  }

  /**
   * Detect column mappings from header names
   */
  private static detectColumns(columns: string[]): ColumnMapping {
    const mapping: ColumnMapping = {};

    // Clean column names - remove quotes and trim
    const cleanColumns = columns.map(col => col.replace(/^["']|["']$/g, '').trim());
    console.log(`[Parser] Clean columns: ${cleanColumns.join(' | ')}`);

    Object.entries(DEFAULT_COLUMN_MAPPING).forEach(([canonical, patterns]) => {
      const regex = new RegExp(`(${patterns})`, 'i');
      // First try exact match
      let match = cleanColumns.find(col => regex.test(col));
      
      // If no match, try partial match (column contains pattern)
      if (!match) {
        const words = patterns.split('|');
        match = cleanColumns.find(col => 
          words.some(word => col.toLowerCase().includes(word.toLowerCase()))
        );
      }
      
      if (match) {
        mapping[canonical] = match;
      }
    });

    console.log(`[Parser] Column mapping: ${JSON.stringify(mapping)}`);
    return mapping;
  }

  /**
   * Get field value from record using mapping
   */
  private static getField(
    record: Record<string, string>,
    mapping: ColumnMapping,
    fieldName: string,
    defaultValue: string = ''
  ): string {
    const columnName = mapping[fieldName];
    if (!columnName) {
      return defaultValue;
    }
    const value = record[columnName];
    return value !== undefined && value !== null ? String(value) : defaultValue;
  }
}
