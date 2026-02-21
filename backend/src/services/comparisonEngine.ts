// Component Comparison Engine

import { Component, Alternative, SupplierQuote } from '../models/types';
import { v4 as uuidv4 } from 'uuid';

interface ComparisonConfig {
  weights: {
    price_weight: number;
    availability_weight: number;
    spec_match_weight: number;
    lead_time_weight: number;
    supplier_reliability_weight: number;
  };
  filters?: {
    maxPrice?: number;
    preferredManufacturers?: string[];
    minAvailability?: number;
  };
}

export class ComparisonEngine {
  private static DEFAULT_CONFIG: ComparisonConfig = {
    weights: {
      price_weight: 0.25,
      availability_weight: 0.25,
      spec_match_weight: 0.3,
      lead_time_weight: 0.1,
      supplier_reliability_weight: 0.1,
    },
  };

  /**
   * Generate alternatives for a component from mock supplier data
   */
  static generateAlternatives(
    component: Component,
    config: Partial<ComparisonConfig> = {}
  ): Alternative[] {
    const finalConfig = { ...this.DEFAULT_CONFIG, ...config };

    // Mock supplier database - in production, query real supplier APIs
    const mockAlternatives = this.getMockAlternatives(component);

    // Score and rank alternatives
    const scoredAlternatives = mockAlternatives.map(alt => this.scoreAlternative(alt, component, finalConfig));

    // Sort by total score (descending)
    return scoredAlternatives.sort((a, b) => b.total_score - a.total_score);
  }

  private static getMockAlternatives(component: Component): Partial<Alternative>[] {
    const mpn = component.manufacturer_part_number || 'UNKNOWN';
    const mfg = component.manufacturer || 'Unknown';

    // Mock alternatives database
    const alternatives: Record<string, Partial<Alternative>[]> = {
      'STM32F407VG': [
        {
          alternative_mpn: 'STM32F427VI',
          alternative_manufacturer: 'STMicroelectronics',
          supplier: 'Digi-Key',
          price: 8.45,
          currency: 'USD',
          availability_qty: 5000,
          lead_time_days: 3,
          url: 'https://www.digikey.com',
          spec_comparison: {
            cores: { original: '1', alternative: '1', match: true },
            flash_memory: { original: '1024KB', alternative: '1024KB', match: true },
            ram: { original: '192KB', alternative: '256KB', match: false },
            max_frequency: { original: '168MHz', alternative: '180MHz', match: false },
          },
        },
        {
          alternative_mpn: 'STM32F429VI',
          alternative_manufacturer: 'STMicroelectronics',
          supplier: 'Mouser',
          price: 9.12,
          currency: 'USD',
          availability_qty: 3000,
          lead_time_days: 5,
          url: 'https://www.mouser.com',
          spec_comparison: {
            cores: { original: '1', alternative: '1', match: true },
            flash_memory: { original: '1024KB', alternative: '2048KB', match: false },
            ram: { original: '192KB', alternative: '256KB', match: false },
            max_frequency: { original: '168MHz', alternative: '180MHz', match: false },
          },
        },
      ],
      'LM358': [
        {
          alternative_mpn: 'LM358N',
          alternative_manufacturer: 'Texas Instruments',
          supplier: 'Digi-Key',
          price: 0.35,
          currency: 'USD',
          availability_qty: 50000,
          lead_time_days: 1,
          url: 'https://www.digikey.com',
          spec_comparison: {
            gain_bandwidth: { original: '1MHz', alternative: '1MHz', match: true },
            slew_rate: { original: '0.5V/µs', alternative: '0.5V/µs', match: true },
            supply_voltage: { original: '±15V', alternative: '±15V', match: true },
          },
        },
        {
          alternative_mpn: 'NE5532',
          alternative_manufacturer: 'Texas Instruments',
          supplier: 'Mouser',
          price: 0.89,
          currency: 'USD',
          availability_qty: 12000,
          lead_time_days: 4,
          url: 'https://www.mouser.com',
          spec_comparison: {
            gain_bandwidth: { original: '1MHz', alternative: '10MHz', match: false },
            slew_rate: { original: '0.5V/µs', alternative: '13V/µs', match: false },
            supply_voltage: { original: '±15V', alternative: '±22V', match: false },
          },
        },
      ],
    };

    return alternatives[mpn] || this.getGenericAlternatives(component);
  }

  private static getGenericAlternatives(component: Component): Partial<Alternative>[] {
    return [
      {
        alternative_mpn: `${component.manufacturer_part_number}-ALT1`,
        alternative_manufacturer: component.manufacturer,
        supplier: 'Generic Supplier 1',
        price: (component.cost_estimate || 1) * 0.85,
        currency: 'USD',
        availability_qty: 1000,
        lead_time_days: 7,
        spec_comparison: { general: { original: 'specs', alternative: 'similar', match: true } },
      },
      {
        alternative_mpn: `${component.manufacturer_part_number}-ALT2`,
        alternative_manufacturer: component.manufacturer,
        supplier: 'Generic Supplier 2',
        price: (component.cost_estimate || 1) * 1.05,
        currency: 'USD',
        availability_qty: 2000,
        lead_time_days: 4,
        spec_comparison: { general: { original: 'specs', alternative: 'similar', match: true } },
      },
    ];
  }

  private static scoreAlternative(
    alt: Partial<Alternative>,
    original: Component,
    config: ComparisonConfig
  ): Alternative {
    const priceScore = this.calculatePriceScore(
      alt.price || 0,
      original.cost_estimate || alt.price || 1
    );
    const availabilityScore = this.calculateAvailabilityScore(alt.availability_qty || 0);
    const specMatchScore = this.calculateSpecMatchScore(alt.spec_comparison || {});
    const leadTimeScore = this.calculateLeadTimeScore(alt.lead_time_days || 30);
    const supplierScore = 0.8; // Mock supplier reliability

    const total_score =
      priceScore * config.weights.price_weight +
      availabilityScore * config.weights.availability_weight +
      specMatchScore * config.weights.spec_match_weight +
      leadTimeScore * config.weights.lead_time_weight +
      supplierScore * config.weights.supplier_reliability_weight;

    const prosAndCons = this.generateProsAndCons(alt, original);

    return {
      id: uuidv4(),
      component_id: original.id,
      original_mpn: original.manufacturer_part_number || 'UNKNOWN',
      alternative_mpn: alt.alternative_mpn || '',
      alternative_manufacturer: alt.alternative_manufacturer,
      supplier: alt.supplier || 'Unknown',
      similarity_score: specMatchScore,
      total_score,
      sub_scores: {
        price_score: priceScore,
        availability_score: availabilityScore,
        spec_match_score: specMatchScore,
        lead_time_score: leadTimeScore,
      },
      price: alt.price || 0,
      currency: alt.currency || 'USD',
      availability_qty: alt.availability_qty || 0,
      lead_time_days: alt.lead_time_days || 30,
      pros: prosAndCons.pros,
      cons: prosAndCons.cons,
      spec_comparison: alt.spec_comparison || {},
      url: alt.url,
    };
  }

  private static calculatePriceScore(altPrice: number, originalPrice: number): number {
    if (originalPrice === 0) return 0.5;
    const ratio = altPrice / originalPrice;
    if (ratio <= 0.8) return 1.0; // 20% discount or more
    if (ratio <= 1.0) return 0.9;
    if (ratio <= 1.2) return 0.7; // 20% premium
    return 0.4;
  }

  private static calculateAvailabilityScore(qty: number): number {
    if (qty >= 5000) return 1.0;
    if (qty >= 2000) return 0.9;
    if (qty >= 500) return 0.75;
    if (qty >= 100) return 0.5;
    return 0.2;
  }

  private static calculateSpecMatchScore(specs: Record<string, any>): number {
    if (Object.keys(specs).length === 0) return 0.7;
    const matches = Object.values(specs).filter(
      (s: any) => typeof s === 'object' && s.match === true
    ).length;
    return matches / Object.keys(specs).length;
  }

  private static calculateLeadTimeScore(days: number): number {
    if (days <= 2) return 1.0;
    if (days <= 5) return 0.9;
    if (days <= 10) return 0.75;
    if (days <= 21) return 0.5;
    return 0.2;
  }

  private static generateProsAndCons(
    alt: Partial<Alternative>,
    original: Component
  ): { pros: string[]; cons: string[] } {
    const pros: string[] = [];
    const cons: string[] = [];

    // Price analysis
    const originalPrice = original.cost_estimate || 1;
    if ((alt.price || 0) < originalPrice * 0.9) {
      const savings = (((originalPrice - (alt.price || 0)) / originalPrice) * 100).toFixed(1);
      pros.push(`${savings}% cost reduction`);
    } else if ((alt.price || 0) > originalPrice * 1.1) {
      const premium = (((alt.price || 0 - originalPrice) / originalPrice) * 100).toFixed(1);
      cons.push(`${premium}% cost premium`);
    }

    // Availability
    if ((alt.availability_qty || 0) >= 5000) {
      pros.push('Excellent availability (5000+ units)');
    } else if ((alt.availability_qty || 0) < 100) {
      cons.push('Low availability');
    }

    // Lead time
    if ((alt.lead_time_days || 30) <= 3) {
      pros.push('Fast delivery (≤3 days)');
    } else if ((alt.lead_time_days || 30) > 14) {
      cons.push(`Long lead time (${alt.lead_time_days} days)`);
    }

    // Spec match
    const specs = alt.spec_comparison || {};
    const mismatches = Object.entries(specs).filter(([_, v]: any) => v && v.match === false);
    if (mismatches.length > 0) {
      cons.push(`${mismatches.length} specification differences (requires verification)`);
    } else if (Object.keys(specs).length > 0) {
      pros.push('Full specification match');
    }

    return {
      pros: pros.length > 0 ? pros : ['Alternative available'],
      cons: cons.length > 0 ? cons : ['No significant issues identified'],
    };
  }
}
