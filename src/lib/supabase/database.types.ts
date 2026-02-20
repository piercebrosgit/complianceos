export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      app_admins: {
        Row: {
          id: string;
          user_id: string;
          scopes: string[];
          granted_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          scopes?: string[];
          granted_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          scopes?: string[];
          granted_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "app_admins_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          tier: "free" | "pro" | "enterprise";
          daily_token_limit: number;
          settings: Json;
          industry: string | null;
          country: string | null;
          employee_count: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          tier?: "free" | "pro" | "enterprise";
          daily_token_limit?: number;
          settings?: Json;
          industry?: string | null;
          country?: string | null;
          employee_count?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          tier?: "free" | "pro" | "enterprise";
          daily_token_limit?: number;
          settings?: Json;
          industry?: string | null;
          country?: string | null;
          employee_count?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          display_name: string;
          avatar_url: string | null;
          email: string | null;
          job_title: string | null;
          phone_number: string | null;
          location: string | null;
          bio: string | null;
          department_id: string | null;
          role: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          avatar_url?: string | null;
          email?: string | null;
          job_title?: string | null;
          phone_number?: string | null;
          location?: string | null;
          bio?: string | null;
          department_id?: string | null;
          role?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          avatar_url?: string | null;
          email?: string | null;
          job_title?: string | null;
          phone_number?: string | null;
          location?: string | null;
          bio?: string | null;
          department_id?: string | null;
          role?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      org_members: {
        Row: {
          id: string;
          org_id: string;
          user_id: string;
          role: "owner" | "admin" | "editor" | "viewer";
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          user_id: string;
          role?: "owner" | "admin" | "editor" | "viewer";
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          user_id?: string;
          role?: "owner" | "admin" | "editor" | "viewer";
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "org_members_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "org_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_settings: {
        Row: {
          id: string;
          user_id: string;
          org_id: string;
          gemini_api_key_encrypted: string | null;
          tavily_api_key_encrypted: string | null;
          theme: "light" | "dark" | "system";
          density: "comfortable" | "compact";
          preferences: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          org_id: string;
          gemini_api_key_encrypted?: string | null;
          tavily_api_key_encrypted?: string | null;
          theme?: "light" | "dark" | "system";
          density?: "comfortable" | "compact";
          preferences?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          org_id?: string;
          gemini_api_key_encrypted?: string | null;
          tavily_api_key_encrypted?: string | null;
          theme?: "light" | "dark" | "system";
          density?: "comfortable" | "compact";
          preferences?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_settings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_settings_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      projects: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          description: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          description?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          name?: string;
          description?: string | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "projects_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projects_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      document_folders: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          parent_id: string | null;
          category: string;
          color: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          parent_id?: string | null;
          category?: string;
          color?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          name?: string;
          parent_id?: string | null;
          category?: string;
          color?: string | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "document_folders_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "document_folders_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "document_folders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "document_folders_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      documents: {
        Row: {
          id: string;
          org_id: string;
          project_id: string | null;
          title: string;
          doc_type: string;
          description: string | null;
          global_prompt: string | null;
          template_id: string | null;
          created_by: string;
          status: "draft" | "generating" | "review" | "complete";
          origin: "created" | "uploaded";
          categories: string[];
          sub_category: string | null;
          folder_id: string | null;
          sensitivity: "public" | "internal" | "confidential" | "restricted";
          retention_date: string | null;
          reference_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          project_id?: string | null;
          title: string;
          doc_type: string;
          description?: string | null;
          global_prompt?: string | null;
          template_id?: string | null;
          created_by: string;
          status?: "draft" | "generating" | "review" | "complete";
          origin?: "created" | "uploaded";
          categories?: string[];
          sub_category?: string | null;
          folder_id?: string | null;
          sensitivity?: "public" | "internal" | "confidential" | "restricted";
          retention_date?: string | null;
          reference_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          project_id?: string | null;
          title?: string;
          doc_type?: string;
          description?: string | null;
          global_prompt?: string | null;
          template_id?: string | null;
          created_by?: string;
          status?: "draft" | "generating" | "review" | "complete";
          origin?: "created" | "uploaded";
          categories?: string[];
          sub_category?: string | null;
          folder_id?: string | null;
          sensitivity?: "public" | "internal" | "confidential" | "restricted";
          retention_date?: string | null;
          reference_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "documents_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "documents_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "documents_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "templates";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "documents_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "documents_folder_id_fkey";
            columns: ["folder_id"];
            isOneToOne: false;
            referencedRelation: "document_folders";
            referencedColumns: ["id"];
          },
        ];
      };
      document_sections: {
        Row: {
          id: string;
          document_id: string;
          org_id: string;
          parent_section_id: string | null;
          chapter_id: string | null;
          title: string;
          depth: number;
          order_index: number;
          contract: Json;
          skeleton: Json;
          active_version_id: string | null;
          pending_version_id: string | null;
          runtime_status:
            | "planned"
            | "queued"
            | "running"
            | "drafted"
            | "validated"
            | "failed";
          dependency_status: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          document_id: string;
          org_id: string;
          parent_section_id?: string | null;
          chapter_id?: string | null;
          title: string;
          depth?: number;
          order_index: number;
          contract?: Json;
          skeleton?: Json;
          active_version_id?: string | null;
          pending_version_id?: string | null;
          runtime_status?:
            | "planned"
            | "queued"
            | "running"
            | "drafted"
            | "validated"
            | "failed";
          dependency_status?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          document_id?: string;
          org_id?: string;
          parent_section_id?: string | null;
          chapter_id?: string | null;
          title?: string;
          depth?: number;
          order_index?: number;
          contract?: Json;
          skeleton?: Json;
          active_version_id?: string | null;
          pending_version_id?: string | null;
          runtime_status?:
            | "planned"
            | "queued"
            | "running"
            | "drafted"
            | "validated"
            | "failed";
          dependency_status?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "document_sections_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "document_sections_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "document_sections_parent_section_id_fkey";
            columns: ["parent_section_id"];
            isOneToOne: false;
            referencedRelation: "document_sections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "document_sections_chapter_id_fkey";
            columns: ["chapter_id"];
            isOneToOne: false;
            referencedRelation: "document_sections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_active_version";
            columns: ["active_version_id"];
            isOneToOne: false;
            referencedRelation: "section_versions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_pending_version";
            columns: ["pending_version_id"];
            isOneToOne: false;
            referencedRelation: "section_versions";
            referencedColumns: ["id"];
          },
        ];
      };
      section_versions: {
        Row: {
          id: string;
          section_id: string;
          document_id: string;
          org_id: string;
          content: string;
          content_html: string | null;
          edit_source: "ai" | "manual" | "import";
          job_step_id: string | null;
          cited_source_chunk_ids: string[];
          cited_tokens: string[];
          context_used: Json;
          superseded: boolean;
          version_number: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          section_id: string;
          document_id: string;
          org_id: string;
          content: string;
          content_html?: string | null;
          edit_source: "ai" | "manual" | "import";
          job_step_id?: string | null;
          cited_source_chunk_ids?: string[];
          cited_tokens?: string[];
          context_used?: Json;
          superseded?: boolean;
          version_number: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          section_id?: string;
          document_id?: string;
          org_id?: string;
          content?: string;
          content_html?: string | null;
          edit_source?: "ai" | "manual" | "import";
          job_step_id?: string | null;
          cited_source_chunk_ids?: string[];
          cited_tokens?: string[];
          context_used?: Json;
          superseded?: boolean;
          version_number?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "section_versions_section_id_fkey";
            columns: ["section_id"];
            isOneToOne: false;
            referencedRelation: "document_sections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "section_versions_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "section_versions_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "section_versions_job_step_id_fkey";
            columns: ["job_step_id"];
            isOneToOne: false;
            referencedRelation: "job_steps";
            referencedColumns: ["id"];
          },
        ];
      };
      document_versions: {
        Row: {
          id: string;
          document_id: string;
          org_id: string;
          version_label: string;
          storage_path: string;
          section_version_map: Json;
          created_by: string;
          published_at: string | null;
          published_by: string | null;
          change_summary: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          document_id: string;
          org_id: string;
          version_label: string;
          storage_path: string;
          section_version_map?: Json;
          created_by: string;
          published_at?: string | null;
          published_by?: string | null;
          change_summary?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          document_id?: string;
          org_id?: string;
          version_label?: string;
          storage_path?: string;
          section_version_map?: Json;
          created_by?: string;
          published_at?: string | null;
          published_by?: string | null;
          change_summary?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "document_versions_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "document_versions_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "document_versions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      document_facts: {
        Row: {
          id: string;
          document_id: string;
          org_id: string;
          key: string;
          value: string;
          data_type: string;
          confidence: number;
          expose_value_to_model: boolean;
          source: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          document_id: string;
          org_id: string;
          key: string;
          value: string;
          data_type: string;
          confidence?: number;
          expose_value_to_model?: boolean;
          source?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          document_id?: string;
          org_id?: string;
          key?: string;
          value?: string;
          data_type?: string;
          confidence?: number;
          expose_value_to_model?: boolean;
          source?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "document_facts_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "document_facts_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      document_state_objects: {
        Row: {
          id: string;
          document_id: string;
          org_id: string;
          glossary: Json;
          entities: Json;
          cross_references: Json;
          style_profile: Json;
          chapter_intent_cards: Json;
          chapter_summaries: Json;
          topics_covered: Json;
          fact_usage: Json;
          fact_assignments: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          document_id: string;
          org_id: string;
          glossary?: Json;
          entities?: Json;
          cross_references?: Json;
          style_profile?: Json;
          chapter_intent_cards?: Json;
          chapter_summaries?: Json;
          topics_covered?: Json;
          fact_usage?: Json;
          fact_assignments?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          document_id?: string;
          org_id?: string;
          glossary?: Json;
          entities?: Json;
          cross_references?: Json;
          style_profile?: Json;
          chapter_intent_cards?: Json;
          chapter_summaries?: Json;
          topics_covered?: Json;
          fact_usage?: Json;
          fact_assignments?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "document_state_objects_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: true;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "document_state_objects_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      source_documents: {
        Row: {
          id: string;
          org_id: string;
          project_id: string | null;
          document_id: string | null;
          file_name: string;
          file_type: string;
          file_size_bytes: number;
          storage_path: string;
          source_short_id: string;
          summary: string | null;
          chunker_config: Json;
          status: "uploading" | "processing" | "ready" | "error";
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          project_id?: string | null;
          document_id?: string | null;
          file_name: string;
          file_type: string;
          file_size_bytes: number;
          storage_path: string;
          source_short_id: string;
          summary?: string | null;
          chunker_config?: Json;
          status?: "uploading" | "processing" | "ready" | "error";
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          project_id?: string | null;
          document_id?: string | null;
          file_name?: string;
          file_type?: string;
          file_size_bytes?: number;
          storage_path?: string;
          source_short_id?: string;
          summary?: string | null;
          chunker_config?: Json;
          status?: "uploading" | "processing" | "ready" | "error";
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "source_documents_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "source_documents_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "source_documents_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
        ];
      };
      source_chunks: {
        Row: {
          id: string;
          source_document_id: string;
          org_id: string;
          project_id: string | null;
          chunk_index: number;
          content: string;
          content_sha256: string;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          source_document_id: string;
          org_id: string;
          project_id?: string | null;
          chunk_index: number;
          content: string;
          content_sha256: string;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          source_document_id?: string;
          org_id?: string;
          project_id?: string | null;
          chunk_index?: number;
          content?: string;
          content_sha256?: string;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "source_chunks_source_document_id_fkey";
            columns: ["source_document_id"];
            isOneToOne: false;
            referencedRelation: "source_documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "source_chunks_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "source_chunks_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      templates: {
        Row: {
          id: string;
          org_id: string | null;
          name: string;
          description: string | null;
          doc_type: string;
          extraction_mode: string;
          style_profile: Json;
          source_document_id: string | null;
          is_system: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id?: string | null;
          name: string;
          description?: string | null;
          doc_type: string;
          extraction_mode: string;
          style_profile?: Json;
          source_document_id?: string | null;
          is_system?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string | null;
          name?: string;
          description?: string | null;
          doc_type?: string;
          extraction_mode?: string;
          style_profile?: Json;
          source_document_id?: string | null;
          is_system?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "templates_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "templates_source_document_id_fkey";
            columns: ["source_document_id"];
            isOneToOne: false;
            referencedRelation: "source_documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "templates_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      template_sections: {
        Row: {
          id: string;
          template_id: string;
          parent_section_id: string | null;
          title: string;
          depth: number;
          order_index: number;
          contract: Json;
          skeleton: Json;
          is_optional: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          template_id: string;
          parent_section_id?: string | null;
          title: string;
          depth?: number;
          order_index: number;
          contract?: Json;
          skeleton?: Json;
          is_optional?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          template_id?: string;
          parent_section_id?: string | null;
          title?: string;
          depth?: number;
          order_index?: number;
          contract?: Json;
          skeleton?: Json;
          is_optional?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "template_sections_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "templates";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "template_sections_parent_section_id_fkey";
            columns: ["parent_section_id"];
            isOneToOne: false;
            referencedRelation: "template_sections";
            referencedColumns: ["id"];
          },
        ];
      };
      jobs: {
        Row: {
          id: string;
          document_id: string;
          org_id: string;
          kind:
            | "plan"
            | "generate"
            | "regenerate"
            | "review"
            | "extract_template";
          status:
            | "pending"
            | "running"
            | "completed"
            | "failed"
            | "cancelled";
          job_spec: Json;
          chapter_intent_cards: Json;
          progress: Json;
          started_at: string | null;
          completed_at: string | null;
          failure_reason: string | null;
          error_details: Json | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          document_id: string;
          org_id: string;
          kind:
            | "plan"
            | "generate"
            | "regenerate"
            | "review"
            | "extract_template";
          status?:
            | "pending"
            | "running"
            | "completed"
            | "failed"
            | "cancelled";
          job_spec?: Json;
          chapter_intent_cards?: Json;
          progress?: Json;
          started_at?: string | null;
          completed_at?: string | null;
          failure_reason?: string | null;
          error_details?: Json | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          document_id?: string;
          org_id?: string;
          kind?:
            | "plan"
            | "generate"
            | "regenerate"
            | "review"
            | "extract_template";
          status?:
            | "pending"
            | "running"
            | "completed"
            | "failed"
            | "cancelled";
          job_spec?: Json;
          chapter_intent_cards?: Json;
          progress?: Json;
          started_at?: string | null;
          completed_at?: string | null;
          failure_reason?: string | null;
          error_details?: Json | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "jobs_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "jobs_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "jobs_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      job_steps: {
        Row: {
          id: string;
          job_id: string;
          section_id: string | null;
          chapter_id: string | null;
          attempt_number: number;
          status: "pending" | "running" | "completed" | "failed";
          prompt_tokens: number;
          completion_tokens: number;
          model_id: string;
          output_compliance: Json | null;
          failure_reason: string | null;
          error_details: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          section_id?: string | null;
          chapter_id?: string | null;
          attempt_number?: number;
          status?: "pending" | "running" | "completed" | "failed";
          prompt_tokens?: number;
          completion_tokens?: number;
          model_id: string;
          output_compliance?: Json | null;
          failure_reason?: string | null;
          error_details?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          job_id?: string;
          section_id?: string | null;
          chapter_id?: string | null;
          attempt_number?: number;
          status?: "pending" | "running" | "completed" | "failed";
          prompt_tokens?: number;
          completion_tokens?: number;
          model_id?: string;
          output_compliance?: Json | null;
          failure_reason?: string | null;
          error_details?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "job_steps_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "job_steps_section_id_fkey";
            columns: ["section_id"];
            isOneToOne: false;
            referencedRelation: "document_sections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "job_steps_chapter_id_fkey";
            columns: ["chapter_id"];
            isOneToOne: false;
            referencedRelation: "document_sections";
            referencedColumns: ["id"];
          },
        ];
      };
      document_locks: {
        Row: {
          id: string;
          document_id: string;
          job_id: string | null;
          owner: string;
          mode: "generation" | "editing";
          heartbeat_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          document_id: string;
          job_id?: string | null;
          owner: string;
          mode: "generation" | "editing";
          heartbeat_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          document_id?: string;
          job_id?: string | null;
          owner?: string;
          mode?: "generation" | "editing";
          heartbeat_at?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "document_locks_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: true;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "document_locks_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      trusted_sources: {
        Row: {
          id: string;
          org_id: string | null;
          category: string;
          domain: string;
          name: string;
          reliability_score: number;
          is_system: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id?: string | null;
          category: string;
          domain: string;
          name: string;
          reliability_score?: number;
          is_system?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string | null;
          category?: string;
          domain?: string;
          name?: string;
          reliability_score?: number;
          is_system?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "trusted_sources_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          id: string;
          org_id: string;
          user_id: string;
          type: string;
          title: string;
          message: string;
          document_id: string | null;
          policy_id: string | null;
          contract_id: string | null;
          change_event_id: string | null;
          review_id: string | null;
          email_sent: boolean;
          is_read: boolean;
          regulation_update_id: string | null;
          compliance_mapping_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          user_id: string;
          type: string;
          title: string;
          message: string;
          document_id?: string | null;
          policy_id?: string | null;
          contract_id?: string | null;
          change_event_id?: string | null;
          review_id?: string | null;
          regulation_update_id?: string | null;
          compliance_mapping_id?: string | null;
          email_sent?: boolean;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          user_id?: string;
          type?: string;
          title?: string;
          message?: string;
          document_id?: string | null;
          policy_id?: string | null;
          contract_id?: string | null;
          change_event_id?: string | null;
          review_id?: string | null;
          regulation_update_id?: string | null;
          compliance_mapping_id?: string | null;
          email_sent?: boolean;
          is_read?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_policy_id_fkey";
            columns: ["policy_id"];
            isOneToOne: false;
            referencedRelation: "policies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_change_event_id_fkey";
            columns: ["change_event_id"];
            isOneToOne: false;
            referencedRelation: "change_events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_review_id_fkey";
            columns: ["review_id"];
            isOneToOne: false;
            referencedRelation: "policy_reviews";
            referencedColumns: ["id"];
          },
        ];
      };
      dashboard_widget_configs: {
        Row: {
          id: string;
          user_id: string;
          org_id: string;
          widgets: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          org_id: string;
          widgets?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          org_id?: string;
          widgets?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "dashboard_widget_configs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "dashboard_widget_configs_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      usage_logs: {
        Row: {
          id: string;
          org_id: string;
          user_id: string;
          job_id: string | null;
          job_step_id: string | null;
          model_id: string;
          prompt_tokens: number;
          completion_tokens: number;
          operation: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          user_id: string;
          job_id?: string | null;
          job_step_id?: string | null;
          model_id: string;
          prompt_tokens: number;
          completion_tokens: number;
          operation: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          user_id?: string;
          job_id?: string | null;
          job_step_id?: string | null;
          model_id?: string;
          prompt_tokens?: number;
          completion_tokens?: number;
          operation?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "usage_logs_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "usage_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "usage_logs_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "usage_logs_job_step_id_fkey";
            columns: ["job_step_id"];
            isOneToOne: false;
            referencedRelation: "job_steps";
            referencedColumns: ["id"];
          },
        ];
      };
      invitations: {
        Row: {
          id: string;
          org_id: string;
          email: string;
          role: string;
          token: string;
          invited_by: string;
          expires_at: string;
          accepted_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          email: string;
          role: string;
          token: string;
          invited_by: string;
          expires_at: string;
          accepted_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          email?: string;
          role?: string;
          token?: string;
          invited_by?: string;
          expires_at?: string;
          accepted_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "invitations_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invitations_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      validation_reports: {
        Row: {
          id: string;
          document_id: string;
          org_id: string;
          name: string | null;
          checks_run: string[];
          document_level: Json;
          per_section: Json;
          error_count: number;
          warning_count: number;
          passed_count: number;
          token_usage: Json | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          document_id: string;
          org_id: string;
          name?: string | null;
          checks_run: string[];
          document_level?: Json;
          per_section?: Json;
          error_count?: number;
          warning_count?: number;
          passed_count?: number;
          token_usage?: Json | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          document_id?: string;
          org_id?: string;
          name?: string | null;
          checks_run?: string[];
          document_level?: Json;
          per_section?: Json;
          error_count?: number;
          warning_count?: number;
          passed_count?: number;
          token_usage?: Json | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "validation_reports_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "validation_reports_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      departments: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          description: string | null;
          policy_domains: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          description?: string | null;
          policy_domains?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          name?: string;
          description?: string | null;
          policy_domains?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "departments_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      policies: {
        Row: {
          id: string;
          org_id: string;
          department_id: string;
          domain: string;
          title: string;
          description: string | null;
          status:
            | "draft"
            | "in_review"
            | "approved"
            | "published"
            | "needs_update"
            | "retired";
          version: number;
          owner_id: string;
          reviewer_id: string | null;
          compliance_frameworks: string[];
          policy_profile: Json;
          review_cycle_days: number;
          last_reviewed_at: string | null;
          next_review_at: string | null;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          department_id: string;
          domain: string;
          title: string;
          description?: string | null;
          status?:
            | "draft"
            | "in_review"
            | "approved"
            | "published"
            | "needs_update"
            | "retired";
          version?: number;
          owner_id: string;
          reviewer_id?: string | null;
          compliance_frameworks?: string[];
          policy_profile?: Json;
          review_cycle_days?: number;
          last_reviewed_at?: string | null;
          next_review_at?: string | null;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          department_id?: string;
          domain?: string;
          title?: string;
          description?: string | null;
          status?:
            | "draft"
            | "in_review"
            | "approved"
            | "published"
            | "needs_update"
            | "retired";
          version?: number;
          owner_id?: string;
          reviewer_id?: string | null;
          compliance_frameworks?: string[];
          policy_profile?: Json;
          review_cycle_days?: number;
          last_reviewed_at?: string | null;
          next_review_at?: string | null;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "policies_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "policies_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "policies_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "policies_reviewer_id_fkey";
            columns: ["reviewer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      policy_documents: {
        Row: {
          id: string;
          policy_id: string;
          document_id: string;
          document_role: string;
          order_index: number;
          is_required: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          policy_id: string;
          document_id: string;
          document_role: string;
          order_index: number;
          is_required?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          policy_id?: string;
          document_id?: string;
          document_role?: string;
          order_index?: number;
          is_required?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "policy_documents_policy_id_fkey";
            columns: ["policy_id"];
            isOneToOne: false;
            referencedRelation: "policies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "policy_documents_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
        ];
      };
      change_sources: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          source_type:
            | "regulatory_feed"
            | "news_api"
            | "legal_database"
            | "internal"
            | "manual";
          config: Json;
          domains: string[];
          is_active: boolean;
          last_scanned_at: string | null;
          scan_frequency: "hourly" | "daily" | "weekly" | "manual";
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          source_type:
            | "regulatory_feed"
            | "news_api"
            | "legal_database"
            | "internal"
            | "manual";
          config?: Json;
          domains?: string[];
          is_active?: boolean;
          last_scanned_at?: string | null;
          scan_frequency?: "hourly" | "daily" | "weekly" | "manual";
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          name?: string;
          source_type?:
            | "regulatory_feed"
            | "news_api"
            | "legal_database"
            | "internal"
            | "manual";
          config?: Json;
          domains?: string[];
          is_active?: boolean;
          last_scanned_at?: string | null;
          scan_frequency?: "hourly" | "daily" | "weekly" | "manual";
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "change_sources_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      change_events: {
        Row: {
          id: string;
          org_id: string;
          source_id: string | null;
          event_type:
            | "regulatory_update"
            | "legal_change"
            | "industry_standard"
            | "internal_change"
            | "vendor_change"
            | "org_restructure";
          title: string;
          summary: string | null;
          details: string | null;
          source_url: string | null;
          affected_domains: string[];
          severity:
            | "critical"
            | "high"
            | "medium"
            | "low"
            | "informational";
          status:
            | "new"
            | "acknowledged"
            | "in_progress"
            | "resolved"
            | "dismissed";
          detected_at: string;
          acknowledged_by: string | null;
          resolved_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          source_id?: string | null;
          event_type:
            | "regulatory_update"
            | "legal_change"
            | "industry_standard"
            | "internal_change"
            | "vendor_change"
            | "org_restructure";
          title: string;
          summary?: string | null;
          details?: string | null;
          source_url?: string | null;
          affected_domains?: string[];
          severity:
            | "critical"
            | "high"
            | "medium"
            | "low"
            | "informational";
          status?:
            | "new"
            | "acknowledged"
            | "in_progress"
            | "resolved"
            | "dismissed";
          detected_at: string;
          acknowledged_by?: string | null;
          resolved_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          source_id?: string | null;
          event_type?:
            | "regulatory_update"
            | "legal_change"
            | "industry_standard"
            | "internal_change"
            | "vendor_change"
            | "org_restructure";
          title?: string;
          summary?: string | null;
          details?: string | null;
          source_url?: string | null;
          affected_domains?: string[];
          severity?:
            | "critical"
            | "high"
            | "medium"
            | "low"
            | "informational";
          status?:
            | "new"
            | "acknowledged"
            | "in_progress"
            | "resolved"
            | "dismissed";
          detected_at?: string;
          acknowledged_by?: string | null;
          resolved_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "change_events_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "change_events_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "change_sources";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "change_events_acknowledged_by_fkey";
            columns: ["acknowledged_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      change_impacts: {
        Row: {
          id: string;
          change_event_id: string;
          policy_id: string;
          impact_summary: string | null;
          affected_sections: string[];
          action_taken:
            | "none"
            | "auto_updated"
            | "manual_update"
            | "dismissed"
            | "review_requested";
          action_by: string | null;
          action_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          change_event_id: string;
          policy_id: string;
          impact_summary?: string | null;
          affected_sections?: string[];
          action_taken?:
            | "none"
            | "auto_updated"
            | "manual_update"
            | "dismissed"
            | "review_requested";
          action_by?: string | null;
          action_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          change_event_id?: string;
          policy_id?: string;
          impact_summary?: string | null;
          affected_sections?: string[];
          action_taken?:
            | "none"
            | "auto_updated"
            | "manual_update"
            | "dismissed"
            | "review_requested";
          action_by?: string | null;
          action_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "change_impacts_change_event_id_fkey";
            columns: ["change_event_id"];
            isOneToOne: false;
            referencedRelation: "change_events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "change_impacts_policy_id_fkey";
            columns: ["policy_id"];
            isOneToOne: false;
            referencedRelation: "policies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "change_impacts_action_by_fkey";
            columns: ["action_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      policy_reviews: {
        Row: {
          id: string;
          policy_id: string;
          initiated_by: string;
          reviewer_id: string;
          status:
            | "pending"
            | "in_progress"
            | "approved"
            | "changes_requested"
            | "rejected";
          review_type:
            | "initial"
            | "periodic"
            | "change_triggered"
            | "manual";
          trigger_event_id: string | null;
          summary: string | null;
          completed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          policy_id: string;
          initiated_by: string;
          reviewer_id: string;
          status?:
            | "pending"
            | "in_progress"
            | "approved"
            | "changes_requested"
            | "rejected";
          review_type:
            | "initial"
            | "periodic"
            | "change_triggered"
            | "manual";
          trigger_event_id?: string | null;
          summary?: string | null;
          completed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          policy_id?: string;
          initiated_by?: string;
          reviewer_id?: string;
          status?:
            | "pending"
            | "in_progress"
            | "approved"
            | "changes_requested"
            | "rejected";
          review_type?:
            | "initial"
            | "periodic"
            | "change_triggered"
            | "manual";
          trigger_event_id?: string | null;
          summary?: string | null;
          completed_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "policy_reviews_policy_id_fkey";
            columns: ["policy_id"];
            isOneToOne: false;
            referencedRelation: "policies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "policy_reviews_initiated_by_fkey";
            columns: ["initiated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "policy_reviews_reviewer_id_fkey";
            columns: ["reviewer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "policy_reviews_trigger_event_id_fkey";
            columns: ["trigger_event_id"];
            isOneToOne: false;
            referencedRelation: "change_events";
            referencedColumns: ["id"];
          },
        ];
      };
      review_comments: {
        Row: {
          id: string;
          review_id: string;
          document_id: string | null;
          section_id: string | null;
          author_id: string;
          content: string;
          is_resolved: boolean;
          resolved_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          review_id: string;
          document_id?: string | null;
          section_id?: string | null;
          author_id: string;
          content: string;
          is_resolved?: boolean;
          resolved_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          review_id?: string;
          document_id?: string | null;
          section_id?: string | null;
          author_id?: string;
          content?: string;
          is_resolved?: boolean;
          resolved_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "review_comments_review_id_fkey";
            columns: ["review_id"];
            isOneToOne: false;
            referencedRelation: "policy_reviews";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "review_comments_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "review_comments_section_id_fkey";
            columns: ["section_id"];
            isOneToOne: false;
            referencedRelation: "document_sections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "review_comments_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "review_comments_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notification_preferences: {
        Row: {
          id: string;
          user_id: string;
          notification_type: string;
          in_app: boolean;
          email: boolean;
          email_frequency:
            | "immediate"
            | "daily_digest"
            | "weekly_digest";
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          notification_type: string;
          in_app?: boolean;
          email?: boolean;
          email_frequency?:
            | "immediate"
            | "daily_digest"
            | "weekly_digest";
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          notification_type?: string;
          in_app?: boolean;
          email?: boolean;
          email_frequency?:
            | "immediate"
            | "daily_digest"
            | "weekly_digest";
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_log: {
        Row: {
          id: string;
          org_id: string;
          user_id: string;
          action: string;
          resource_type: string;
          resource_id: string;
          details: Json;
          ip_address: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          user_id: string;
          action: string;
          resource_type: string;
          resource_id: string;
          details?: Json;
          ip_address?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          user_id?: string;
          action?: string;
          resource_type?: string;
          resource_id?: string;
          details?: Json;
          ip_address?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audit_log_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "audit_log_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      contracts: {
        Row: {
          id: string;
          org_id: string;
          document_id: string | null;
          contract_type:
            | "client"
            | "third_party"
            | "employee"
            | "contractor"
            | "nda"
            | "sla"
            | "dpa"
            | "other";
          title: string;
          status:
            | "draft"
            | "negotiation"
            | "pending_signature"
            | "active"
            | "expired"
            | "terminated"
            | "renewed";
          parties: Json;
          effective_date: string | null;
          expiration_date: string | null;
          auto_renew: boolean;
          renewal_notice_days: number | null;
          renewal_terms: string | null;
          value_amount: number | null;
          value_currency: string | null;
          key_terms: Json;
          owner_id: string;
          department_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          document_id?: string | null;
          contract_type?:
            | "client"
            | "third_party"
            | "employee"
            | "contractor"
            | "nda"
            | "sla"
            | "dpa"
            | "other";
          title: string;
          status?:
            | "draft"
            | "negotiation"
            | "pending_signature"
            | "active"
            | "expired"
            | "terminated"
            | "renewed";
          parties?: Json;
          effective_date?: string | null;
          expiration_date?: string | null;
          auto_renew?: boolean;
          renewal_notice_days?: number | null;
          renewal_terms?: string | null;
          value_amount?: number | null;
          value_currency?: string | null;
          key_terms?: Json;
          owner_id: string;
          department_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          document_id?: string | null;
          contract_type?:
            | "client"
            | "third_party"
            | "employee"
            | "contractor"
            | "nda"
            | "sla"
            | "dpa"
            | "other";
          title?: string;
          status?:
            | "draft"
            | "negotiation"
            | "pending_signature"
            | "active"
            | "expired"
            | "terminated"
            | "renewed";
          parties?: Json;
          effective_date?: string | null;
          expiration_date?: string | null;
          auto_renew?: boolean;
          renewal_notice_days?: number | null;
          renewal_terms?: string | null;
          value_amount?: number | null;
          value_currency?: string | null;
          key_terms?: Json;
          owner_id?: string;
          department_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contracts_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contracts_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contracts_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contracts_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
        ];
      };
      contract_clauses: {
        Row: {
          id: string;
          contract_id: string;
          section_id: string | null;
          clause_type: string;
          original_text: string;
          proposed_text: string | null;
          status:
            | "original"
            | "proposed"
            | "accepted"
            | "rejected"
            | "counter_proposed";
          proposed_by: string | null;
          reviewed_by: string | null;
          risk_level: "critical" | "high" | "medium" | "low" | "none";
          ai_analysis: Json;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          contract_id: string;
          section_id?: string | null;
          clause_type: string;
          original_text: string;
          proposed_text?: string | null;
          status?:
            | "original"
            | "proposed"
            | "accepted"
            | "rejected"
            | "counter_proposed";
          proposed_by?: string | null;
          reviewed_by?: string | null;
          risk_level?: "critical" | "high" | "medium" | "low" | "none";
          ai_analysis?: Json;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          contract_id?: string;
          section_id?: string | null;
          clause_type?: string;
          original_text?: string;
          proposed_text?: string | null;
          status?:
            | "original"
            | "proposed"
            | "accepted"
            | "rejected"
            | "counter_proposed";
          proposed_by?: string | null;
          reviewed_by?: string | null;
          risk_level?: "critical" | "high" | "medium" | "low" | "none";
          ai_analysis?: Json;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contract_clauses_contract_id_fkey";
            columns: ["contract_id"];
            isOneToOne: false;
            referencedRelation: "contracts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contract_clauses_section_id_fkey";
            columns: ["section_id"];
            isOneToOne: false;
            referencedRelation: "document_sections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contract_clauses_proposed_by_fkey";
            columns: ["proposed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contract_clauses_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      contract_comparisons: {
        Row: {
          id: string;
          contract_id: string;
          org_id: string;
          compared_against_type:
            | "regulation"
            | "standard"
            | "policy"
            | "template";
          compared_against_id: string | null;
          findings: Json;
          risk_score: number | null;
          non_compliant_clauses: Json;
          recommendations: Json;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          contract_id: string;
          org_id: string;
          compared_against_type:
            | "regulation"
            | "standard"
            | "policy"
            | "template";
          compared_against_id?: string | null;
          findings?: Json;
          risk_score?: number | null;
          non_compliant_clauses?: Json;
          recommendations?: Json;
          created_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          contract_id?: string;
          org_id?: string;
          compared_against_type?:
            | "regulation"
            | "standard"
            | "policy"
            | "template";
          compared_against_id?: string | null;
          findings?: Json;
          risk_score?: number | null;
          non_compliant_clauses?: Json;
          recommendations?: Json;
          created_by?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contract_comparisons_contract_id_fkey";
            columns: ["contract_id"];
            isOneToOne: false;
            referencedRelation: "contracts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contract_comparisons_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contract_comparisons_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      regulations: {
        Row: {
          id: string;
          jurisdiction: string;
          jurisdiction_type: "federal" | "state" | "international" | "industry";
          name: string;
          short_code: string;
          version: string | null;
          effective_date: string | null;
          last_amended_date: string | null;
          summary: string | null;
          full_text_url: string | null;
          source_authority: string | null;
          requirements: Json;
          affected_domains: string[];
          metadata: Json;
          last_checked_at: string | null;
          last_updated_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          jurisdiction: string;
          jurisdiction_type: "federal" | "state" | "international" | "industry";
          name: string;
          short_code: string;
          version?: string | null;
          effective_date?: string | null;
          last_amended_date?: string | null;
          summary?: string | null;
          full_text_url?: string | null;
          source_authority?: string | null;
          requirements?: Json;
          affected_domains?: string[];
          metadata?: Json;
          last_checked_at?: string | null;
          last_updated_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          jurisdiction?: string;
          jurisdiction_type?: "federal" | "state" | "international" | "industry";
          name?: string;
          short_code?: string;
          version?: string | null;
          effective_date?: string | null;
          last_amended_date?: string | null;
          summary?: string | null;
          full_text_url?: string | null;
          source_authority?: string | null;
          requirements?: Json;
          affected_domains?: string[];
          metadata?: Json;
          last_checked_at?: string | null;
          last_updated_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      standards: {
        Row: {
          id: string;
          framework: string;
          version: string;
          name: string;
          short_code: string;
          issuing_body: string | null;
          summary: string | null;
          full_text_url: string | null;
          controls: Json;
          domains: string[];
          metadata: Json;
          last_checked_at: string | null;
          last_updated_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          framework: string;
          version: string;
          name: string;
          short_code: string;
          issuing_body?: string | null;
          summary?: string | null;
          full_text_url?: string | null;
          controls?: Json;
          domains?: string[];
          metadata?: Json;
          last_checked_at?: string | null;
          last_updated_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          framework?: string;
          version?: string;
          name?: string;
          short_code?: string;
          issuing_body?: string | null;
          summary?: string | null;
          full_text_url?: string | null;
          controls?: Json;
          domains?: string[];
          metadata?: Json;
          last_checked_at?: string | null;
          last_updated_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      regulation_updates: {
        Row: {
          id: string;
          regulation_id: string | null;
          standard_id: string | null;
          update_type: "new" | "amendment" | "repeal" | "guidance" | "enforcement";
          title: string;
          summary: string | null;
          source_url: string | null;
          affected_requirements: Json;
          severity: "critical" | "high" | "medium" | "low" | "informational";
          detected_at: string;
          detected_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          regulation_id?: string | null;
          standard_id?: string | null;
          update_type: "new" | "amendment" | "repeal" | "guidance" | "enforcement";
          title: string;
          summary?: string | null;
          source_url?: string | null;
          affected_requirements?: Json;
          severity?: "critical" | "high" | "medium" | "low" | "informational";
          detected_at?: string;
          detected_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          regulation_id?: string | null;
          standard_id?: string | null;
          update_type?: "new" | "amendment" | "repeal" | "guidance" | "enforcement";
          title?: string;
          summary?: string | null;
          source_url?: string | null;
          affected_requirements?: Json;
          severity?: "critical" | "high" | "medium" | "low" | "informational";
          detected_at?: string;
          detected_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "regulation_updates_regulation_id_fkey";
            columns: ["regulation_id"];
            isOneToOne: false;
            referencedRelation: "regulations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "regulation_updates_standard_id_fkey";
            columns: ["standard_id"];
            isOneToOne: false;
            referencedRelation: "standards";
            referencedColumns: ["id"];
          },
        ];
      };
      compliance_mappings: {
        Row: {
          id: string;
          org_id: string;
          policy_id: string | null;
          document_id: string | null;
          standard_id: string | null;
          regulation_id: string | null;
          control_id: string;
          control_title: string | null;
          coverage_status: "full" | "partial" | "none" | "not_applicable" | "compensating";
          evidence_notes: string | null;
          evidence_document_ids: string[];
          last_assessed_at: string | null;
          assessed_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          policy_id?: string | null;
          document_id?: string | null;
          standard_id?: string | null;
          regulation_id?: string | null;
          control_id: string;
          control_title?: string | null;
          coverage_status?: "full" | "partial" | "none" | "not_applicable" | "compensating";
          evidence_notes?: string | null;
          evidence_document_ids?: string[];
          last_assessed_at?: string | null;
          assessed_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          policy_id?: string | null;
          document_id?: string | null;
          standard_id?: string | null;
          regulation_id?: string | null;
          control_id?: string;
          control_title?: string | null;
          coverage_status?: "full" | "partial" | "none" | "not_applicable" | "compensating";
          evidence_notes?: string | null;
          evidence_document_ids?: string[];
          last_assessed_at?: string | null;
          assessed_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "compliance_mappings_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "compliance_mappings_policy_id_fkey";
            columns: ["policy_id"];
            isOneToOne: false;
            referencedRelation: "policies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "compliance_mappings_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "compliance_mappings_standard_id_fkey";
            columns: ["standard_id"];
            isOneToOne: false;
            referencedRelation: "standards";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "compliance_mappings_regulation_id_fkey";
            columns: ["regulation_id"];
            isOneToOne: false;
            referencedRelation: "regulations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "compliance_mappings_assessed_by_fkey";
            columns: ["assessed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      compliance_assessments: {
        Row: {
          id: string;
          org_id: string;
          framework: string;
          standard_id: string | null;
          assessment_type: "automated" | "manual" | "hybrid";
          assessment_date: string;
          overall_score: number;
          total_controls: number;
          covered_controls: number;
          partial_controls: number;
          compensating_controls: number;
          not_applicable_controls: number;
          gap_count: number;
          control_scores: Json;
          assessor_id: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          framework: string;
          standard_id?: string | null;
          assessment_type?: "automated" | "manual" | "hybrid";
          assessment_date?: string;
          overall_score?: number;
          total_controls?: number;
          covered_controls?: number;
          partial_controls?: number;
          compensating_controls?: number;
          not_applicable_controls?: number;
          gap_count?: number;
          control_scores?: Json;
          assessor_id?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          framework?: string;
          standard_id?: string | null;
          assessment_type?: "automated" | "manual" | "hybrid";
          assessment_date?: string;
          overall_score?: number;
          total_controls?: number;
          covered_controls?: number;
          partial_controls?: number;
          compensating_controls?: number;
          not_applicable_controls?: number;
          gap_count?: number;
          control_scores?: Json;
          assessor_id?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "compliance_assessments_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "compliance_assessments_standard_id_fkey";
            columns: ["standard_id"];
            isOneToOne: false;
            referencedRelation: "standards";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "compliance_assessments_assessor_id_fkey";
            columns: ["assessor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      document_json_extracts: {
        Row: {
          id: string;
          document_id: string;
          org_id: string;
          extract_type: "full" | "clauses" | "requirements" | "terms" | "obligations";
          structured_data: Json;
          model_used: string | null;
          extracted_at: string;
        };
        Insert: {
          id?: string;
          document_id: string;
          org_id: string;
          extract_type?: "full" | "clauses" | "requirements" | "terms" | "obligations";
          structured_data?: Json;
          model_used?: string | null;
          extracted_at?: string;
        };
        Update: {
          id?: string;
          document_id?: string;
          org_id?: string;
          extract_type?: "full" | "clauses" | "requirements" | "terms" | "obligations";
          structured_data?: Json;
          model_used?: string | null;
          extracted_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "document_json_extracts_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "document_json_extracts_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      questionnaires: {
        Row: {
          id: string;
          org_id: string;
          title: string;
          source_type: "csv" | "xlsx" | "manual";
          sender_name: string | null;
          due_date: string | null;
          status: "imported" | "in_progress" | "ai_review" | "human_review" | "submitted";
          total_items: number;
          answered_items: number;
          ai_answered_items: number;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          title: string;
          source_type?: "csv" | "xlsx" | "manual";
          sender_name?: string | null;
          due_date?: string | null;
          status?: "imported" | "in_progress" | "ai_review" | "human_review" | "submitted";
          total_items?: number;
          answered_items?: number;
          ai_answered_items?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          title?: string;
          source_type?: "csv" | "xlsx" | "manual";
          sender_name?: string | null;
          due_date?: string | null;
          status?: "imported" | "in_progress" | "ai_review" | "human_review" | "submitted";
          total_items?: number;
          answered_items?: number;
          ai_answered_items?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "questionnaires_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      questionnaire_items: {
        Row: {
          id: string;
          questionnaire_id: string;
          order_index: number;
          category: string | null;
          question: string;
          answer: string | null;
          ai_suggested_answer: string | null;
          confidence: number | null;
          source_references: Json;
          status: "unanswered" | "ai_draft" | "human_edited" | "approved" | "flagged";
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          questionnaire_id: string;
          order_index: number;
          category?: string | null;
          question: string;
          answer?: string | null;
          ai_suggested_answer?: string | null;
          confidence?: number | null;
          source_references?: Json;
          status?: "unanswered" | "ai_draft" | "human_edited" | "approved" | "flagged";
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          questionnaire_id?: string;
          order_index?: number;
          category?: string | null;
          question?: string;
          answer?: string | null;
          ai_suggested_answer?: string | null;
          confidence?: number | null;
          source_references?: Json;
          status?: "unanswered" | "ai_draft" | "human_edited" | "approved" | "flagged";
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "questionnaire_items_questionnaire_id_fkey";
            columns: ["questionnaire_id"];
            isOneToOne: false;
            referencedRelation: "questionnaires";
            referencedColumns: ["id"];
          },
        ];
      };
      grc_processes: {
        Row: {
          id: string;
          org_id: string;
          title: string;
          description: string | null;
          frequency: "daily" | "weekly" | "monthly" | "quarterly" | "semi_annual" | "annual";
          category: string | null;
          checklist_template: Json;
          owner_id: string | null;
          is_template: boolean;
          next_due_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          title: string;
          description?: string | null;
          frequency: "daily" | "weekly" | "monthly" | "quarterly" | "semi_annual" | "annual";
          category?: string | null;
          checklist_template?: Json;
          owner_id?: string | null;
          is_template?: boolean;
          next_due_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          title?: string;
          description?: string | null;
          frequency?: "daily" | "weekly" | "monthly" | "quarterly" | "semi_annual" | "annual";
          category?: string | null;
          checklist_template?: Json;
          owner_id?: string | null;
          is_template?: boolean;
          next_due_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "grc_processes_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      vendors: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          website_url: string | null;
          category: "technology" | "cloud_infrastructure" | "saas" | "security" | "professional_services" | "financial" | "legal" | "hr" | "facilities" | "marketing" | "data_processing" | "other";
          criticality: "critical" | "high" | "medium" | "low";
          status: "active" | "under_review" | "approved" | "suspended" | "terminated";
          primary_contact: Json;
          contract_id: string | null;
          department_id: string | null;
          description: string | null;
          tags: string[];
          last_assessed_at: string | null;
          next_assessment_due: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          website_url?: string | null;
          category?: "technology" | "cloud_infrastructure" | "saas" | "security" | "professional_services" | "financial" | "legal" | "hr" | "facilities" | "marketing" | "data_processing" | "other";
          criticality?: "critical" | "high" | "medium" | "low";
          status?: "active" | "under_review" | "approved" | "suspended" | "terminated";
          primary_contact?: Json;
          contract_id?: string | null;
          department_id?: string | null;
          description?: string | null;
          tags?: string[];
          last_assessed_at?: string | null;
          next_assessment_due?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          name?: string;
          website_url?: string | null;
          category?: "technology" | "cloud_infrastructure" | "saas" | "security" | "professional_services" | "financial" | "legal" | "hr" | "facilities" | "marketing" | "data_processing" | "other";
          criticality?: "critical" | "high" | "medium" | "low";
          status?: "active" | "under_review" | "approved" | "suspended" | "terminated";
          primary_contact?: Json;
          contract_id?: string | null;
          department_id?: string | null;
          description?: string | null;
          tags?: string[];
          last_assessed_at?: string | null;
          next_assessment_due?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vendors_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vendors_contract_id_fkey";
            columns: ["contract_id"];
            isOneToOne: false;
            referencedRelation: "contracts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vendors_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
        ];
      };
      vendor_assessments: {
        Row: {
          id: string;
          vendor_id: string;
          org_id: string;
          assessment_type: "initial" | "periodic" | "incident_triggered";
          status: "pending" | "in_progress" | "completed" | "cancelled";
          risk_score: number | null;
          risk_level: "critical" | "high" | "medium" | "low" | "none" | null;
          findings: Json;
          website_scan_results: Json | null;
          security_materials: Json;
          report_document_id: string | null;
          assessed_by: string | null;
          completed_at: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          vendor_id: string;
          org_id: string;
          assessment_type?: "initial" | "periodic" | "incident_triggered";
          status?: "pending" | "in_progress" | "completed" | "cancelled";
          risk_score?: number | null;
          risk_level?: "critical" | "high" | "medium" | "low" | "none" | null;
          findings?: Json;
          website_scan_results?: Json | null;
          security_materials?: Json;
          report_document_id?: string | null;
          assessed_by?: string | null;
          completed_at?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          vendor_id?: string;
          org_id?: string;
          assessment_type?: "initial" | "periodic" | "incident_triggered";
          status?: "pending" | "in_progress" | "completed" | "cancelled";
          risk_score?: number | null;
          risk_level?: "critical" | "high" | "medium" | "low" | "none" | null;
          findings?: Json;
          website_scan_results?: Json | null;
          security_materials?: Json;
          report_document_id?: string | null;
          assessed_by?: string | null;
          completed_at?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vendor_assessments_vendor_id_fkey";
            columns: ["vendor_id"];
            isOneToOne: false;
            referencedRelation: "vendors";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vendor_assessments_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vendor_assessments_report_document_id_fkey";
            columns: ["report_document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
        ];
      };
      risk_register: {
        Row: {
          id: string;
          org_id: string;
          title: string;
          description: string | null;
          category: "operational" | "compliance" | "security" | "financial" | "strategic" | "vendor" | "legal";
          source_type: "vendor_assessment" | "compliance_gap" | "change_event" | "contract_non_compliance" | "manual" | null;
          source_id: string | null;
          likelihood: number;
          impact: number;
          risk_score: number;
          status: "open" | "mitigating" | "accepted" | "transferred" | "closed";
          mitigation_plan: string | null;
          mitigation_status: "not_started" | "in_progress" | "completed" | "not_applicable";
          owner_id: string | null;
          due_date: string | null;
          review_date: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          title: string;
          description?: string | null;
          category?: "operational" | "compliance" | "security" | "financial" | "strategic" | "vendor" | "legal";
          source_type?: "vendor_assessment" | "compliance_gap" | "change_event" | "contract_non_compliance" | "manual" | null;
          source_id?: string | null;
          likelihood?: number;
          impact?: number;
          status?: "open" | "mitigating" | "accepted" | "transferred" | "closed";
          mitigation_plan?: string | null;
          mitigation_status?: "not_started" | "in_progress" | "completed" | "not_applicable";
          owner_id?: string | null;
          due_date?: string | null;
          review_date?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          title?: string;
          description?: string | null;
          category?: "operational" | "compliance" | "security" | "financial" | "strategic" | "vendor" | "legal";
          source_type?: "vendor_assessment" | "compliance_gap" | "change_event" | "contract_non_compliance" | "manual" | null;
          source_id?: string | null;
          likelihood?: number;
          impact?: number;
          status?: "open" | "mitigating" | "accepted" | "transferred" | "closed";
          mitigation_plan?: string | null;
          mitigation_status?: "not_started" | "in_progress" | "completed" | "not_applicable";
          owner_id?: string | null;
          due_date?: string | null;
          review_date?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "risk_register_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      risk_snapshots: {
        Row: {
          id: string;
          org_id: string;
          snapshot_date: string;
          total_risks: number;
          open_risks: number;
          critical_risks: number;
          high_risks: number;
          medium_risks: number;
          low_risks: number;
          avg_risk_score: number;
          by_category: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          snapshot_date: string;
          total_risks?: number;
          open_risks?: number;
          critical_risks?: number;
          high_risks?: number;
          medium_risks?: number;
          low_risks?: number;
          avg_risk_score?: number;
          by_category?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          snapshot_date?: string;
          total_risks?: number;
          open_risks?: number;
          critical_risks?: number;
          high_risks?: number;
          medium_risks?: number;
          low_risks?: number;
          avg_risk_score?: number;
          by_category?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "risk_snapshots_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      grc_process_runs: {
        Row: {
          id: string;
          process_id: string;
          org_id: string;
          period_label: string;
          status: "pending" | "in_progress" | "completed" | "overdue" | "skipped";
          checklist_state: Json;
          started_at: string | null;
          completed_at: string | null;
          completed_by: string | null;
          due_at: string;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          process_id: string;
          org_id: string;
          period_label: string;
          status?: "pending" | "in_progress" | "completed" | "overdue" | "skipped";
          checklist_state?: Json;
          started_at?: string | null;
          completed_at?: string | null;
          completed_by?: string | null;
          due_at: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          process_id?: string;
          org_id?: string;
          period_label?: string;
          status?: "pending" | "in_progress" | "completed" | "overdue" | "skipped";
          checklist_state?: Json;
          started_at?: string | null;
          completed_at?: string | null;
          completed_by?: string | null;
          due_at?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "grc_process_runs_process_id_fkey";
            columns: ["process_id"];
            isOneToOne: false;
            referencedRelation: "grc_processes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "grc_process_runs_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database[Extract<keyof Database, "public">];

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] &
        PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  PublicEnumNameOrOptions extends
    | keyof PublicSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof PublicSchema["Enums"]
    ? PublicSchema["Enums"][PublicEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof PublicSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database;
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof PublicSchema["CompositeTypes"]
    ? PublicSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;
