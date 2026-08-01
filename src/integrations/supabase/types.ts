export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      accounts: {
        Row: {
          archived: boolean
          balance: number
          color: string
          created_at: string
          icon: string
          id: string
          include_in_total: boolean
          is_favorite: boolean
          name: string
          sort_order: number
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          archived?: boolean
          balance?: number
          color?: string
          created_at?: string
          icon?: string
          id?: string
          include_in_total?: boolean
          is_favorite?: boolean
          name: string
          sort_order?: number
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          archived?: boolean
          balance?: number
          color?: string
          created_at?: string
          icon?: string
          id?: string
          include_in_total?: boolean
          is_favorite?: boolean
          name?: string
          sort_order?: number
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_audit_logs: {
        Row: {
          action: string
          admin_id: string
          created_at: string | null
          details: Json | null
          id: string
          target_user_id: string | null
        }
        Insert: {
          action: string
          admin_id: string
          created_at?: string | null
          details?: Json | null
          id?: string
          target_user_id?: string | null
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          target_user_id?: string | null
        }
        Relationships: []
      }
      automations: {
        Row: {
          action_config: Json
          action_type: string
          created_at: string
          enabled: boolean
          id: string
          last_run_at: string | null
          name: string
          trigger_type: string
          trigger_value: string
          user_id: string
        }
        Insert: {
          action_config?: Json
          action_type?: string
          created_at?: string
          enabled?: boolean
          id?: string
          last_run_at?: string | null
          name: string
          trigger_type?: string
          trigger_value?: string
          user_id: string
        }
        Update: {
          action_config?: Json
          action_type?: string
          created_at?: string
          enabled?: boolean
          id?: string
          last_run_at?: string | null
          name?: string
          trigger_type?: string
          trigger_value?: string
          user_id?: string
        }
        Relationships: []
      }
      budgets: {
        Row: {
          account_id: string | null
          category_id: string | null
          created_at: string
          id: string
          month: number
          planned_amount: number
          user_id: string
          year: number
        }
        Insert: {
          account_id?: string | null
          category_id?: string | null
          created_at?: string
          id?: string
          month: number
          planned_amount?: number
          user_id: string
          year: number
        }
        Update: {
          account_id?: string | null
          category_id?: string | null
          created_at?: string
          id?: string
          month?: number
          planned_amount?: number
          user_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "budgets_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          color: string
          created_at: string
          icon: string
          id: string
          name: string
          parent_id: string | null
          sort_order: number
          type: string
          user_id: string
        }
        Insert: {
          color?: string
          created_at?: string
          icon?: string
          id?: string
          name: string
          parent_id?: string | null
          sort_order?: number
          type?: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          icon?: string
          id?: string
          name?: string
          parent_id?: string | null
          sort_order?: number
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_cards: {
        Row: {
          archived: boolean
          brand: string | null
          card_limit: number
          closing_day: number
          color: string
          created_at: string
          due_day: number
          id: string
          last_digits: string | null
          name: string
          updated_at: string
          used_limit: number
          user_id: string
        }
        Insert: {
          archived?: boolean
          brand?: string | null
          card_limit?: number
          closing_day?: number
          color?: string
          created_at?: string
          due_day?: number
          id?: string
          last_digits?: string | null
          name: string
          updated_at?: string
          used_limit?: number
          user_id: string
        }
        Update: {
          archived?: boolean
          brand?: string | null
          card_limit?: number
          closing_day?: number
          color?: string
          created_at?: string
          due_day?: number
          id?: string
          last_digits?: string | null
          name?: string
          updated_at?: string
          used_limit?: number
          user_id?: string
        }
        Relationships: []
      }
      debts: {
        Row: {
          balance: number
          category: string | null
          color: string | null
          created_at: string
          creditor: string | null
          id: string
          minimum_payment: number
          monthly_rate: number
          name: string
          notes: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          category?: string | null
          color?: string | null
          created_at?: string
          creditor?: string | null
          id?: string
          minimum_payment?: number
          monthly_rate?: number
          name: string
          notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          category?: string | null
          color?: string | null
          created_at?: string
          creditor?: string | null
          id?: string
          minimum_payment?: number
          monthly_rate?: number
          name?: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      event_items: {
        Row: {
          actual: number
          created_at: string
          estimated: number
          event_id: string
          id: string
          name: string
          paid: boolean
          transaction_id: string | null
          user_id: string
        }
        Insert: {
          actual?: number
          created_at?: string
          estimated?: number
          event_id: string
          id?: string
          name: string
          paid?: boolean
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          actual?: number
          created_at?: string
          estimated?: number
          event_id?: string
          id?: string
          name?: string
          paid?: boolean
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          budget: number
          color: string
          created_at: string
          description: string | null
          end_date: string | null
          icon: string
          id: string
          name: string
          start_date: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          budget?: number
          color?: string
          created_at?: string
          description?: string | null
          end_date?: string | null
          icon?: string
          id?: string
          name: string
          start_date?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          budget?: number
          color?: string
          created_at?: string
          description?: string | null
          end_date?: string | null
          icon?: string
          id?: string
          name?: string
          start_date?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      expense_groups: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          id: string
          members: Json
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          members?: Json
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          members?: Json
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      expense_splits: {
        Row: {
          amount: number
          created_at: string
          date: string
          description: string
          group_id: string
          id: string
          paid_by: string
          participants: Json
          settled: boolean
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          date?: string
          description: string
          group_id: string
          id?: string
          paid_by: string
          participants?: Json
          settled?: boolean
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          description?: string
          group_id?: string
          id?: string
          paid_by?: string
          participants?: Json
          settled?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_splits_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "expense_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      family_groups: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      family_members: {
        Row: {
          created_at: string
          email: string
          group_id: string
          id: string
          joined_at: string | null
          role: string
          share_accounts: boolean
          share_transactions: boolean
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          group_id: string
          id?: string
          joined_at?: string | null
          role?: string
          share_accounts?: boolean
          share_transactions?: boolean
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          group_id?: string
          id?: string
          joined_at?: string | null
          role?: string
          share_accounts?: boolean
          share_transactions?: boolean
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "family_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_journal: {
        Row: {
          content: string
          created_at: string
          date: string
          id: string
          linked_category_id: string | null
          linked_transaction_id: string | null
          mood: string
          tags: string[]
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string
          created_at?: string
          date?: string
          id?: string
          linked_category_id?: string | null
          linked_transaction_id?: string | null
          mood?: string
          tags?: string[]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          date?: string
          id?: string
          linked_category_id?: string | null
          linked_transaction_id?: string | null
          mood?: string
          tags?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      goals: {
        Row: {
          auto_amount: number | null
          color: string
          created_at: string
          current_amount: number
          deadline: string | null
          icon: string
          id: string
          linked_account_id: string | null
          name: string
          target_amount: number
          updated_at: string
          user_id: string
        }
        Insert: {
          auto_amount?: number | null
          color?: string
          created_at?: string
          current_amount?: number
          deadline?: string | null
          icon?: string
          id?: string
          linked_account_id?: string | null
          name: string
          target_amount?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_amount?: number | null
          color?: string
          created_at?: string
          current_amount?: number
          deadline?: string | null
          icon?: string
          id?: string
          linked_account_id?: string | null
          name?: string
          target_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goals_linked_account_id_fkey"
            columns: ["linked_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      habit_goals: {
        Row: {
          category_id: string | null
          created_at: string
          current_score: number
          id: string
          name: string
          streak_weeks: number
          user_id: string
          weekly_limit: number
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          current_score?: number
          id?: string
          name: string
          streak_weeks?: number
          user_id: string
          weekly_limit?: number
        }
        Update: {
          category_id?: string | null
          created_at?: string
          current_score?: number
          id?: string
          name?: string
          streak_weeks?: number
          user_id?: string
          weekly_limit?: number
        }
        Relationships: [
          {
            foreignKeyName: "habit_goals_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      investments: {
        Row: {
          color: string
          created_at: string
          current_amount: number
          icon: string
          id: string
          invested_amount: number
          maturity_date: string | null
          monthly_rate: number
          name: string
          notes: string | null
          purchase_date: string | null
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          color?: string
          created_at?: string
          current_amount?: number
          icon?: string
          id?: string
          invested_amount?: number
          maturity_date?: string | null
          monthly_rate?: number
          name: string
          notes?: string | null
          purchase_date?: string | null
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          current_amount?: number
          icon?: string
          id?: string
          invested_amount?: number
          maturity_date?: string | null
          monthly_rate?: number
          name?: string
          notes?: string | null
          purchase_date?: string | null
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      invoice_payments: {
        Row: {
          account_id: string
          amount: number
          card_id: string
          created_at: string
          date: string
          id: string
          month: number
          user_id: string
          year: number
        }
        Insert: {
          account_id: string
          amount: number
          card_id: string
          created_at?: string
          date?: string
          id?: string
          month: number
          user_id: string
          year: number
        }
        Update: {
          account_id?: string
          amount?: number
          card_id?: string
          created_at?: string
          date?: string
          id?: string
          month?: number
          user_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_payments_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_payments_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "credit_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      liabilities: {
        Row: {
          amount: number
          category: string | null
          color: string | null
          created_at: string
          due_date: string | null
          id: string
          name: string
          notes: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          category?: string | null
          color?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          name: string
          notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string | null
          color?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          name?: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mcp_action_log: {
        Row: {
          agent_mode: string | null
          api_key_id: string | null
          arguments: Json
          created_at: string
          duration_ms: number | null
          error_message: string | null
          id: string
          ip_address: string | null
          result: Json | null
          success: boolean
          thought_trace: string | null
          tool_name: string
          user_id: string
        }
        Insert: {
          agent_mode?: string | null
          api_key_id?: string | null
          arguments?: Json
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          ip_address?: string | null
          result?: Json | null
          success?: boolean
          thought_trace?: string | null
          tool_name: string
          user_id: string
        }
        Update: {
          agent_mode?: string | null
          api_key_id?: string | null
          arguments?: Json
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          ip_address?: string | null
          result?: Json | null
          success?: boolean
          thought_trace?: string | null
          tool_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mcp_action_log_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "mcp_api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      mcp_agent_memory: {
        Row: {
          created_at: string
          id: string
          importance: number | null
          key_name: string
          updated_at: string
          user_id: string
          value: Json
        }
        Insert: {
          created_at?: string
          id?: string
          importance?: number | null
          key_name: string
          updated_at?: string
          user_id: string
          value: Json
        }
        Update: {
          created_at?: string
          id?: string
          importance?: number | null
          key_name?: string
          updated_at?: string
          user_id?: string
          value?: Json
        }
        Relationships: []
      }
      mcp_api_keys: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          revoked: boolean
          scopes: string[]
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          revoked?: boolean
          scopes?: string[]
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          revoked?: boolean
          scopes?: string[]
          user_id?: string
        }
        Relationships: []
      }
      mcp_oauth_codes: {
        Row: {
          access_token: string
          client_id: string
          code: string
          code_challenge: string
          created_at: string
          expires_at: string
          id: string
          redirect_uri: string
          refresh_token: string | null
          scopes: string[]
        }
        Insert: {
          access_token: string
          client_id?: string
          code: string
          code_challenge: string
          created_at?: string
          expires_at?: string
          id?: string
          redirect_uri: string
          refresh_token?: string | null
          scopes?: string[]
        }
        Update: {
          access_token?: string
          client_id?: string
          code?: string
          code_challenge?: string
          created_at?: string
          expires_at?: string
          id?: string
          redirect_uri?: string
          refresh_token?: string | null
          scopes?: string[]
        }
        Relationships: []
      }
      mcp_oauth_sessions: {
        Row: {
          client_id: string
          created_at: string
          expires_at: string
          id: string
          revoked: boolean
          scopes: string[]
          token_hash: string
          user_id: string
        }
        Insert: {
          client_id: string
          created_at?: string
          expires_at: string
          id?: string
          revoked?: boolean
          scopes?: string[]
          token_hash: string
          user_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          revoked?: boolean
          scopes?: string[]
          token_hash?: string
          user_id?: string
        }
        Relationships: []
      }
      mcp_pending_approvals: {
        Row: {
          api_key_id: string | null
          arguments: Json
          created_at: string
          expires_at: string
          id: string
          resolved_at: string | null
          result: Json | null
          risk_level: string
          risk_reason: string
          status: string
          tool_name: string
          user_id: string
        }
        Insert: {
          api_key_id?: string | null
          arguments?: Json
          created_at?: string
          expires_at?: string
          id?: string
          resolved_at?: string | null
          result?: Json | null
          risk_level?: string
          risk_reason: string
          status?: string
          tool_name: string
          user_id: string
        }
        Update: {
          api_key_id?: string | null
          arguments?: Json
          created_at?: string
          expires_at?: string
          id?: string
          resolved_at?: string | null
          result?: Json | null
          risk_level?: string
          risk_reason?: string
          status?: string
          tool_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mcp_pending_approvals_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "mcp_api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      month_closeouts: {
        Row: {
          balance_adjustment: number
          created_at: string
          id: string
          month: number
          notes: string | null
          paid_count: number
          pending_count: number
          score: number
          user_id: string
          year: number
        }
        Insert: {
          balance_adjustment?: number
          created_at?: string
          id?: string
          month: number
          notes?: string | null
          paid_count?: number
          pending_count?: number
          score?: number
          user_id: string
          year: number
        }
        Update: {
          balance_adjustment?: number
          created_at?: string
          id?: string
          month?: number
          notes?: string | null
          paid_count?: number
          pending_count?: number
          score?: number
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      monthly_digests: {
        Row: {
          created_at: string
          data: Json
          id: string
          month: number
          user_id: string
          year: number
        }
        Insert: {
          created_at?: string
          data?: Json
          id?: string
          month: number
          user_id: string
          year: number
        }
        Update: {
          created_at?: string
          data?: Json
          id?: string
          month?: number
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      net_worth_snapshots: {
        Row: {
          assets: number
          created_at: string
          date: string
          id: string
          liabilities: number
          net_worth: number
          user_id: string
        }
        Insert: {
          assets?: number
          created_at?: string
          date?: string
          id?: string
          liabilities?: number
          net_worth?: number
          user_id: string
        }
        Update: {
          assets?: number
          created_at?: string
          date?: string
          id?: string
          liabilities?: number
          net_worth?: number
          user_id?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string | null
          updated_by: string | null
          value: Json
        }
        Insert: {
          description?: string | null
          key: string
          updated_at?: string | null
          updated_by?: string | null
          value: Json
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string | null
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          compact_mode: boolean
          created_at: string
          currency: string
          date_format: string
          first_day_of_week: number
          full_name: string | null
          hide_values: boolean
          id: string
          language: string
          monthly_report_enabled: boolean | null
          timezone: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          compact_mode?: boolean
          created_at?: string
          currency?: string
          date_format?: string
          first_day_of_week?: number
          full_name?: string | null
          hide_values?: boolean
          id: string
          language?: string
          monthly_report_enabled?: boolean | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          compact_mode?: boolean
          created_at?: string
          currency?: string
          date_format?: string
          first_day_of_week?: number
          full_name?: string | null
          hide_values?: boolean
          id?: string
          language?: string
          monthly_report_enabled?: boolean | null
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      purchase_plans: {
        Row: {
          category: string
          color: string
          created_at: string
          icon: string
          id: string
          linked_reserve_id: string | null
          name: string
          notes: string | null
          saved_amount: number
          target_date: string | null
          total_amount: number
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          color?: string
          created_at?: string
          icon?: string
          id?: string
          linked_reserve_id?: string | null
          name: string
          notes?: string | null
          saved_amount?: number
          target_date?: string | null
          total_amount?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          color?: string
          created_at?: string
          icon?: string
          id?: string
          linked_reserve_id?: string | null
          name?: string
          notes?: string | null
          saved_amount?: number
          target_date?: string | null
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reconciliation_sessions: {
        Row: {
          account_id: string
          app_balance: number
          bank_balance: number
          created_at: string
          difference: number
          id: string
          notes: string | null
          period_end: string
          period_start: string
          status: string
          user_id: string
        }
        Insert: {
          account_id: string
          app_balance?: number
          bank_balance?: number
          created_at?: string
          difference?: number
          id?: string
          notes?: string | null
          period_end: string
          period_start: string
          status?: string
          user_id: string
        }
        Update: {
          account_id?: string
          app_balance?: number
          bank_balance?: number
          created_at?: string
          difference?: number
          id?: string
          notes?: string | null
          period_end?: string
          period_start?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      reserve_rules: {
        Row: {
          condition_type: string | null
          condition_value: number | null
          created_at: string
          fixed_amount: number | null
          id: string
          name: string
          percentage: number | null
          priority: number
          reserve_id: string
          rule_type: string
          user_id: string
        }
        Insert: {
          condition_type?: string | null
          condition_value?: number | null
          created_at?: string
          fixed_amount?: number | null
          id?: string
          name: string
          percentage?: number | null
          priority?: number
          reserve_id: string
          rule_type?: string
          user_id: string
        }
        Update: {
          condition_type?: string | null
          condition_value?: number | null
          created_at?: string
          fixed_amount?: number | null
          id?: string
          name?: string
          percentage?: number | null
          priority?: number
          reserve_id?: string
          rule_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reserve_rules_reserve_id_fkey"
            columns: ["reserve_id"]
            isOneToOne: false
            referencedRelation: "reserves"
            referencedColumns: ["id"]
          },
        ]
      }
      reserve_transactions: {
        Row: {
          amount: number
          created_at: string
          date: string
          description: string | null
          id: string
          reserve_id: string
          transaction_id: string | null
          type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          date?: string
          description?: string | null
          id?: string
          reserve_id: string
          transaction_id?: string | null
          type?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          description?: string | null
          id?: string
          reserve_id?: string
          transaction_id?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reserve_transactions_reserve_id_fkey"
            columns: ["reserve_id"]
            isOneToOne: false
            referencedRelation: "reserves"
            referencedColumns: ["id"]
          },
        ]
      }
      reserves: {
        Row: {
          color: string
          created_at: string
          current_amount: number
          description: string | null
          icon: string
          id: string
          name: string
          target_amount: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          color?: string
          created_at?: string
          current_amount?: number
          description?: string | null
          icon?: string
          id?: string
          name: string
          target_amount?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          current_amount?: number
          description?: string | null
          icon?: string
          id?: string
          name?: string
          target_amount?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shared_reports: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          month: number
          show_amounts: boolean
          show_categories: boolean
          token: string
          user_id: string
          year: number
        }
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          month: number
          show_amounts?: boolean
          show_categories?: boolean
          token?: string
          user_id: string
          year: number
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          month?: number
          show_amounts?: boolean
          show_categories?: boolean
          token?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      smart_alerts: {
        Row: {
          config: Json
          created_at: string
          enabled: boolean
          id: string
          last_triggered_at: string | null
          name: string
          type: string
          user_id: string
        }
        Insert: {
          config?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          last_triggered_at?: string | null
          name: string
          type?: string
          user_id: string
        }
        Update: {
          config?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          last_triggered_at?: string | null
          name?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          active: boolean
          amount: number
          category_id: string | null
          color: string | null
          created_at: string
          frequency: string
          icon: string | null
          id: string
          name: string
          next_billing_date: string | null
          notes: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          amount?: number
          category_id?: string | null
          color?: string | null
          created_at?: string
          frequency?: string
          icon?: string | null
          id?: string
          name: string
          next_billing_date?: string | null
          notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          amount?: number
          category_id?: string | null
          color?: string | null
          created_at?: string
          frequency?: string
          icon?: string | null
          id?: string
          name?: string
          next_billing_date?: string | null
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      transaction_rules: {
        Row: {
          assign_category_id: string | null
          assign_tags: string[] | null
          created_at: string
          id: string
          match_description: string
          user_id: string
        }
        Insert: {
          assign_category_id?: string | null
          assign_tags?: string[] | null
          created_at?: string
          id?: string
          match_description: string
          user_id: string
        }
        Update: {
          assign_category_id?: string | null
          assign_tags?: string[] | null
          created_at?: string
          id?: string
          match_description?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transaction_rules_assign_category_id_fkey"
            columns: ["assign_category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          account_id: string | null
          amount: number
          card_id: string | null
          category_id: string | null
          created_at: string
          current_installment: number | null
          date: string
          description: string
          exclude_from_reports: boolean
          id: string
          installment_group_id: string | null
          is_recurring: boolean
          merchant: string | null
          notes: string | null
          paid: boolean
          receipt_url: string | null
          recurrence_end: string | null
          recurrence_type: string | null
          tags: string[] | null
          total_installments: number | null
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          account_id?: string | null
          amount: number
          card_id?: string | null
          category_id?: string | null
          created_at?: string
          current_installment?: number | null
          date?: string
          description: string
          exclude_from_reports?: boolean
          id?: string
          installment_group_id?: string | null
          is_recurring?: boolean
          merchant?: string | null
          notes?: string | null
          paid?: boolean
          receipt_url?: string | null
          recurrence_end?: string | null
          recurrence_type?: string | null
          tags?: string[] | null
          total_installments?: number | null
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          card_id?: string | null
          category_id?: string | null
          created_at?: string
          current_installment?: number | null
          date?: string
          description?: string
          exclude_from_reports?: boolean
          id?: string
          installment_group_id?: string | null
          is_recurring?: boolean
          merchant?: string | null
          notes?: string | null
          paid?: boolean
          receipt_url?: string | null
          recurrence_end?: string | null
          recurrence_type?: string | null
          tags?: string[] | null
          total_installments?: number | null
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "credit_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vault_items: {
        Row: {
          category: string
          created_at: string
          fields: Json
          id: string
          notes: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          fields?: Json
          id?: string
          notes?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          fields?: Json
          id?: string
          notes?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      warranties: {
        Row: {
          amount: number
          color: string
          created_at: string
          expiry_date: string
          id: string
          linked_vault_id: string | null
          name: string
          notes: string | null
          provider: string | null
          purchase_date: string | null
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          color?: string
          created_at?: string
          expiry_date: string
          id?: string
          linked_vault_id?: string | null
          name: string
          notes?: string | null
          provider?: string | null
          purchase_date?: string | null
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          color?: string
          created_at?: string
          expiry_date?: string
          id?: string
          linked_vault_id?: string | null
          name?: string
          notes?: string | null
          provider?: string | null
          purchase_date?: string | null
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      watchlists: {
        Row: {
          category_id: string
          created_at: string
          id: string
          target: number
          user_id: string
        }
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          target?: number
          user_id: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          target?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "watchlists_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_category_comparison: {
        Args: {
          p_month: number
          p_user_id: string
          p_year: number
        }
        Returns: Json
      }
      get_dashboard_summary: {
        Args: {
          p_month: number
          p_user_id: string
          p_year: number
        }
        Returns: Json
      }
      get_money_flow: {
        Args: {
          p_month: number
          p_user_id: string
          p_year: number
        }
        Returns: Json
      }
      get_platform_metrics: { Args: never; Returns: Json }
      get_user_stats: {
        Args: never
        Returns: {
          account_count: number
          created_at: string
          email: string
          full_name: string
          last_activity: string
          transaction_count: number
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
