// Report Generation Service

import { BOM, Alternative } from '../models/types';

export interface ReportOptions {
  format: 'pdf' | 'xlsx' | 'json';
  includeExecutiveSummary: boolean;
  includeDetailedAnalysis: boolean;
  includeProsCons: boolean;
  includeRawSupplierData: boolean;
}

export class ReportService {
  static generateReport(bom: BOM, alternatives: Map<string, Alternative[]>, options: ReportOptions): string {
    if (options.format === 'json') {
      return this.generateJSONReport(bom, alternatives, options);
    } else if (options.format === 'xlsx') {
      return this.generateXLSXReport(bom, alternatives, options);
    } else {
      return this.generatePDFReport(bom, alternatives, options);
    }
  }

  private static generateJSONReport(
    bom: BOM,
    alternatives: Map<string, Alternative[]>,
    options: ReportOptions
  ): string {
    const report: any = {
      metadata: {
        bomId: bom.id,
        bomName: bom.name,
        generatedAt: new Date().toISOString(),
        totalComponents: bom.components.length,
      },
    };

    if (options.includeExecutiveSummary) {
      report.executiveSummary = this.generateExecutiveSummary(bom, alternatives);
    }

    if (options.includeDetailedAnalysis) {
      report.components = bom.components.map(comp => ({
        id: comp.id,
        reference_designator: comp.reference_designator,
        description: comp.description,
        manufacturer: comp.manufacturer,
        mpn: comp.manufacturer_part_number,
        quantity: comp.quantity,
        originalCost: comp.cost_estimate,
        alternatives: alternatives.get(comp.id) || [],
      }));
    }

    return JSON.stringify(report, null, 2);
  }

  private static generateXLSXReport(
    bom: BOM,
    alternatives: Map<string, Alternative[]>,
    options: ReportOptions
  ): string {
    // Simplified XLSX generation (CSV format)
    let csv = 'Reference,Description,Manufacturer,MPN,Qty,Original Cost,Best Alternative,Alt Price,Lead Time,Score\n';

    bom.components.forEach(comp => {
      const alts = alternatives.get(comp.id) || [];
      const bestAlt = alts[0];

      csv += `${comp.reference_designator},"${comp.description}",${comp.manufacturer},${comp.manufacturer_part_number},${comp.quantity},${comp.cost_estimate || ''},${bestAlt?.alternative_mpn || 'N/A'},${bestAlt?.price || ''},${bestAlt?.lead_time_days || ''}days,${(bestAlt?.total_score || 0).toFixed(2)}\n`;
    });

    return csv;
  }

  private static generatePDFReport(
    bom: BOM,
    alternatives: Map<string, Alternative[]>,
    options: ReportOptions
  ): string {
    // Simplified PDF generation
    let text = `BOM COMPARISON REPORT\n`;
    text += `===================\n`;
    text += `BOM: ${bom.name}\n`;
    text += `Generated: ${new Date().toISOString()}\n`;
    text += `Total Components: ${bom.components.length}\n\n`;

    bom.components.forEach(comp => {
      const alts = alternatives.get(comp.id) || [];
      if (alts.length > 0) {
        text += `\n${comp.reference_designator} - ${comp.description}\n`;
        text += `-----------------------------------------\n`;
        text += `Original: ${comp.manufacturer} ${comp.manufacturer_part_number}\n`;
        text += `\nTop Alternatives:\n`;

        alts.slice(0, 3).forEach((alt, idx) => {
          text += `\n${idx + 1}. ${alt.alternative_manufacturer} ${alt.alternative_mpn}\n`;
          text += `   Score: ${(alt.total_score * 100).toFixed(1)}%\n`;
          text += `   Price: $${alt.price}\n`;
          text += `   Lead Time: ${alt.lead_time_days} days\n`;
          text += `   Availability: ${alt.availability_qty} units\n`;
        });
      }
    });

    return text;
  }

  private static generateExecutiveSummary(
    bom: BOM,
    alternatives: Map<string, Alternative[]>
  ): Record<string, any> {
    let totalAlternativesFound = 0;
    let totalCostSavings = 0;
    let componentWithAlternatives = 0;

    bom.components.forEach(comp => {
      const alts = alternatives.get(comp.id) || [];
      if (alts.length > 0) {
        componentWithAlternatives++;
        totalAlternativesFound += alts.length;

        const bestAlt = alts[0];
        const savings = (comp.cost_estimate || 0) - bestAlt.price;
        if (savings > 0) {
          totalCostSavings += savings * comp.quantity;
        }
      }
    });

    return {
      totalComponents: bom.components.length,
      componentsWithAlternatives: componentWithAlternatives,
      alternativesFound: totalAlternativesFound,
      estimatedCostSavings: totalCostSavings.toFixed(2),
      percentageWithAlternatives: (((componentWithAlternatives / bom.components.length) * 100).toFixed(1)),
    };
  }
}
