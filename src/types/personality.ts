export type Trait = {
  value: number;
  spectrum: [string, string];
  default: number;
};

export type PersonalityTraitRecord = {
  name: string;
  value: number;
  defaultValue: number;
  spectrum: [string, string];
  createdAt: string;
  updatedAt: string;
};
