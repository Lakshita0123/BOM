// CAD Output Generator - Export to CAD-compatible formats
// Supports: KiCad, Altium, Eagle, Generic CSV, STEP metadata

import { BOM, Component, Alternative } from '../models/types';

export interface CADExportOptions {
  format: 'kicad' | 'altium' | 'eagle' | 'generic' | 'substitution-report' | 'step-metadata' | 'step-assembly';
  includeAlternatives?: boolean;
  includeSubstitutions?: boolean;
  bomId: string;
}

export interface CADExportResult {
  filename: string;
  content: string;
  mimeType: string;
  format: string;
}

export class CADOutputGenerator {
  /**
   * Generate CAD-compatible output file
   */
  static generateOutput(
    bom: BOM,
    alternatives: Map<string, Alternative[]>,
    options: CADExportOptions
  ): CADExportResult {
    switch (options.format) {
      case 'kicad':
        return this.generateKiCadBOM(bom, alternatives, options);
      case 'altium':
        return this.generateAltiumBOM(bom, alternatives, options);
      case 'eagle':
        return this.generateEagleBOM(bom, alternatives, options);
      case 'substitution-report':
        return this.generateSubstitutionReport(bom, alternatives, options);
      case 'step-metadata':
        return this.generateSTEPMetadata(bom, alternatives, options);
      case 'step-assembly':
        return this.generateSTEPAssemblyMapping(bom, alternatives, options);
      default:
        return this.generateGenericCSV(bom, alternatives, options);
    }
  }

  /**
   * Generate STEP metadata file (XML format for 3D CAD integration)
   * This creates a metadata file that can be used alongside STEP assembly files
   */
  private static generateSTEPMetadata(
    bom: BOM,
    alternatives: Map<string, Alternative[]>,
    options: CADExportOptions
  ): CADExportResult {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<StepBomMetadata xmlns="http://www.bom-ai.com/step-metadata">\n';
    xml += `  <BomInfo>\n`;
    xml += `    <Name>${this.escapeXML(bom.name)}</Name>\n`;
    xml += `    <Id>${bom.id}</Id>\n`;
    xml += `    <GeneratedAt>${new Date().toISOString()}</GeneratedAt>\n`;
    xml += `    <TotalComponents>${bom.components.length}</TotalComponents>\n`;
    xml += `  </BomInfo>\n`;
    xml += `  <Components>\n`;

    bom.components.forEach((component) => {
      const alts = alternatives.get(component.id) || [];
      
      xml += `    <Component>\n`;
      xml += `      <RefDesignator>${this.escapeXML(component.reference_designator)}</RefDesignator>\n`;
      xml += `      <Description>${this.escapeXML(component.description)}</Description>\n`;
      xml += `      <Manufacturer>${this.escapeXML(component.manufacturer || '')}</Manufacturer>\n`;
      xml += `      <PartNumber>${this.escapeXML(component.manufacturer_part_number || '')}</PartNumber>\n`;
      xml += `      <Footprint>${this.escapeXML(component.footprint || '')}</Footprint>\n`;
      xml += `      <Quantity>${component.quantity}</Quantity>\n`;
      
      // 3D Model reference (STEP file naming convention)
      const stepModelName = this.generateSTEPModelName(component);
      xml += `      <StepModel>\n`;
      xml += `        <FileName>${stepModelName}.stp</FileName>\n`;
      xml += `        <ModelPath>3d_models/${stepModelName}.stp</ModelPath>\n`;
      xml += `      </StepModel>\n`;
      
      if (options.includeAlternatives && alts.length > 0) {
        xml += `      <Alternatives>\n`;
        alts.slice(0, 3).forEach((alt) => {
          xml += `        <Alternative>\n`;
          xml += `          <PartNumber>${this.escapeXML(alt.alternative_mpn)}</PartNumber>\n`;
          xml += `          <Manufacturer>${this.escapeXML(alt.alternative_manufacturer || '')}</Manufacturer>\n`;
          xml += `          <Score>${(alt.total_score * 100).toFixed(0)}%</Score>\n`;
          xml += `        </Alternative>\n`;
        });
        xml += `      </Alternatives>\n`;
      }
      
      xml += `    </Component>\n`;
    });

    xml += `  </Components>\n`;
    xml += '</StepBomMetadata>\n';

    return {
      filename: `${bom.name}_step_metadata.xml`,
      content: xml,
      mimeType: 'application/xml',
      format: 'step-metadata',
    };
  }

  /**
   * Generate STEP Assembly mapping file
   * Creates a CSV mapping components to their 3D STEP model files
   */
  private static generateSTEPAssemblyMapping(
    bom: BOM,
    alternatives: Map<string, Alternative[]>,
    options: CADExportOptions
  ): CADExportResult {
    const headers = [
      'Reference',
      'Part Number',
      'Manufacturer',
      'Description',
      'Footprint/Package',
      'STEP Model Filename',
      'STEP Model Path',
      'Quantity',
      'Placement X',
      'Placement Y', 
      'Rotation',
      'Layer',
    ];

    if (options.includeAlternatives) {
      headers.push('Alt Part Number', 'Alt Manufacturer', 'Alt STEP Model');
    }

    let csv = headers.join(',') + '\n';

    bom.components.forEach((component, index) => {
      const stepModelName = this.generateSTEPModelName(component);
      const alts = alternatives.get(component.id) || [];
      
      const row = [
        this.escapeCSV(component.reference_designator),
        this.escapeCSV(component.manufacturer_part_number || ''),
        this.escapeCSV(component.manufacturer || ''),
        this.escapeCSV(component.description),
        this.escapeCSV(component.footprint || ''),
        `${stepModelName}.stp`,
        `3d_models/${stepModelName}.stp`,
        component.quantity.toString(),
        '0.0', // Placeholder X position
        '0.0', // Placeholder Y position
        '0',   // Placeholder rotation
        component.reference_designator.startsWith('J') ? 'Top' : 'Top', // Default layer
      ];

      if (options.includeAlternatives) {
        const bestAlt = alts[0];
        if (bestAlt) {
          const altStepName = this.generateSTEPModelNameFromMPN(bestAlt.alternative_mpn);
          row.push(
            this.escapeCSV(bestAlt.alternative_mpn),
            this.escapeCSV(bestAlt.alternative_manufacturer || ''),
            `${altStepName}.stp`
          );
        } else {
          row.push('', '', '');
        }
      }

      csv += row.join(',') + '\n';
    });

    return {
      filename: `${bom.name}_step_assembly.csv`,
      content: csv,
      mimeType: 'text/csv',
      format: 'step-assembly',
    };
  }

  /**
   * Generate STEP model filename from component info
   */
  private static generateSTEPModelName(component: Component): string {
    // Priority: MPN > Footprint > Description
    if (component.manufacturer_part_number) {
      return this.sanitizeFilename(component.manufacturer_part_number);
    }
    if (component.footprint) {
      return this.sanitizeFilename(component.footprint);
    }
    return this.sanitizeFilename(component.description || component.reference_designator);
  }

  /**
   * Generate STEP model filename from MPN string
   */
  private static generateSTEPModelNameFromMPN(mpn: string): string {
    return this.sanitizeFilename(mpn);
  }

  /**
   * Sanitize filename for STEP model naming
   */
  private static sanitizeFilename(name: string): string {
    return name
      .replace(/[<>:"/\\|?*]/g, '_')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .substring(0, 50);
  }

  /**
   * Escape XML special characters
   */
  private static escapeXML(value: string): string {
    if (!value) return '';
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  /**
   * Generate KiCad-compatible BOM CSV
   * KiCad format: "Id";"Designator";"Footprint";"Quantity";"Value";"Part"
   */
  private static generateKiCadBOM(
    bom: BOM,
    alternatives: Map<string, Alternative[]>,
    options: CADExportOptions
  ): CADExportResult {
    const headers = [
      'Id',
      'Designator',
      'Footprint',
      'Quantity',
      'Value',
      'Manufacturer',
      'MPN',
      'Supplier',
      'Supplier P/N',
      'Unit Price',
    ];

    if (options.includeAlternatives) {
      headers.push('Alt MPN', 'Alt Manufacturer', 'Alt Score', 'Alt Price');
    }

    let csv = headers.map(h => `"${h}"`).join(';') + '\n';

    bom.components.forEach((component, index) => {
      const row = [
        index + 1,
        component.reference_designator,
        component.footprint || '',
        component.quantity,
        component.description,
        component.manufacturer || '',
        component.manufacturer_part_number || '',
        this.getFirstSupplier(component),
        this.getFirstSupplierPN(component),
        component.cost_estimate?.toFixed(2) || '',
      ];

      if (options.includeAlternatives) {
        const alts = alternatives.get(component.id) || [];
        const bestAlt = alts[0];
        if (bestAlt) {
          row.push(
            bestAlt.alternative_mpn,
            bestAlt.alternative_manufacturer || '',
            (bestAlt.total_score * 100).toFixed(0) + '%',
            bestAlt.price.toFixed(2)
          );
        } else {
          row.push('', '', '', '');
        }
      }

      csv += row.map(v => `"${v}"`).join(';') + '\n';
    });

    return {
      filename: `${bom.name}_kicad.csv`,
      content: csv,
      mimeType: 'text/csv',
      format: 'kicad',
    };
  }

  /**
   * Generate Altium Designer-compatible BOM
   */
  private static generateAltiumBOM(
    bom: BOM,
    alternatives: Map<string, Alternative[]>,
    options: CADExportOptions
  ): CADExportResult {
    const headers = [
      'Designator',
      'Comment',
      'Description',
      'Footprint',
      'Quantity',
      'Manufacturer 1',
      'Manufacturer Part Number 1',
      'Supplier 1',
      'Supplier Part Number 1',
      'Unit Price',
    ];

    if (options.includeAlternatives) {
      headers.push(
        'Manufacturer 2',
        'Manufacturer Part Number 2',
        'Supplier 2',
        'Supplier Part Number 2',
        'Alt Score'
      );
    }

    let csv = headers.join(',') + '\n';

    bom.components.forEach((component) => {
      const row = [
        this.escapeCSV(component.reference_designator),
        this.escapeCSV(component.description),
        this.escapeCSV(component.description),
        this.escapeCSV(component.footprint || ''),
        component.quantity,
        this.escapeCSV(component.manufacturer || ''),
        this.escapeCSV(component.manufacturer_part_number || ''),
        this.escapeCSV(this.getFirstSupplier(component)),
        this.escapeCSV(this.getFirstSupplierPN(component)),
        component.cost_estimate?.toFixed(2) || '',
      ];

      if (options.includeAlternatives) {
        const alts = alternatives.get(component.id) || [];
        const bestAlt = alts[0];
        if (bestAlt) {
          row.push(
            this.escapeCSV(bestAlt.alternative_manufacturer || ''),
            this.escapeCSV(bestAlt.alternative_mpn),
            this.escapeCSV(bestAlt.supplier),
            '', // No supplier P/N for alt
            (bestAlt.total_score * 100).toFixed(0) + '%'
          );
        } else {
          row.push('', '', '', '', '');
        }
      }

      csv += row.join(',') + '\n';
    });

    return {
      filename: `${bom.name}_altium.csv`,
      content: csv,
      mimeType: 'text/csv',
      format: 'altium',
    };
  }

  /**
   * Generate Eagle-compatible BOM
   */
  private static generateEagleBOM(
    bom: BOM,
    alternatives: Map<string, Alternative[]>,
    options: CADExportOptions
  ): CADExportResult {
    const headers = [
      'Part',
      'Value',
      'Package',
      'Qty',
      'Description',
      'MPN',
      'Manufacturer',
    ];

    if (options.includeAlternatives) {
      headers.push('Alt MPN', 'Alt Mfr', 'Alt Score');
    }

    let csv = headers.join('\t') + '\n';

    bom.components.forEach((component) => {
      const row = [
        component.reference_designator,
        component.description,
        component.footprint || '',
        component.quantity.toString(),
        component.description,
        component.manufacturer_part_number || '',
        component.manufacturer || '',
      ];

      if (options.includeAlternatives) {
        const alts = alternatives.get(component.id) || [];
        const bestAlt = alts[0];
        if (bestAlt) {
          row.push(
            bestAlt.alternative_mpn,
            bestAlt.alternative_manufacturer || '',
            (bestAlt.total_score * 100).toFixed(0) + '%'
          );
        } else {
          row.push('', '', '');
        }
      }

      csv += row.join('\t') + '\n';
    });

    return {
      filename: `${bom.name}_eagle.txt`,
      content: csv,
      mimeType: 'text/tab-separated-values',
      format: 'eagle',
    };
  }

  /**
   * Generate comprehensive substitution report
   * This is the key output for documenting component substitutions
   */
  private static generateSubstitutionReport(
    bom: BOM,
    alternatives: Map<string, Alternative[]>,
    options: CADExportOptions
  ): CADExportResult {
    const timestamp = new Date().toISOString();
    let report = '';

    // Header
    report += '=' .repeat(80) + '\n';
    report += 'COMPONENT SUBSTITUTION REPORT\n';
    report += '=' .repeat(80) + '\n\n';

    report += `BOM Name: ${bom.name}\n`;
    report += `Generated: ${timestamp}\n`;
    report += `Total Components: ${bom.components.length}\n\n`;

    // Summary stats
    let componentsWithAlts = 0;
    let totalAlternatives = 0;
    let potentialSavings = 0;

    bom.components.forEach((component) => {
      const alts = alternatives.get(component.id) || [];
      if (alts.length > 0) {
        componentsWithAlts++;
        totalAlternatives += alts.length;
        const bestAlt = alts[0];
        if (component.cost_estimate && bestAlt.price < component.cost_estimate) {
          potentialSavings += (component.cost_estimate - bestAlt.price) * component.quantity;
        }
      }
    });

    report += '-'.repeat(40) + '\n';
    report += 'EXECUTIVE SUMMARY\n';
    report += '-'.repeat(40) + '\n';
    report += `Components with alternatives: ${componentsWithAlts} / ${bom.components.length}\n`;
    report += `Total alternatives found: ${totalAlternatives}\n`;
    report += `Potential cost savings: $${potentialSavings.toFixed(2)}\n\n`;

    // Detailed component analysis
    report += '='.repeat(80) + '\n';
    report += 'DETAILED COMPONENT ANALYSIS\n';
    report += '='.repeat(80) + '\n\n';

    bom.components.forEach((component, index) => {
      const alts = alternatives.get(component.id) || [];

      report += `----- Component ${index + 1}: ${component.reference_designator} -----\n`;
      report += `Description: ${component.description}\n`;
      report += `Manufacturer: ${component.manufacturer || 'N/A'}\n`;
      report += `MPN: ${component.manufacturer_part_number || 'N/A'}\n`;
      report += `Footprint: ${component.footprint || 'N/A'}\n`;
      report += `Quantity: ${component.quantity}\n`;
      report += `Unit Cost: ${component.cost_estimate ? '$' + component.cost_estimate.toFixed(2) : 'N/A'}\n\n`;

      if (alts.length === 0) {
        report += '  [NO ALTERNATIVES FOUND]\n\n';
      } else {
        report += `  ALTERNATIVES (${alts.length} found):\n\n`;

        alts.slice(0, 5).forEach((alt, altIndex) => {
          report += `  Alternative ${altIndex + 1}: ${alt.alternative_mpn}\n`;
          report += `    Manufacturer: ${alt.alternative_manufacturer || 'N/A'}\n`;
          report += `    Supplier: ${alt.supplier}\n`;
          report += `    Price: $${alt.price.toFixed(2)}\n`;
          report += `    Lead Time: ${alt.lead_time_days} days\n`;
          report += `    Availability: ${alt.availability_qty} units\n`;
          report += `    Match Score: ${(alt.total_score * 100).toFixed(0)}%\n`;

          if (alt.pros.length > 0) {
            report += `    PROS:\n`;
            alt.pros.forEach(pro => {
              report += `      + ${pro}\n`;
            });
          }

          if (alt.cons.length > 0) {
            report += `    CONS:\n`;
            alt.cons.forEach(con => {
              report += `      - ${con}\n`;
            });
          }

          report += '\n';
        });
      }

      report += '\n';
    });

    // Footer
    report += '='.repeat(80) + '\n';
    report += 'END OF REPORT\n';
    report += '='.repeat(80) + '\n';

    return {
      filename: `${bom.name}_substitution_report.txt`,
      content: report,
      mimeType: 'text/plain',
      format: 'substitution-report',
    };
  }

  /**
   * Generate generic CSV output
   */
  private static generateGenericCSV(
    bom: BOM,
    alternatives: Map<string, Alternative[]>,
    options: CADExportOptions
  ): CADExportResult {
    const headers = [
      'Line',
      'Reference',
      'Description',
      'Manufacturer',
      'MPN',
      'Quantity',
      'Unit',
      'Footprint',
      'Supplier',
      'Supplier P/N',
      'Unit Cost',
      'Extended Cost',
      'Notes',
    ];

    if (options.includeAlternatives) {
      headers.push(
        'Best Alt MPN',
        'Best Alt Manufacturer',
        'Best Alt Price',
        'Best Alt Score',
        'Best Alt Lead Time',
        'Potential Savings'
      );
    }

    let csv = headers.join(',') + '\n';

    bom.components.forEach((component) => {
      const extendedCost = (component.cost_estimate || 0) * component.quantity;

      const row = [
        component.line_number,
        this.escapeCSV(component.reference_designator),
        this.escapeCSV(component.description),
        this.escapeCSV(component.manufacturer || ''),
        this.escapeCSV(component.manufacturer_part_number || ''),
        component.quantity,
        component.unit,
        this.escapeCSV(component.footprint || ''),
        this.escapeCSV(this.getFirstSupplier(component)),
        this.escapeCSV(this.getFirstSupplierPN(component)),
        component.cost_estimate?.toFixed(2) || '',
        extendedCost.toFixed(2),
        this.escapeCSV(component.notes || ''),
      ];

      if (options.includeAlternatives) {
        const alts = alternatives.get(component.id) || [];
        const bestAlt = alts[0];
        if (bestAlt) {
          const savings = component.cost_estimate
            ? (component.cost_estimate - bestAlt.price) * component.quantity
            : 0;
          row.push(
            this.escapeCSV(bestAlt.alternative_mpn),
            this.escapeCSV(bestAlt.alternative_manufacturer || ''),
            bestAlt.price.toFixed(2),
            (bestAlt.total_score * 100).toFixed(0) + '%',
            bestAlt.lead_time_days.toString() + ' days',
            savings > 0 ? '$' + savings.toFixed(2) : '-'
          );
        } else {
          row.push('', '', '', '', '', '');
        }
      }

      csv += row.join(',') + '\n';
    });

    return {
      filename: `${bom.name}_export.csv`,
      content: csv,
      mimeType: 'text/csv',
      format: 'generic',
    };
  }

  /**
   * Escape CSV field value
   */
  private static escapeCSV(value: string): string {
    if (!value) return '';
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }

  /**
   * Get first supplier from component
   */
  private static getFirstSupplier(component: Component): string {
    if (!component.supplier_part_numbers) return '';
    const suppliers = Object.keys(component.supplier_part_numbers);
    return suppliers[0] || '';
  }

  /**
   * Get first supplier part number from component
   */
  private static getFirstSupplierPN(component: Component): string {
    if (!component.supplier_part_numbers) return '';
    const values = Object.values(component.supplier_part_numbers);
    return values[0] || '';
  }
}
