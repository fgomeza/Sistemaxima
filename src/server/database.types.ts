// Generated shape of `supabase gen types typescript --local`. Regenerate with `npm run db:types`.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      people: {
        Row: {
          id: string;
          full_name: string;
          short_name: string | null;
          email: string | null;
          phone: string | null;
          auth_user_id: string | null;
          is_active: boolean;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          full_name: string;
          short_name?: string | null;
          email?: string | null;
          phone?: string | null;
          auth_user_id?: string | null;
          is_active?: boolean;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          short_name?: string | null;
          email?: string | null;
          phone?: string | null;
          auth_user_id?: string | null;
          is_active?: boolean;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
        ];
      };
      user_roles: {
        Row: {
          id: string;
          auth_user_id: string;
          role: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          auth_user_id: string;
          role: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          auth_user_id?: string;
          role?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
        ];
      };
      company: {
        Row: {
          id: string;
          singleton: boolean;
          legal_name: string;
          trade_name: string | null;
          legal_id: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          singleton?: boolean;
          legal_name: string;
          trade_name?: string | null;
          legal_id?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          singleton?: boolean;
          legal_name?: string;
          trade_name?: string | null;
          legal_id?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
        ];
      };
      employments: {
        Row: {
          id: string;
          person_id: string;
          start_date: string;
          end_date: string | null;
          daily_rate: number;
          currency: string;
          hours_per_day: number;
          fixed_days_per_week: number | null;
          pay_frequency: string;
          ccss_insured: boolean;
          ins_insured: boolean;
          rest_weekday: number | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          person_id: string;
          start_date: string;
          end_date?: string | null;
          daily_rate: number;
          currency?: string;
          hours_per_day?: number;
          fixed_days_per_week?: number | null;
          pay_frequency?: string;
          ccss_insured?: boolean;
          ins_insured?: boolean;
          rest_weekday?: number | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          person_id?: string;
          start_date?: string;
          end_date?: string | null;
          daily_rate?: number;
          currency?: string;
          hours_per_day?: number;
          fixed_days_per_week?: number | null;
          pay_frequency?: string;
          ccss_insured?: boolean;
          ins_insured?: boolean;
          rest_weekday?: number | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          { foreignKeyName: 'employments_person_id_fkey'; columns: ['person_id']; isOneToOne: false; referencedRelation: 'people'; referencedColumns: ['id'] },
        ];
      };
      clients: {
        Row: {
          id: string;
          name: string;
          kind: string;
          legal_id: string | null;
          contact_name: string | null;
          email: string | null;
          phone: string | null;
          is_active: boolean;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          kind?: string;
          legal_id?: string | null;
          contact_name?: string | null;
          email?: string | null;
          phone?: string | null;
          is_active?: boolean;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          kind?: string;
          legal_id?: string | null;
          contact_name?: string | null;
          email?: string | null;
          phone?: string | null;
          is_active?: boolean;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
        ];
      };
      jobs: {
        Row: {
          id: string;
          quote_id: string | null;
          client_id: string;
          end_client_id: string | null;
          title: string;
          description: string | null;
          status: string;
          scheduled_date: string;
          start_time: string | null;
          amount: number | null;
          currency: string;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          quote_id?: string | null;
          client_id: string;
          end_client_id?: string | null;
          title: string;
          description?: string | null;
          status?: string;
          scheduled_date: string;
          start_time?: string | null;
          amount?: number | null;
          currency?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          quote_id?: string | null;
          client_id?: string;
          end_client_id?: string | null;
          title?: string;
          description?: string | null;
          status?: string;
          scheduled_date?: string;
          start_time?: string | null;
          amount?: number | null;
          currency?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          { foreignKeyName: 'jobs_client_id_fkey'; columns: ['client_id']; isOneToOne: false; referencedRelation: 'clients'; referencedColumns: ['id'] },
          { foreignKeyName: 'jobs_end_client_id_fkey'; columns: ['end_client_id']; isOneToOne: false; referencedRelation: 'clients'; referencedColumns: ['id'] },
          { foreignKeyName: 'jobs_quote_id_fkey'; columns: ['quote_id']; isOneToOne: false; referencedRelation: 'quotes'; referencedColumns: ['id'] },
        ];
      };
      quote_number_counters: {
        Row: { id: string; year: number; last_number: number; created_at: string; updated_at: string };
        Insert: { id?: string; year: number; last_number?: number; created_at?: string; updated_at?: string };
        Update: { id?: string; year?: number; last_number?: number; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      quotes: {
        Row: {
          id: string;
          quote_number: string;
          client_id: string;
          end_client_id: string | null;
          contact_name: string | null;
          quote_date: string;
          valid_until: string | null;
          currency: string;
          vat_rate: number;
          status: string;
          description: string | null;
          terms: string | null;
          follow_up_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          quote_number?: string;
          client_id: string;
          end_client_id?: string | null;
          contact_name?: string | null;
          quote_date: string;
          valid_until?: string | null;
          currency?: string;
          vat_rate?: number;
          status?: string;
          description?: string | null;
          terms?: string | null;
          follow_up_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          quote_number?: string;
          client_id?: string;
          end_client_id?: string | null;
          contact_name?: string | null;
          quote_date?: string;
          valid_until?: string | null;
          currency?: string;
          vat_rate?: number;
          status?: string;
          description?: string | null;
          terms?: string | null;
          follow_up_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          { foreignKeyName: 'quotes_client_id_fkey'; columns: ['client_id']; isOneToOne: false; referencedRelation: 'clients'; referencedColumns: ['id'] },
          { foreignKeyName: 'quotes_end_client_id_fkey'; columns: ['end_client_id']; isOneToOne: false; referencedRelation: 'clients'; referencedColumns: ['id'] },
        ];
      };
      quote_items: {
        Row: {
          id: string;
          quote_id: string;
          line_number: number;
          description: string;
          quantity: number;
          unit: string | null;
          unit_price: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          quote_id: string;
          line_number: number;
          description: string;
          quantity?: number;
          unit?: string | null;
          unit_price: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          quote_id?: string;
          line_number?: number;
          description?: string;
          quantity?: number;
          unit?: string | null;
          unit_price?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          { foreignKeyName: 'quote_items_quote_id_fkey'; columns: ['quote_id']; isOneToOne: false; referencedRelation: 'quotes'; referencedColumns: ['id'] },
        ];
      };
      job_workers: {
        Row: {
          id: string;
          job_id: string;
          person_id: string;
          on_client_list: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          person_id: string;
          on_client_list?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          job_id?: string;
          person_id?: string;
          on_client_list?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          { foreignKeyName: 'job_workers_job_id_fkey'; columns: ['job_id']; isOneToOne: false; referencedRelation: 'jobs'; referencedColumns: ['id'] },
          { foreignKeyName: 'job_workers_person_id_fkey'; columns: ['person_id']; isOneToOne: false; referencedRelation: 'people'; referencedColumns: ['id'] },
        ];
      };
      time_entries: {
        Row: {
          id: string;
          person_id: string;
          job_id: string | null;
          work_date: string;
          start_time: string | null;
          end_time: string | null;
          break_minutes: number;
          hours: number | null;
          is_make_up: boolean;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          person_id: string;
          job_id?: string | null;
          work_date: string;
          start_time?: string | null;
          end_time?: string | null;
          break_minutes?: number;
          hours?: number | null;
          is_make_up?: boolean;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          person_id?: string;
          job_id?: string | null;
          work_date?: string;
          start_time?: string | null;
          end_time?: string | null;
          break_minutes?: number;
          hours?: number | null;
          is_make_up?: boolean;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          { foreignKeyName: 'time_entries_job_id_fkey'; columns: ['job_id']; isOneToOne: false; referencedRelation: 'jobs'; referencedColumns: ['id'] },
          { foreignKeyName: 'time_entries_person_id_fkey'; columns: ['person_id']; isOneToOne: false; referencedRelation: 'people'; referencedColumns: ['id'] },
        ];
      };
      holidays: {
        Row: {
          id: string;
          holiday_date: string;
          name: string;
          is_mandatory_paid: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          holiday_date: string;
          name: string;
          is_mandatory_paid?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          holiday_date?: string;
          name?: string;
          is_mandatory_paid?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
        ];
      };
      payroll_rates: {
        Row: {
          id: string;
          name: string;
          payer: string;
          rate_pct: number;
          effective_from: string;
          effective_to: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          payer: string;
          rate_pct: number;
          effective_from: string;
          effective_to?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          payer?: string;
          rate_pct?: number;
          effective_from?: string;
          effective_to?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
        ];
      };
      payroll_settings: {
        Row: {
          id: string;
          effective_from: string;
          night_start: string;
          night_end: string;
          mixed_to_night_threshold_hours: number;
          daily_limit_diurna_hours: number;
          daily_limit_mixta_hours: number;
          daily_limit_nocturna_hours: number;
          weekly_limit_diurna_hours: number;
          weekly_limit_mixta_hours: number;
          weekly_limit_nocturna_hours: number;
          overtime_multiplier: number;
          holiday_multiplier: number;
          holiday_overtime_multiplier: number;
          rest_day_multiplier: number;
          hourly_rate_basis: string;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          effective_from: string;
          night_start?: string;
          night_end?: string;
          mixed_to_night_threshold_hours?: number;
          daily_limit_diurna_hours?: number;
          daily_limit_mixta_hours?: number;
          daily_limit_nocturna_hours?: number;
          weekly_limit_diurna_hours?: number;
          weekly_limit_mixta_hours?: number;
          weekly_limit_nocturna_hours?: number;
          overtime_multiplier?: number;
          holiday_multiplier?: number;
          holiday_overtime_multiplier?: number;
          rest_day_multiplier?: number;
          hourly_rate_basis?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          effective_from?: string;
          night_start?: string;
          night_end?: string;
          mixed_to_night_threshold_hours?: number;
          daily_limit_diurna_hours?: number;
          daily_limit_mixta_hours?: number;
          daily_limit_nocturna_hours?: number;
          weekly_limit_diurna_hours?: number;
          weekly_limit_mixta_hours?: number;
          weekly_limit_nocturna_hours?: number;
          overtime_multiplier?: number;
          holiday_multiplier?: number;
          holiday_overtime_multiplier?: number;
          rest_day_multiplier?: number;
          hourly_rate_basis?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
        ];
      };
      user_settings: {
        Row: {
          id: string;
          auth_user_id: string;
          time_format: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          auth_user_id: string;
          time_format?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          auth_user_id?: string;
          time_format?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_founder: { Args: never; Returns: boolean };
      accept_quote: {
        Args: { p_quote_id: string; p_scheduled_date: string; p_start_time: string | null; p_amount: number | null };
        Returns: string;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
