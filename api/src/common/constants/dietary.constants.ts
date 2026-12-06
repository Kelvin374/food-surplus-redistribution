export const DIETARY_TAGS = [
  'HALAL',
  'VEGETARIAN',
  'VEGAN',
  'GLUTEN_FREE',
  'NUT_FREE',
  'DAIRY_FREE',
  'EGG_FREE',
  'SOY_FREE',
  'SEAFOOD_FREE',
  'NO_PORK',
  'ORGANIC',
] as const;

export type DietaryTag = (typeof DIETARY_TAGS)[number];

export const ALLERGENS = [
  'GLUTEN',
  'NUTS',
  'DAIRY',
  'EGGS',
  'SOY',
  'SEAFOOD',
  'SESAME',
] as const;

export type Allergen = (typeof ALLERGENS)[number];

export function normalizeTag(value: string): string {
  return value.trim().toUpperCase().replaceAll('-', '_').replaceAll(' ', '_');
}
