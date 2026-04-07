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
      audit_logs: {
        Row: {
          action: string
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          meta_json: Json | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          meta_json?: Json | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          meta_json?: Json | null
          user_id?: string | null
        }
        Relationships: []
      }
      checklist_items: {
        Row: {
          checklist_id: string
          comment: string | null
          created_at: string | null
          id: string
          label: string
          order_index: number
          status: string
        }
        Insert: {
          checklist_id: string
          comment?: string | null
          created_at?: string | null
          id?: string
          label: string
          order_index?: number
          status?: string
        }
        Update: {
          checklist_id?: string
          comment?: string | null
          created_at?: string | null
          id?: string
          label?: string
          order_index?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_items_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "checklists"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_photos: {
        Row: {
          caption: string | null
          checklist_id: string
          created_at: string | null
          id: string
          url: string
        }
        Insert: {
          caption?: string | null
          checklist_id: string
          created_at?: string | null
          id?: string
          url: string
        }
        Update: {
          caption?: string | null
          checklist_id?: string
          created_at?: string | null
          id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_photos_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "checklists"
            referencedColumns: ["id"]
          },
        ]
      }
      checklists: {
        Row: {
          checklist_template_version: string | null
          completed: boolean | null
          created_at: string | null
          id: string
          notes: string | null
          service_order_id: string
          type: string
          updated_at: string | null
        }
        Insert: {
          checklist_template_version?: string | null
          completed?: boolean | null
          created_at?: string | null
          id?: string
          notes?: string | null
          service_order_id: string
          type: string
          updated_at?: string | null
        }
        Update: {
          checklist_template_version?: string | null
          completed?: boolean | null
          created_at?: string | null
          id?: string
          notes?: string | null
          service_order_id?: string
          type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "checklists_service_order_id_fkey"
            columns: ["service_order_id"]
            isOneToOne: false
            referencedRelation: "service_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          bairro: string | null
          cep: string
          cidade: string | null
          cpf: string
          created_at: string | null
          email: string | null
          estado: string | null
          id: string
          nome_completo: string
          numero: string | null
          rua: string | null
          telefone: string
          updated_at: string | null
        }
        Insert: {
          bairro?: string | null
          cep: string
          cidade?: string | null
          cpf: string
          created_at?: string | null
          email?: string | null
          estado?: string | null
          id?: string
          nome_completo: string
          numero?: string | null
          rua?: string | null
          telefone: string
          updated_at?: string | null
        }
        Update: {
          bairro?: string | null
          cep?: string
          cidade?: string | null
          cpf?: string
          created_at?: string | null
          email?: string | null
          estado?: string | null
          id?: string
          nome_completo?: string
          numero?: string | null
          rua?: string | null
          telefone?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      invoices: {
        Row: {
          access_key: string | null
          created_at: string | null
          danfe_pdf_url: string | null
          id: string
          invoice_number: number
          issued_at: string | null
          payload_json: Json | null
          provider: string | null
          response_json: Json | null
          series: string | null
          service_order_id: string
          status: string
          updated_at: string | null
        }
        Insert: {
          access_key?: string | null
          created_at?: string | null
          danfe_pdf_url?: string | null
          id?: string
          invoice_number?: number
          issued_at?: string | null
          payload_json?: Json | null
          provider?: string | null
          response_json?: Json | null
          series?: string | null
          service_order_id: string
          status?: string
          updated_at?: string | null
        }
        Update: {
          access_key?: string | null
          created_at?: string | null
          danfe_pdf_url?: string | null
          id?: string
          invoice_number?: number
          issued_at?: string | null
          payload_json?: Json | null
          provider?: string | null
          response_json?: Json | null
          series?: string | null
          service_order_id?: string
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_service_order_id_fkey"
            columns: ["service_order_id"]
            isOneToOne: false
            referencedRelation: "service_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      mechanics: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      monthly_balances: {
        Row: {
          average_ticket: number
          closed_at: string | null
          closed_by_user_id: string | null
          created_at: string | null
          gross_revenue: number
          id: string
          invoices_issued: number
          reference_month: string
          snapshot_json: Json | null
          total_card: number
          total_delivered_orders: number
          total_pending: number
          total_pix: number
          total_received: number
          updated_at: string | null
        }
        Insert: {
          average_ticket?: number
          closed_at?: string | null
          closed_by_user_id?: string | null
          created_at?: string | null
          gross_revenue?: number
          id?: string
          invoices_issued?: number
          reference_month: string
          snapshot_json?: Json | null
          total_card?: number
          total_delivered_orders?: number
          total_pending?: number
          total_pix?: number
          total_received?: number
          updated_at?: string | null
        }
        Update: {
          average_ticket?: number
          closed_at?: string | null
          closed_by_user_id?: string | null
          created_at?: string | null
          gross_revenue?: number
          id?: string
          invoices_issued?: number
          reference_month?: string
          snapshot_json?: Json | null
          total_card?: number
          total_delivered_orders?: number
          total_pending?: number
          total_pix?: number
          total_received?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string | null
          id: string
          name: string
          role: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id: string
          name: string
          role?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          role?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      service_order_items: {
        Row: {
          created_at: string | null
          descricao: string
          id: string
          quantidade: number
          service_order_id: string
          total_item: number | null
          valor_unitario: number
        }
        Insert: {
          created_at?: string | null
          descricao: string
          id?: string
          quantidade?: number
          service_order_id: string
          total_item?: number | null
          valor_unitario?: number
        }
        Update: {
          created_at?: string | null
          descricao?: string
          id?: string
          quantidade?: number
          service_order_id?: string
          total_item?: number | null
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "service_order_items_service_order_id_fkey"
            columns: ["service_order_id"]
            isOneToOne: false
            referencedRelation: "service_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      service_order_mechanics: {
        Row: {
          created_at: string
          id: string
          mechanic_id: string
          service_order_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          mechanic_id: string
          service_order_id: string
        }
        Update: {
          created_at?: string
          id?: string
          mechanic_id?: string
          service_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_order_mechanics_mechanic_id_fkey"
            columns: ["mechanic_id"]
            isOneToOne: false
            referencedRelation: "mechanics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_order_mechanics_service_order_id_fkey"
            columns: ["service_order_id"]
            isOneToOne: false
            referencedRelation: "service_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      service_order_payments: {
        Row: {
          amount: number
          card_brand: string | null
          created_at: string | null
          id: string
          installments: number | null
          method: string
          notes: string | null
          paid_at: string | null
          pix_reference: string | null
          service_order_id: string
          status: string
          updated_at: string | null
        }
        Insert: {
          amount: number
          card_brand?: string | null
          created_at?: string | null
          id?: string
          installments?: number | null
          method: string
          notes?: string | null
          paid_at?: string | null
          pix_reference?: string | null
          service_order_id: string
          status?: string
          updated_at?: string | null
        }
        Update: {
          amount?: number
          card_brand?: string | null
          created_at?: string | null
          id?: string
          installments?: number | null
          method?: string
          notes?: string | null
          paid_at?: string | null
          pix_reference?: string | null
          service_order_id?: string
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_order_payments_service_order_id_fkey"
            columns: ["service_order_id"]
            isOneToOne: true
            referencedRelation: "service_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      service_orders: {
        Row: {
          client_id: string
          created_at: string | null
          id: string
          mao_de_obra_valor: number | null
          observacoes: string | null
          os_number: string
          reclamacao_cliente: string
          status: string
          total_geral: number | null
          total_pecas: number | null
          updated_at: string | null
          vehicle_id: string | null
        }
        Insert: {
          client_id: string
          created_at?: string | null
          id?: string
          mao_de_obra_valor?: number | null
          observacoes?: string | null
          os_number?: string
          reclamacao_cliente: string
          status?: string
          total_geral?: number | null
          total_pecas?: number | null
          updated_at?: string | null
          vehicle_id?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string | null
          id?: string
          mao_de_obra_valor?: number | null
          observacoes?: string | null
          os_number?: string
          reclamacao_cliente?: string
          status?: string
          total_geral?: number | null
          total_pecas?: number | null
          updated_at?: string | null
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_orders_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicles: {
        Row: {
          ano: string | null
          client_id: string
          cor: string | null
          created_at: string | null
          id: string
          km_atual: number | null
          marca: string | null
          modelo: string | null
          placa: string
          updated_at: string | null
        }
        Insert: {
          ano?: string | null
          client_id: string
          cor?: string | null
          created_at?: string | null
          id?: string
          km_atual?: number | null
          marca?: string | null
          modelo?: string | null
          placa: string
          updated_at?: string | null
        }
        Update: {
          ano?: string | null
          client_id?: string
          cor?: string | null
          created_at?: string | null
          id?: string
          km_atual?: number | null
          marca?: string | null
          modelo?: string | null
          placa?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_os_number: { Args: never; Returns: string }
      is_admin: { Args: never; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
