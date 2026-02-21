// Core data models for BOM system

export interface Component {
  id: string;
  bom_id: string;
  line_number: number;
  reference_designator: string;
  description: string;
  manufacturer?: string;
  manufacturer_part_number?: string;
  supplier_part_numbers?: Record<string, string>;
  quantity: number;
  unit: string;
  footprint?: string;
  attributes: Record<string, string | number>;
  cost_estimate?: number;
  existing_stock?: {
    warehouse_id?: string;
    qty: number;
  };
  notes?: string;
  provenance: {
    parsed_from_line: number;
    parser_confidence: number;
    user_confirmed: boolean;
    source: 'auto-parsed' | 'user-entered' | 'manual-upload';
  };
}

export interface SupplierQuote {
  id: string;
  component_id: string;
  supplier: string;
  supplier_part_number: string;
  price: number;
  currency: string;
  availability_qty: number;
  lead_time_days: number;
  min_order_qty: number;
  last_checked: Date;
  url?: string;
}

export interface Alternative {
  id: string;
  component_id: string;
  original_mpn: string;
  alternative_mpn: string;
  alternative_manufacturer?: string;
  supplier: string;
  similarity_score: number;
  total_score: number;
  sub_scores: {
    price_score: number;
    availability_score: number;
    spec_match_score: number;
    lead_time_score: number;
  };
  price: number;
  currency: string;
  availability_qty: number;
  lead_time_days: number;
  pros: string[];
  cons: string[];
  spec_comparison: Record<string, { original: string | number; alternative: string | number; match: boolean }>;
  estimated_cost?: number;
  url?: string;
}

export interface BOM {
  id: string;
  name: string;
  uploaded_by?: string;
  uploaded_at: Date;
  source_file_ref?: string;
  version: number;
  components: Component[];
  metadata: {
    total_lines: number;
    parsed_lines: number;
    confidence_score: number;
    parser_used: string;
  };
}

export interface UserFeedback {
  id: string;
  alternative_id: string;
  user_id: string;
  rating: number; // 1-5
  action: 'accepted' | 'rejected' | 'under-review';
  comments?: string;
  timestamp: Date;
}

export interface ParseResult {
  bom_id: string;
  components: Component[];
  errors: ParseError[];
  warnings: ParseWarning[];
  metadata: {
    total_rows: number;
    successful_rows: number;
    failed_rows: number;
    average_confidence: number;
    parser_used?: string;
  };
}

export interface ParseError {
  line_number: number;
  field: string;
  error: string;
  raw_value: string;
}

export interface ParseWarning {
  line_number: number;
  field: string;
  warning: string;
  confidence: number;
}
