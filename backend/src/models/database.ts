// In-memory database mock for MVP
// In production, replace with PostgreSQL connection

import { BOM, Component, Alternative, SupplierQuote, UserFeedback } from './types';

export class MockDatabase {
  private boms: Map<string, BOM> = new Map();
  private components: Map<string, Component> = new Map();
  private alternatives: Map<string, Alternative> = new Map();
  private quotes: Map<string, SupplierQuote> = new Map();
  private feedback: Map<string, UserFeedback> = new Map();

  // BOM operations
  saveBOM(bom: BOM): void {
    this.boms.set(bom.id, bom);
    bom.components.forEach(comp => this.components.set(comp.id, comp));
  }

  getBOM(id: string): BOM | undefined {
    return this.boms.get(id);
  }

  listBOMs(): BOM[] {
    return Array.from(this.boms.values());
  }

  // Component operations
  getComponent(id: string): Component | undefined {
    return this.components.get(id);
  }

  saveComponent(component: Component): void {
    this.components.set(component.id, component);
  }

  // Alternative operations
  saveAlternative(alt: Alternative): void {
    this.alternatives.set(alt.id, alt);
  }

  getAlternativesByComponent(componentId: string): Alternative[] {
    return Array.from(this.alternatives.values()).filter(
      alt => alt.component_id === componentId
    );
  }

  // Quotes operations
  saveQuote(quote: SupplierQuote): void {
    this.quotes.set(quote.id, quote);
  }

  getQuotesByComponent(componentId: string): SupplierQuote[] {
    return Array.from(this.quotes.values()).filter(
      quote => quote.component_id === componentId
    );
  }

  // Feedback operations
  saveFeedback(feedback: UserFeedback): void {
    this.feedback.set(feedback.id, feedback);
  }

  getFeedbackByAlternative(altId: string): UserFeedback[] {
    return Array.from(this.feedback.values()).filter(
      fb => fb.alternative_id === altId
    );
  }
}

export const mockDb = new MockDatabase();
