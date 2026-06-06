import { Category } from '../types';

/**
 * Master grocery category list. `icon` values are MaterialCommunityIcons names.
 */
export const CATEGORIES: Category[] = [
  { id: 'fruits_vegetables', name: 'Fruits & Vegetables', icon: 'fruit-watermelon' },
  { id: 'dairy_bread_eggs', name: 'Dairy, Bread & Eggs', icon: 'cup-water' },
  { id: 'staples', name: 'Atta, Rice & Dal', icon: 'rice' },
  { id: 'snacks', name: 'Snacks & Munchies', icon: 'cookie' },
  { id: 'beverages', name: 'Cold Drinks & Juices', icon: 'bottle-soda' },
  { id: 'instant_food', name: 'Instant & Frozen', icon: 'noodles' },
  { id: 'tea_coffee', name: 'Tea, Coffee & More', icon: 'coffee' },
  { id: 'cleaning', name: 'Cleaning Essentials', icon: 'spray-bottle' },
  { id: 'personal_care', name: 'Personal Care', icon: 'face-man-shimmer' },
  { id: 'baby_care', name: 'Baby Care', icon: 'baby-carriage' },
  { id: 'pet_care', name: 'Pet Care', icon: 'dog' },
  { id: 'home_office', name: 'Home & Office', icon: 'home-outline' },
];

export const CATEGORY_NAMES = CATEGORIES.map(c => c.name);

export const getCategoryById = (id: string): Category | undefined =>
  CATEGORIES.find(c => c.id === id);

export const getCategoryByName = (name: string): Category | undefined =>
  CATEGORIES.find(c => c.name === name);
