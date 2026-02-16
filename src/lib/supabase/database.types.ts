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
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          tier: "free" | "pro" | "enterprise";
          daily_token_limit: number;
          settings: Json;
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
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          avatar_url?: string | null;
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
          is_read: boolean;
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
