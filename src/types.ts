/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ServingUnit = 'Piece' | 'Gram' | 'Tablespoon' | 'Cup' | 'Glass';

export interface Food {
  id: string;
  name: string;
  unit: ServingUnit;
  baseQuantity: number;
  calories: number;
  protein: number;
  usageCount: number;
  createdAt: string;
}

export interface Meal {
  id: string;
  name: string;
  /** YYYY-MM-DD formatting */
  date: string;
  createdAt: string;
}

export interface MealItem {
  id: string;
  mealId: string;
  foodId: string;
  quantity: number;
  caloriesCalculated: number;
  proteinCalculated: number;
}

export interface WeightEntry {
  id: string;
  /** YYYY-MM-DD formatting */
  date: string;
  weight: number;
}

export interface AppSettings {
  dailyCalorieGoal: number;
}
