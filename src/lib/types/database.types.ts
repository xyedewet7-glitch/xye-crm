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
        };
        Insert: {
          id?: string;
          user_id: string;
          customer_id?: string | null;
          title: string;
          value?: number;
          stage?: DealStage;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          customer_id?: string | null;
          title?: string;
          value?: number;
          stage?: DealStage;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Customer = Database["public"]["Tables"]["customers"]["Row"];
export type Task = Database["public"]["Tables"]["tasks"]["Row"];
export type Note = Database["public"]["Tables"]["notes"]["Row"];
export type Deal = Database["public"]["Tables"]["deals"]["Row"];
