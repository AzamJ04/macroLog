/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Food, Meal, MealItem, WeightEntry, AppSettings } from '../types';

const KEYS = {
  FOODS: 'cal_tracker_foods',
  MEALS: 'cal_tracker_meals',
  MEAL_ITEMS: 'cal_tracker_meal_items',
  WEIGHTS: 'cal_tracker_weight_entries',
  SETTINGS: 'cal_tracker_settings',
  INITIALIZED: 'cal_tracker_initialized'
};

const DEFAULT_FOODS: Food[] = [
  {
    id: 'f-egg',
    name: 'Egg',
    unit: 'Piece',
    baseQuantity: 1,
    calories: 70,
    protein: 6,
    usageCount: 15,
    createdAt: new Date('2026-06-01').toISOString()
  },
  {
    id: 'f-chicken',
    name: 'Chicken Breast',
    unit: 'Gram',
    baseQuantity: 100,
    calories: 165,
    protein: 31,
    usageCount: 12,
    createdAt: new Date('2026-06-01').toISOString()
  },
  {
    id: 'f-rice',
    name: 'Basmati Rice',
    unit: 'Gram',
    baseQuantity: 100,
    calories: 130,
    protein: 2.7,
    usageCount: 10,
    createdAt: new Date('2026-06-01').toISOString()
  },
  {
    id: 'f-banana',
    name: 'Banana',
    unit: 'Piece',
    baseQuantity: 1,
    calories: 105,
    protein: 1.3,
    usageCount: 8,
    createdAt: new Date('2026-06-02').toISOString()
  },
  {
    id: 'f-milk',
    name: 'Whole Milk',
    unit: 'Glass',
    baseQuantity: 1,
    calories: 150,
    protein: 8,
    usageCount: 6,
    createdAt: new Date('2026-06-02').toISOString()
  },
  {
    id: 'f-peanut-butter',
    name: 'Peanut Butter',
    unit: 'Tablespoon',
    baseQuantity: 1,
    calories: 94,
    protein: 4,
    usageCount: 5,
    createdAt: new Date('2026-06-03').toISOString()
  },
  {
    id: 'f-paneer',
    name: 'Paneer',
    unit: 'Gram',
    baseQuantity: 100,
    calories: 265,
    protein: 18,
    usageCount: 4,
    createdAt: new Date('2026-06-03').toISOString()
  },
  {
    id: 'f-bread',
    name: 'Whole Bread',
    unit: 'Piece',
    baseQuantity: 1,
    calories: 80,
    protein: 3.5,
    usageCount: 3,
    createdAt: new Date('2026-06-04').toISOString()
  }
];

const DEFAULT_WEIGHTS: WeightEntry[] = [
  { id: 'w-1', date: '2026-06-15', weight: 63.1 },
  { id: 'w-2', date: '2026-06-16', weight: 63.2 },
  { id: 'w-3', date: '2026-06-17', weight: 63.3 },
  { id: 'w-4', date: '2026-06-18', weight: 63.4 }
];

export function getFoods(): Food[] {
  const data = localStorage.getItem(KEYS.FOODS);
  if (!data) return [];
  return JSON.parse(data);
}

export function saveFoods(foods: Food[]) {
  localStorage.setItem(KEYS.FOODS, JSON.stringify(foods));
}

export function getMeals(): Meal[] {
  const data = localStorage.getItem(KEYS.MEALS);
  if (!data) return [];
  return JSON.parse(data);
}

export function saveMeals(meals: Meal[]) {
  localStorage.setItem(KEYS.MEALS, JSON.stringify(meals));
}

export function getMealItems(): MealItem[] {
  const data = localStorage.getItem(KEYS.MEAL_ITEMS);
  if (!data) return [];
  return JSON.parse(data);
}

export function saveMealItems(items: MealItem[]) {
  localStorage.setItem(KEYS.MEAL_ITEMS, JSON.stringify(items));
}

export function getWeights(): WeightEntry[] {
  const data = localStorage.getItem(KEYS.WEIGHTS);
  if (!data) return [];
  return JSON.parse(data);
}

export function saveWeights(weights: WeightEntry[]) {
  localStorage.setItem(KEYS.WEIGHTS, JSON.stringify(weights));
}

export function getSettings(): AppSettings {
  const data = localStorage.getItem(KEYS.SETTINGS);
  if (!data) {
    return { dailyCalorieGoal: 2800 };
  }
  return JSON.parse(data);
}

export function saveSettings(settings: AppSettings) {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

/** Pre-populate some starter records on the very first load to provide immediate utility */
export function initializeDefaultData() {
  const hasInitialized = localStorage.getItem(KEYS.INITIALIZED);
  if (!hasInitialized) {
    localStorage.setItem(KEYS.FOODS, JSON.stringify([]));
    localStorage.setItem(KEYS.WEIGHTS, JSON.stringify([]));
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify({ dailyCalorieGoal: 2800 }));
    localStorage.setItem(KEYS.MEALS, JSON.stringify([]));
    localStorage.setItem(KEYS.MEAL_ITEMS, JSON.stringify([]));
    localStorage.setItem(KEYS.INITIALIZED, 'true');
  }
}

export function clearAllData() {
  localStorage.clear();
}

/** Download standard CSV format helper */
export function triggerCSVDownload(filename: string, headers: string[], rows: any[][]) {
  const csvContent = [
    headers.join(','),
    ...rows.map(e => e.map(val => {
      if (typeof val === 'string') {
        // Escapes quotes
        return `"${val.replace(/"/g, '""')}"`;
      }
      return val;
    }).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
