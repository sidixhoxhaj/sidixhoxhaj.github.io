export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      admins: {
        Row: {
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      article_translations: {
        Row: {
          article_id: string;
          body_md: string;
          locale: Database['public']['Enums']['locale'];
          meta_description: string;
          reading_minutes: number;
          summary: string;
          title: string;
          updated_at: string;
          word_count: number;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          body_md?: string;
          locale: Database['public']['Enums']['locale'];
          meta_description?: string;
          reading_minutes?: number;
          summary?: string;
          title?: string;
          updated_at?: string;
          word_count?: number;
        };
        Update: {
          article_id?: string;
          body_md?: string;
          locale?: Database['public']['Enums']['locale'];
          meta_description?: string;
          reading_minutes?: number;
          summary?: string;
          title?: string;
          updated_at?: string;
          word_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'article_translations_article_id_fkey';
            columns: ['article_id'];
            isOneToOne: false;
            referencedRelation: 'articles';
            referencedColumns: ['id'];
          },
        ];
      };
      articles: {
        Row: {
          cover_path: string | null;
          created_at: string;
          featured: boolean;
          id: string;
          last_published_at: string | null;
          published_at: string | null;
          slug: string;
          status: Database['public']['Enums']['publish_status'];
          topic: Database['public']['Enums']['article_topic'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cover_path?: string | null;
          created_at?: string;
          featured?: boolean;
          id?: string;
          last_published_at?: string | null;
          published_at?: string | null;
          slug: string;
          status?: Database['public']['Enums']['publish_status'];
          topic: Database['public']['Enums']['article_topic'];
          updated_at?: string;
        };
        Update: {
          cover_path?: string | null;
          created_at?: string;
          featured?: boolean;
          id?: string;
          last_published_at?: string | null;
          published_at?: string | null;
          slug?: string;
          status?: Database['public']['Enums']['publish_status'];
          topic?: Database['public']['Enums']['article_topic'];
          updated_at?: string;
        };
        Relationships: [];
      };
      deploys: {
        Row: {
          created_at: string;
          finished_at: string | null;
          github_run_id: number | null;
          id: string;
          reason: string;
          status: Database['public']['Enums']['deploy_status'];
          triggered_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          finished_at?: string | null;
          github_run_id?: number | null;
          id?: string;
          reason?: string;
          status?: Database['public']['Enums']['deploy_status'];
          triggered_by?: string | null;
        };
        Update: {
          created_at?: string;
          finished_at?: string | null;
          github_run_id?: number | null;
          id?: string;
          reason?: string;
          status?: Database['public']['Enums']['deploy_status'];
          triggered_by?: string | null;
        };
        Relationships: [];
      };
      experience: {
        Row: {
          company: string;
          end_date: string | null;
          id: string;
          sort_order: number;
          stack: string[];
          start_date: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          company: string;
          end_date?: string | null;
          id?: string;
          sort_order?: number;
          stack?: string[];
          start_date: string;
          updated_at?: string;
        };
        Update: {
          company?: string;
          end_date?: string | null;
          id?: string;
          sort_order?: number;
          stack?: string[];
          start_date?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      experience_translations: {
        Row: {
          description: string;
          experience_id: string;
          locale: Database['public']['Enums']['locale'];
          role: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          description?: string;
          experience_id: string;
          locale: Database['public']['Enums']['locale'];
          role?: string;
          updated_at?: string;
        };
        Update: {
          description?: string;
          experience_id?: string;
          locale?: Database['public']['Enums']['locale'];
          role?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'experience_translations_experience_id_fkey';
            columns: ['experience_id'];
            isOneToOne: false;
            referencedRelation: 'experience';
            referencedColumns: ['id'];
          },
        ];
      };
      media: {
        Row: {
          alt: NonNullable<Json>;
          created_at: string;
          height: number | null;
          id: string;
          path: string;
          width: number | null;
        };
        ComputedFields: never;
        Insert: {
          alt?: NonNullable<Json>;
          created_at?: string;
          height?: number | null;
          id?: string;
          path: string;
          width?: number | null;
        };
        Update: {
          alt?: NonNullable<Json>;
          created_at?: string;
          height?: number | null;
          id?: string;
          path?: string;
          width?: number | null;
        };
        Relationships: [];
      };
      project_translations: {
        Row: {
          features: NonNullable<Json>;
          idea: string;
          locale: Database['public']['Enums']['locale'];
          name: string;
          next: string;
          project_id: string;
          role: string;
          tagline: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          features?: NonNullable<Json>;
          idea?: string;
          locale: Database['public']['Enums']['locale'];
          name?: string;
          next?: string;
          project_id: string;
          role?: string;
          tagline?: string;
          updated_at?: string;
        };
        Update: {
          features?: NonNullable<Json>;
          idea?: string;
          locale?: Database['public']['Enums']['locale'];
          name?: string;
          next?: string;
          project_id?: string;
          role?: string;
          tagline?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'project_translations_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      projects: {
        Row: {
          app_store_url: string | null;
          cover_path: string | null;
          created_at: string;
          gallery_paths: string[];
          github_url: string | null;
          id: string;
          kind: Database['public']['Enums']['project_kind'];
          last_published_at: string | null;
          live_url: string | null;
          slug: string;
          sort_order: number;
          stack: string[];
          status: Database['public']['Enums']['publish_status'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          app_store_url?: string | null;
          cover_path?: string | null;
          created_at?: string;
          gallery_paths?: string[];
          github_url?: string | null;
          id?: string;
          kind: Database['public']['Enums']['project_kind'];
          last_published_at?: string | null;
          live_url?: string | null;
          slug: string;
          sort_order?: number;
          stack?: string[];
          status?: Database['public']['Enums']['publish_status'];
          updated_at?: string;
        };
        Update: {
          app_store_url?: string | null;
          cover_path?: string | null;
          created_at?: string;
          gallery_paths?: string[];
          github_url?: string | null;
          id?: string;
          kind?: Database['public']['Enums']['project_kind'];
          last_published_at?: string | null;
          live_url?: string | null;
          slug?: string;
          sort_order?: number;
          stack?: string[];
          status?: Database['public']['Enums']['publish_status'];
          updated_at?: string;
        };
        Relationships: [];
      };
      redirects: {
        Row: {
          created_at: string;
          from_path: string;
          id: string;
          to_path: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          from_path: string;
          id?: string;
          to_path: string;
        };
        Update: {
          created_at?: string;
          from_path?: string;
          id?: string;
          to_path?: string;
        };
        Relationships: [];
      };
      site_settings: {
        Row: {
          allow_ai_crawlers: boolean;
          id: boolean;
          photo_path: string | null;
          search_verification: NonNullable<Json>;
          social_links: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          allow_ai_crawlers?: boolean;
          id?: boolean;
          photo_path?: string | null;
          search_verification?: NonNullable<Json>;
          social_links?: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          allow_ai_crawlers?: boolean;
          id?: boolean;
          photo_path?: string | null;
          search_verification?: NonNullable<Json>;
          social_links?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [];
      };
      site_settings_translations: {
        Row: {
          about_bio_md: string;
          ai_intro: string;
          career_intro: string;
          intro_md: string;
          locale: Database['public']['Enums']['locale'];
          now_items: string[];
          updated_at: string;
          work_intro: string;
          writing_intro: string;
        };
        ComputedFields: never;
        Insert: {
          about_bio_md?: string;
          ai_intro?: string;
          career_intro?: string;
          intro_md?: string;
          locale: Database['public']['Enums']['locale'];
          now_items?: string[];
          updated_at?: string;
          work_intro?: string;
          writing_intro?: string;
        };
        Update: {
          about_bio_md?: string;
          ai_intro?: string;
          career_intro?: string;
          intro_md?: string;
          locale?: Database['public']['Enums']['locale'];
          now_items?: string[];
          updated_at?: string;
          work_intro?: string;
          writing_intro?: string;
        };
        Relationships: [];
      };
      skill_overrides: {
        Row: {
          category: string | null;
          featured: boolean;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category?: string | null;
          featured?: boolean;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          category?: string | null;
          featured?: boolean;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      publish_article: { Args: { article_id: string; publish_date?: string }; Returns: undefined };
      publish_project: { Args: { project_id: string }; Returns: undefined };
    };
    Enums: {
      article_topic: 'ai' | 'frontend' | 'growth' | 'ios';
      deploy_status: 'queued' | 'running' | 'success' | 'failed';
      locale: 'en' | 'nl' | 'de' | 'it';
      project_kind: 'ios_app' | 'saas' | 'open_source' | 'client';
      publish_status: 'draft' | 'published';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema['Tables'] & DefaultSchema['Views']) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      article_topic: ['ai', 'frontend', 'growth', 'ios'],
      deploy_status: ['queued', 'running', 'success', 'failed'],
      locale: ['en', 'nl', 'de', 'it'],
      project_kind: ['ios_app', 'saas', 'open_source', 'client'],
      publish_status: ['draft', 'published'],
    },
  },
} as const;
