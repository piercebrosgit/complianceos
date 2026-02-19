export interface DefaultTemplateSection {
  title: string;
  depth: number;
  order: number;
  contract: {
    purpose: string;
    required_terms?: string[];
    min_words?: number;
    max_words?: number;
  };
  children?: DefaultTemplateSection[];
}

export interface DefaultTemplate {
  id: string;
  name: string;
  description: string;
  doc_type: string;
  sections: DefaultTemplateSection[];
}
