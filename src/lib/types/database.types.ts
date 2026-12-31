// Hand-authored types mirroring the existing Supabase schema.
// If you regenerate with `supabase gen types typescript`, this file can be
// replaced 1:1 — the rest of the app only imports the `Database` type and
// the row aliases below.

export type DealStage =
  | "lead"
  | "contacted"
  | "proposal"
  | "negotiation"
  | "won"
  | "lost";

import type { CallOutcome, PipelineStage, Service } from "@/lib/sales";

export interface SalesPeriodRow {
  period: string;
  calls: number;
  pickups: number;
  qualified: number;
  meetings: number;
}

export interface SalesDashboard {
  calls_today: number;
  calls_this_week: number;
  pickups: number;
  pickup_rate: number | null;
  qualified_conversations: number;
  meetings_booked: number;
  meeting_conversion_rate: number | null;
  calls_to_meetings_rate: number | null;
  follow_ups_due: number;
  follow_ups_overdue: number;
  follow_ups_upcoming: number;
  deals_won: number;
  mrr: number;
  won_revenue: number;
  this_week: Omit<SalesPeriodRow, "period">;
  weekly: SalesPeriodRow[];
  monthly: SalesPeriodRow[];
  top_objections: { objection: string; count: number }[];
  industries: { industry: string; calls: number; meetings: number; meeting_rate: number }[];
}

/** new: nobody has checked it yet. real: counts towards the client's goal. */
export type ClientLeadStatus = "new" | "real" | "not_real";

export type CustomerStatus = "lead" | "active" | "inactive" | string;

export interface Database {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          company_name: string | null;
          role: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          company_name?: string | null;
          role?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          company_name?: string | null;
          role?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      customers: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          email: string | null;
          phone: string | null;
          company: string | null;
          status: CustomerStatus | null;
          created_at: string;
          pipeline_stage: PipelineStage;
          service_interest: Service[];
          industry: string | null;
          source: string | null;
          website: string | null;
          location: string | null;
          source_url: string | null;
          call_reason: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          email?: string | null;
          phone?: string | null;
          company?: string | null;
          status?: CustomerStatus | null;
          created_at?: string;
          pipeline_stage?: PipelineStage;
          service_interest?: Service[];
          industry?: string | null;
          source?: string | null;
          website?: string | null;
          location?: string | null;
          source_url?: string | null;
          call_reason?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          email?: string | null;
          phone?: string | null;
          company?: string | null;
          status?: CustomerStatus | null;
          created_at?: string;
          pipeline_stage?: PipelineStage;
          service_interest?: Service[];
          industry?: string | null;
          source?: string | null;
          website?: string | null;
          location?: string | null;
          source_url?: string | null;
          call_reason?: string | null;
        };
        Relationships: [];
      };
      tasks: {
        Row: {
          id: string;
          created_at: string;
          user_id: string;
          customer_id: string | null;
          title: string;
          due_date: string | null;
          completed: boolean;
          kind: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          user_id: string;
          customer_id?: string | null;
          title: string;
          due_date?: string | null;
          completed?: boolean;
        };
        Update: {
          id?: string;
          created_at?: string;
          user_id?: string;
          customer_id?: string | null;
          title?: string;
          due_date?: string | null;
          completed?: boolean;
        };
        Relationships: [];
      };
      notes: {
        Row: {
          id: string;
          user_id: string;
          customer_id: string | null;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          customer_id?: string | null;
          content: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          customer_id?: string | null;
          content?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      deals: {
        Row: {
          id: string;
          user_id: string;
          customer_id: string | null;
          title: string;
          value: number;
          stage: DealStage;
          created_at: string;
          monthly_value: number;
          service: Service | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          customer_id?: string | null;
          title: string;
          value?: number;
          stage?: DealStage;
          created_at?: string;
          monthly_value?: number;
          service?: Service | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          customer_id?: string | null;
          title?: string;
          value?: number;
          stage?: DealStage;
          created_at?: string;
          monthly_value?: number;
          service?: Service | null;
        };
        Relationships: [];
      };
      calls: {
        Row: {
          id: string;
          user_id: string;
          customer_id: string;
          called_at: string;
          outcome: CallOutcome;
          objection: string | null;
          notes: string | null;
          callback_at: string | null;
          task_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          customer_id: string;
          called_at?: string;
          outcome: CallOutcome;
          objection?: string | null;
          notes?: string | null;
          callback_at?: string | null;
          task_id?: string | null;
          created_at?: string;
        };
        Update: {
          called_at?: string;
          outcome?: CallOutcome;
          objection?: string | null;
          notes?: string | null;
          callback_at?: string | null;
        };
        Relationships: [];
      };
      bookings: {
        Row: {
          id: string;
          user_id: string;
          customer_id: string;
          task_id: string | null;
          starts_at: string;
          visitor_tz: string;
          topic: string | null;
          status: "booked" | "cancelled";
          created_at: string;
        };
        Insert: never;
        Update: { status?: "booked" | "cancelled" };
        Relationships: [];
      };
      client_pages: {
        Row: {
          id: string;
          user_id: string;
          customer_id: string | null;
          slug: string;
          business_name: string;
          headline: string;
          intro: string | null;
          phone: string | null;
          area: string | null;
          needs: string[];
          alert_email: string | null;
          goal: number;
          active: boolean;
          report_token: string;
          created_at: string;
        };
        Insert: {
          customer_id?: string | null;
          slug: string;
          business_name: string;
          headline: string;
          intro?: string | null;
          phone?: string | null;
          area?: string | null;
          needs: string[];
          alert_email?: string | null;
          goal?: number;
          active?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["client_pages"]["Insert"]>;
        Relationships: [];
      };
      client_leads: {
        Row: {
          id: string;
          user_id: string;
          page_id: string;
          name: string;
          phone: string;
          email: string | null;
          town: string | null;
          need: string | null;
          message: string | null;
          source: string;
          status: ClientLeadStatus;
          created_at: string;
        };
        Insert: {
          page_id: string;
          name: string;
          phone: string;
          email?: string | null;
          town?: string | null;
          need?: string | null;
          message?: string | null;
          source?: string;
          status?: ClientLeadStatus;
        };
        Update: { status?: ClientLeadStatus };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      sales_dashboard: {
        Args: { tz?: string };
        Returns: SalesDashboard;
      };
    };
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Customer = Database["public"]["Tables"]["customers"]["Row"];
export type Task = Database["public"]["Tables"]["tasks"]["Row"];
export type Note = Database["public"]["Tables"]["notes"]["Row"];
export type Deal = Database["public"]["Tables"]["deals"]["Row"];
export type Call = Database["public"]["Tables"]["calls"]["Row"];
export type ClientPage = Database["public"]["Tables"]["client_pages"]["Row"];
export type ClientLead = Database["public"]["Tables"]["client_leads"]["Row"];
