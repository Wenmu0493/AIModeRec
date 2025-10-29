export type PeopleQueryStruct = {
  company?: string | null;
  certificates?: string[] | null;
  honor?: string | null;
  sort?: 'updated_desc' | 'name_asc' | 'name_desc' | null;
};

export type PeopleIntentOptions = {
  companies: string[];
  certificates: string[];
  honors: string[];
};
