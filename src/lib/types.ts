export type Role = "admin" | "technician" | "viewer";

export type Building = { id: number; code: string; name: string; floors: number[] };

export type Unit = {
  id: number; code: string; qr_token: string; asset_no: string | null;
  building_id: number; building_code: string; building_name: string;
  floor: number; room_no: string | null; room_code: string | null; room_name: string | null;
  position_note: string | null; outdoor_location: string | null;
  brand: string; model: string | null; ac_type: string; btu: number;
  phase: number; voltage: number; breaker_amp: number | null;
  refrigerant: string | null; is_inverter: boolean; seer: number | null; energy_label: number | null;
  serial_indoor: string | null; serial_outdoor: string | null;
  installed_on: string | null; price: number | null; vendor: string | null; fund_source: string | null;
  warranty_until: string | null; compressor_warranty_until: string | null;
  cleaning_interval_months: number; status: string; note: string | null;
  last_cleaned_on: string | null; next_clean_on: string | null;
  open_repairs: number; repairs_total: number; repairs_12m: number; repair_cost: number;
  age_years: number | null; should_replace: boolean;
};

export type Repair = {
  id: number; code: string; unit_id: number; source: string; status: string; urgent: boolean;
  reported_on: string; started_on: string | null; completed_on: string | null;
  reporter_name: string; reporter_contact: string | null;
  symptom: string; symptom_detail: string | null; cause: string | null; solution: string | null;
  parts: string | null; parts_cost: number; labor_cost: number; total_cost: number;
  technician: string | null; company: string | null; repair_warranty_until: string | null;
  approval_status: string; approval_doc_no: string | null; fiscal_year: number; created_at: string;
  unit_code: string; asset_no: string | null; brand: string; model: string | null; btu: number;
  floor: number; room_no: string | null; room_code: string | null; room_name: string | null;
  building_id: number; building_code: string; building_name: string;
};

export type Attachment = { id: number; kind: string; path: string; file_name: string | null; repair_id: number | null };

export type FormState = { error?: string; ok?: string } | null;

export type Stats = {
  units_total: number; open_repairs: number; repairs_fy: number; cost_fy: number; cost_prev_fy: number;
  clean_overdue: number; avg_days: number | null;
  by_building: { code: string; name: string; normal: number; pending_repair: number; broken: number; pending_disposal: number; repairs: number; cost: number }[];
  by_year: { fy: number; repairs: number; cost: number }[];
  by_month: { i: number; month: number; repairs: number; cost: number }[];
  by_symptom: { symptom: string; repairs: number }[];
  repeat_units: { id: number; code: string; brand: string; room_code: string | null; building_name: string; repairs: number; cost: number }[];
  replace_units: { id: number; code: string; brand: string; room_code: string | null; building_name: string; age_years: number | null; repairs_12m: number; repair_cost: number; price: number | null }[];
};
