/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Home,
  Calendar as CalendarIcon,
  BookOpen,
  Scale,
  Settings as SettingsIcon,
  Plus,
  Search,
  Trash2,
  Edit2,
  Copy,
  ChevronLeft,
  ChevronRight,
  Download,
  Trash,
  X,
  Check,
  AlertCircle,
  HelpCircle,
  TrendingUp,
  ArrowRight
} from 'lucide-react';
import { ServingUnit, Food, Meal, MealItem, WeightEntry, AppSettings } from './types';
import {
  getFoods,
  saveFoods,
  getMeals,
  saveMeals,
  getMealItems,
  saveMealItems,
  getWeights,
  saveWeights,
  getSettings,
  saveSettings,
  initializeDefaultData,
  clearAllData,
  triggerCSVDownload
} from './utils/storage';

export default function App() {
  // Navigation Track Tab system
  // 'home', 'calendar', 'library', 'weight', 'settings'
  const [activeTab, setActiveTab] = useState<'home' | 'calendar' | 'library' | 'weight' | 'settings'>('home');

  // Load app state
  const [foods, setFoods] = useState<Food[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [mealItems, setMealItems] = useState<MealItem[]>([]);
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [settings, setSettings] = useState<AppSettings>({ dailyCalorieGoal: 2800 });

  // Persistent Recent Foods tracker state (stored as string foodIds in list)
  const [recentFoodIds, setRecentFoodIds] = useState<string[]>([]);

  // Selected date in calendar screen (YYYY-MM-DD format) - Defaults to "2026-06-18" matching user context date
  const [selectedDate, setSelectedDate] = useState<string>('2026-06-18');

  // Shared Modals and Input Dialog States
  const [showEditGoalModal, setShowEditGoalModal] = useState(false);
  const [newGoalInput, setNewGoalInput] = useState<number | string>(2800);

  const [showAddMealModal, setShowAddMealModal] = useState(false);
  const [newMealName, setNewMealName] = useState('');
  const [mealNamePresetClicked, setMealNamePresetClicked] = useState<string | null>(null);

  // States for Adding Food to a specific Meal
  const [activeAddFoodMealId, setActiveAddFoodMealId] = useState<string | null>(null);
  const [foodSearchQuery, setFoodSearchQuery] = useState('');
  const [selectedFoodForQuantity, setSelectedFoodForQuantity] = useState<Food | null>(null);
  const [inputQuantity, setInputQuantity] = useState<string>('100');

  // Editing existing Meal Item Quantity properties
  const [editingMealItem, setEditingMealItem] = useState<MealItem | null>(null);
  const [editingQuantityInput, setEditingQuantityInput] = useState<string>('');

  // Toast notice helper states
  const [messageToast, setMessageToast] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // Custom non-blocking confirm dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Confirmations
  const [copyYesterdayConfirm, setCopyYesterdayConfirm] = useState(false);
  const [clearDataConfirm, setClearDataConfirm] = useState(false);

  // Creating food dialog in library
  const [showCreateFoodModal, setShowCreateFoodModal] = useState(false);
  const [foodForm, setFoodForm] = useState<{
    name: string;
    unit: ServingUnit;
    baseQuantity: number | string;
    calories: number | string;
    protein: number | string;
  }>({
    name: '',
    unit: 'Piece',
    baseQuantity: 1,
    calories: 70,
    protein: 6
  });
  // Duplicate alert modal overlay holding duplicate object references if duplicate food item matches name
  const [duplicateAlertFood, setDuplicateAlertFood] = useState<Food | null>(null);
  const [foodLibrarySearch, setFoodLibrarySearch] = useState('');

  // Daily weight states on dashboard screen
  const [showWeightQuickModal, setShowWeightQuickModal] = useState(false);
  const [quickWeightVal, setQuickWeightVal] = useState<string>('63.4');

  // Weight tracking logger values
  const [weightLogVal, setWeightLogVal] = useState<string>('63.4');
  const [weightLogDate, setWeightLogDate] = useState<string>('2026-06-18');

  // Initial bootstrap loads
  useEffect(() => {
    initializeDefaultData();
    setFoods(getFoods());
    setMeals(getMeals());
    setMealItems(getMealItems());
    setWeights(getWeights());
    
    const loadedSettings = getSettings();
    setSettings(loadedSettings);
    setNewGoalInput(loadedSettings.dailyCalorieGoal);

    // Initialise recent foods array securely from storage prefix namespaces
    const savedRecents = localStorage.getItem('cal_tracker_recent_foods');
    if (savedRecents) {
      setRecentFoodIds(JSON.parse(savedRecents));
    }
  }, []);

  // Show dynamic toast banner and hide after simple delay
  const triggerToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setMessageToast({ text, type });
    setTimeout(() => {
      setMessageToast(null);
    }, 4500);
  };

  // State Save synchronizers
  const handleUpdateFoodsState = (newFoods: Food[]) => {
    setFoods(newFoods);
    saveFoods(newFoods);
  };

  const handleUpdateMealsState = (newMeals: Meal[]) => {
    setMeals(newMeals);
    saveMeals(newMeals);
  };

  const handleUpdateMealItemsState = (newItems: MealItem[]) => {
    setMealItems(newItems);
    saveMealItems(newItems);
  };

  const handleUpdateWeightsState = (newWeights: WeightEntry[]) => {
    setWeights(newWeights);
    saveWeights(newWeights);
  };

  const handleSaveSettings = (newSet: AppSettings) => {
    setSettings(newSet);
    saveSettings(newSet);
  };

  const handleSaveRecentFoodIds = (ids: string[]) => {
    setRecentFoodIds(ids);
    localStorage.setItem('cal_tracker_recent_foods', JSON.stringify(ids));
  };

  // Active Date Meal Sum Calculations
  const selectedDateStats = useMemo(() => {
    // Collect all meals matching active selectedDate YYYY-MM-DD
    const daysMeals = meals.filter(m => m.date === selectedDate);
    const dayMealIds = daysMeals.map(m => m.id);
    const daysMealItems = mealItems.filter(mi => dayMealIds.includes(mi.mealId));

    let totalCals = 0;
    let totalProt = 0;

    daysMealItems.forEach(item => {
      totalCals += item.caloriesCalculated;
      totalProt += item.proteinCalculated;
    });

    // Rounded to the nearest whole integer for seamless layout alignment
    const roundedCals = Math.round(totalCals);
    const roundedProt = Math.round(totalProt);
    const remainingCals = settings.dailyCalorieGoal - roundedCals;

    return {
      mealsList: daysMeals,
      totalCalories: roundedCals,
      totalProtein: roundedProt,
      remainingCalories: remainingCals,
      percentOfGoal: Math.round((roundedCals / settings.dailyCalorieGoal) * 100) || 0
    };
  }, [meals, mealItems, selectedDate, settings.dailyCalorieGoal]);

  // Today specific calculations
  const todayStats = useMemo(() => {
    const todayStr = '2026-06-18'; // Absolute contextual current day
    const daysMeals = meals.filter(m => m.date === todayStr);
    const dayMealIds = daysMeals.map(m => m.id);
    const daysMealItems = mealItems.filter(mi => dayMealIds.includes(mi.mealId));

    let totalCals = 0;
    let totalProt = 0;

    daysMealItems.forEach(item => {
      totalCals += item.caloriesCalculated;
      totalProt += item.proteinCalculated;
    });

    const roundedCals = Math.round(totalCals);
    const roundedProt = Math.round(totalProt);
    const remainingCals = settings.dailyCalorieGoal - roundedCals;

    return {
      totalCalories: roundedCals,
      totalProtein: roundedProt,
      remainingCalories: remainingCals,
      percentOfGoal: Math.round((roundedCals / settings.dailyCalorieGoal) * 100) || 0
    };
  }, [meals, mealItems, settings.dailyCalorieGoal]);

  // Track weight statistics
  const weightStats = useMemo(() => {
    if (weights.length === 0) {
      return {
        current: null,
        changeYesterday: null,
        change7Days: null,
        sortedList: []
      };
    }

    // Chronologically sorted weights by date
    const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
    const currentEntry = sorted[sorted.length - 1];
    const currentW = currentEntry.weight;

    let changeYesterdayStr = '-';
    let change7DaysStr = '-';
    let isYesterdayUp = true;
    let is7DaysUp = true;

    // Check entry directly from yesterday or second most recent
    if (sorted.length >= 2) {
      const prevEntry = sorted[sorted.length - 2];
      const diffYesterday = currentW - prevEntry.weight;
      const formattedDiff = Math.abs(diffYesterday).toFixed(1);
      isYesterdayUp = diffYesterday >= 0;
      changeYesterdayStr = `${diffYesterday >= 0 ? '+' : '-'}${formattedDiff} kg`;
    }

    // Check entry from last 7 entries or elements matching within a 7-day range
    // Find earliest entry amongst the preceding dataset
    if (sorted.length >= 3) {
      const olderEntry = sorted[Math.max(0, sorted.length - 4)];
      const diff7Days = currentW - olderEntry.weight;
      const formattedDiff7 = Math.abs(diff7Days).toFixed(1);
      is7DaysUp = diff7Days >= 0;
      change7DaysStr = `${diff7Days >= 0 ? '+' : '-'}${formattedDiff7} kg`;
    }

    return {
      current: currentW,
      changeYesterday: changeYesterdayStr,
      change7Days: change7DaysStr,
      isYesterdayUp,
      is7DaysUp,
      sortedList: [...sorted].reverse() // show latest first in view tables
    };
  }, [weights]);

  // Search Results & Autocomplete rankings computed dynamically from current query
  const searchedFoods = useMemo(() => {
    const query = foodSearchQuery.toLowerCase().trim();
    if (!query) {
      // Sort primarily by usageCount descending
      return [...foods].sort((a, b) => b.usageCount - a.usageCount);
    }
    return foods
      .filter(f => f.name.toLowerCase().includes(query))
      .sort((a, b) => {
        // Boost matches based on frequency of use
        const aContains = a.name.toLowerCase().startsWith(query);
        const bContains = b.name.toLowerCase().startsWith(query);
        if (aContains && !bContains) return -1;
        if (!aContains && bContains) return 1;
        return b.usageCount - a.usageCount; // Fallback to frequency counts
      });
  }, [foods, foodSearchQuery]);

  // Foods sorted for Food Library viewer
  const libraryFoodsFiltered = useMemo(() => {
    const q = foodLibrarySearch.toLowerCase().trim();
    if (!q) {
      return [...foods].sort((a, b) => a.name.localeCompare(b.name));
    }
    return foods.filter(f => f.name.toLowerCase().includes(q));
  }, [foods, foodLibrarySearch]);

  // Generate calendar days for navigation tape (past 4 days, selectedDay, next 4 days)
  const calendarTapeDays = useMemo(() => {
    const tape = [];
    const baseDate = new Date(selectedDate + 'T12:00:00'); // set mid day to prevent timezone shift issues
    for (let i = -3; i <= 3; i++) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + i);
      const dayNum = d.getDate();
      const monthStr = d.toLocaleString('en-US', { month: 'short' }).toUpperCase();
      const fullDateStr = d.toISOString().split('T')[0];
      tape.push({
        num: dayNum,
        month: monthStr,
        fullDate: fullDateStr
      });
    }
    return tape;
  }, [selectedDate]);

  // Create meal action handler
  const handleCreateMeal = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newMealName.trim() || mealNamePresetClicked || 'Meal';
    const newMeal: Meal = {
      id: 'm-' + Date.now().toString(),
      name,
      date: selectedDate,
      createdAt: new Date().toISOString()
    };
    handleUpdateMealsState([...meals, newMeal]);
    setNewMealName('');
    setMealNamePresetClicked(null);
    setShowAddMealModal(false);
    triggerToast(`Created meal "${name}" successfully.`);
  };

  // Add food object selection trigger
  const handleSelectFoodToLog = (food: Food) => {
    setSelectedFoodForQuantity(food);
    // Guess default quantity
    setInputQuantity(String(food.baseQuantity));
  };

  // Live calculated metrics
  const liveCalculation = useMemo(() => {
    if (!selectedFoodForQuantity) return { calories: 0, protein: 0 };
    const qty = parseFloat(inputQuantity);
    if (isNaN(qty) || qty <= 0) return { calories: 0, protein: 0 };

    const multiplier = qty / selectedFoodForQuantity.baseQuantity;
    return {
      calories: parseFloat((selectedFoodForQuantity.calories * multiplier).toFixed(1)),
      protein: parseFloat((selectedFoodForQuantity.protein * multiplier).toFixed(1))
    };
  }, [selectedFoodForQuantity, inputQuantity]);

  // Log food inclusion save
  const handleSaveMealItem = () => {
    if (!selectedFoodForQuantity || !activeAddFoodMealId) return;
    const qty = parseFloat(inputQuantity);
    if (isNaN(qty) || qty <= 0) {
      triggerToast('Please enter a valid weight or piece count.', 'error');
      return;
    }

    const { calories, protein } = liveCalculation;

    const newItem: MealItem = {
      id: 'mi-' + Date.now().toString(),
      mealId: activeAddFoodMealId,
      foodId: selectedFoodForQuantity.id,
      quantity: qty,
      caloriesCalculated: calories,
      proteinCalculated: protein
    };

    // Update state
    handleUpdateMealItemsState([...mealItems, newItem]);

    // Update search priority weights usageCount
    const updatedFoods = foods.map(f => {
      if (f.id === selectedFoodForQuantity.id) {
        return { ...f, usageCount: f.usageCount + 1 };
      }
      return f;
    });
    handleUpdateFoodsState(updatedFoods);

    // Track recently used foods (maximum 10 entries stored chronologically)
    const filteredRecents = recentFoodIds.filter(id => id !== selectedFoodForQuantity.id);
    const newRecents = [selectedFoodForQuantity.id, ...filteredRecents].slice(0, 10);
    handleSaveRecentFoodIds(newRecents);

    // Reset modals
    setSelectedFoodForQuantity(null);
    setActiveAddFoodMealId(null);
    setFoodSearchQuery('');
    triggerToast(`Added ${qty}${selectedFoodForQuantity.unit === 'Piece' ? '' : selectedFoodForQuantity.unit !== 'Tablespoon' ? ' ' + selectedFoodForQuantity.unit.toLowerCase() + ' of' : ' tbsp of'} ${selectedFoodForQuantity.name}`);
  };

  // Edit log quantities directly
  const handleBeginEditMealItem = (item: MealItem) => {
    setEditingMealItem(item);
    setEditingQuantityInput(String(item.quantity));
  };

  const handleSaveEditMealItem = () => {
    if (!editingMealItem) return;
    const newQty = parseFloat(editingQuantityInput);
    if (isNaN(newQty) || newQty <= 0) {
      triggerToast('Please provide a valid entry quantity.', 'error');
      return;
    }

    // Find parent food info
    const foodRef = foods.find(f => f.id === editingMealItem.foodId);
    if (!foodRef) {
      triggerToast('Internal food record reference missing.', 'error');
      return;
    }

    const multiplier = newQty / foodRef.baseQuantity;
    const newCalsComputed = parseFloat((foodRef.calories * multiplier).toFixed(1));
    const newProtComputed = parseFloat((foodRef.protein * multiplier).toFixed(1));

    const updatedItems = mealItems.map(item => {
      if (item.id === editingMealItem.id) {
        return {
          ...item,
          quantity: newQty,
          caloriesCalculated: newCalsComputed,
          proteinCalculated: newProtComputed
        };
      }
      return item;
    });

    handleUpdateMealItemsState(updatedItems);
    setEditingMealItem(null);
    triggerToast('Updated serving quantity and metrics.');
  };

  const handleDeleteMealItem = (itemId: string) => {
    const updated = mealItems.filter(i => i.id !== itemId);
    handleUpdateMealItemsState(updated);
    triggerToast('Removed item from meal.');
  };

  const handleDeleteMeal = (mealId: string) => {
    setConfirmDialog({
      title: 'Confirm Removal',
      message: 'Delete this list item meal and all associated foods?',
      onConfirm: () => {
        const updatedMeals = meals.filter(m => m.id !== mealId);
        const updatedItems = mealItems.filter(i => i.mealId !== mealId);
        handleUpdateMealsState(updatedMeals);
        handleUpdateMealItemsState(updatedItems);
        triggerToast('Meal entry deleted.');
      }
    });
  };

  // Copy Yesterday's Entries
  const handleCopyYesterdayMeals = () => {
    // Generate yesterday target YYYY-MM-DD format string relative to currently selectedDate
    const base = new Date(selectedDate + 'T12:00:00');
    base.setDate(base.getDate() - 1);
    const yesterdayStr = base.toISOString().split('T')[0];

    const yesterdayMeals = meals.filter(m => m.date === yesterdayStr);
    
    if (yesterdayMeals.length === 0) {
      triggerToast(`No logged entries found on yesterday's date (${yesterdayStr}).`, 'error');
      setCopyYesterdayConfirm(false);
      return;
    }

    const runCloning = () => {
      // Begin bulk clones
      const clonedMeals: Meal[] = [];
      const clonedItems: MealItem[] = [];

      yesterdayMeals.forEach(meal => {
        const newMealId = 'm-' + Math.random().toString(36).substr(2, 9) + '-' + Date.now();
        clonedMeals.push({
          id: newMealId,
          name: meal.name,
          date: selectedDate,
          createdAt: new Date().toISOString()
        });

        // Get meal items belonging to original yesterday meal
        const matchedItems = mealItems.filter(i => i.mealId === meal.id);
        matchedItems.forEach(item => {
          clonedItems.push({
            id: 'mi-' + Math.random().toString(36).substr(2, 9) + '-' + Date.now(),
            mealId: newMealId,
            foodId: item.foodId,
            quantity: item.quantity,
            caloriesCalculated: item.caloriesCalculated,
            proteinCalculated: item.proteinCalculated
          });
        });
      });

      handleUpdateMealsState([...meals, ...clonedMeals]);
      handleUpdateMealItemsState([...mealItems, ...clonedItems]);
      setCopyYesterdayConfirm(false);
      triggerToast(`Cloned ${yesterdayMeals.length} meals from ${yesterdayStr} successfully.`);
    };

    // Check if food entries exist in current target day
    const alreadyHasMeals = meals.some(m => m.date === selectedDate);
    if (alreadyHasMeals) {
      setConfirmDialog({
        title: 'Confirm Copy',
        message: 'This selected day already has recorded meal slots. Copying yesterday will append duplicate meal boxes. Continue?',
        onConfirm: runCloning
      });
      setCopyYesterdayConfirm(false);
    } else {
      runCloning();
    }
  };

  // Create Food Items
  const handleCreateFoodItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = foodForm.name.trim();
    if (!cleanName) {
      triggerToast('Please provide a name.', 'error');
      return;
    }

    // Duplicate check casing match
    const duplicate = foods.find(f => f.name.toLowerCase().trim() === cleanName.toLowerCase());
    if (duplicate) {
      setDuplicateAlertFood(duplicate);
      return;
    }

    const nFood: Food = {
      id: 'f-' + Date.now().toString(),
      name: cleanName,
      unit: foodForm.unit,
      baseQuantity: Number(foodForm.baseQuantity) || 1,
      calories: Number(foodForm.calories) || 0,
      protein: Number(foodForm.protein) || 0,
      usageCount: 0,
      createdAt: new Date().toISOString()
    };

    handleUpdateFoodsState([...foods, nFood]);
    setShowCreateFoodModal(false);
    setFoodForm({ name: '', unit: 'Gram', baseQuantity: 100, calories: 150, protein: 10 });
    triggerToast(`Added "${cleanName}" safely to your private library.`);
  };

  const handleActionViewExistingFood = (food: Food) => {
    setFoodLibrarySearch(food.name);
    setDuplicateAlertFood(null);
    setShowCreateFoodModal(false);
    triggerToast(`Filtering on food items matching: "${food.name}"`);
  };

  const handleDeleteFoodFromLibrary = (foodId: string) => {
    const isUsed = mealItems.some(item => item.foodId === foodId);
    let confirmMsg = 'Remove this food item from your global search library?';
    if (isUsed) {
      confirmMsg = 'WARNING: This food item is currently used in logged meals. Deleting it from the library will not break past meal logs but will prevent you from selecting it in future meals. Proceed?';
    }

    setConfirmDialog({
      title: 'Delete from Library',
      message: confirmMsg,
      onConfirm: () => {
        const updated = foods.filter(f => f.id !== foodId);
        handleUpdateFoodsState(updated);
        triggerToast('Deleted food item from private library.');
      }
    });
  };

  // Logging weight
  const handleLogWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const weightNum = parseFloat(weightLogVal);
    if (isNaN(weightNum) || weightNum <= 0) {
      triggerToast('Please supply a valid weight entry.', 'error');
      return;
    }

    // Duplicate check: if a weight already logged for the calendar date, update it, else create new
    const existingIdx = weights.findIndex(w => w.date === weightLogDate);
    let newWeightsList = [...weights];

    if (existingIdx !== -1) {
      newWeightsList[existingIdx] = {
        ...newWeightsList[existingIdx],
        weight: weightNum
      };
      triggerToast(`Updated weight on ${weightLogDate} successfully to ${weightNum} kg`);
    } else {
      newWeightsList.push({
        id: 'w-' + Date.now().toString(),
        date: weightLogDate,
        weight: weightNum
      });
      triggerToast(`Logged weight ${weightNum} kg on ${weightLogDate}`);
    }

    handleUpdateWeightsState(newWeightsList);
  };

  // Log weight directly from dashboard daily card
  const handleQuickWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(quickWeightVal);
    if (isNaN(w) || w <= 0) {
      triggerToast('Please enter a valid weight parameter.', 'error');
      return;
    }
    const todayStr = '2026-06-18';
    const existingIdx = weights.findIndex(wt => wt.date === todayStr);
    let newWList = [...weights];

    if (existingIdx !== -1) {
      newWList[existingIdx] = { ...newWList[existingIdx], weight: w };
    } else {
      newWList.push({
        id: 'w-' + Date.now().toString(),
        date: todayStr,
        weight: w
      });
    }

    handleUpdateWeightsState(newWList);
    setShowWeightQuickModal(false);
    triggerToast(`Logged quick weight: ${w} kg today.`);
  };

  const handleDeleteWeightEntry = (id: string) => {
    setConfirmDialog({
      title: 'Delete Weight Log',
      message: 'Delete this historical weight record?',
      onConfirm: () => {
        const updated = weights.filter(w => w.id !== id);
        handleUpdateWeightsState(updated);
        triggerToast('Deleted weight weight entry.');
      }
    });
  };

  // Save modified calorie target
  const handleSaveCalorieGoal = () => {
    const val = Number(newGoalInput);
    if (isNaN(val) || val < 500 || val > 12000) {
      triggerToast('Calorie goals must fall inside standard ranges (500 to 12000 kcal).', 'error');
      return;
    }
    handleSaveSettings({ dailyCalorieGoal: val });
    setShowEditGoalModal(false);
    triggerToast(`Daily intake goal updated to ${val} kcal`);
  };

  // Exporters
  const handleExportFoods = () => {
    const headers = ['id', 'name', 'unit', 'baseQuantity', 'calories', 'protein', 'usageCount', 'createdAt'];
    const rows = foods.map(f => [
      f.id,
      f.name,
      f.unit,
      f.baseQuantity,
      f.calories,
      f.protein,
      f.usageCount,
      f.createdAt
    ]);
    triggerCSVDownload('foods.csv', headers, rows);
    triggerToast('Exported foods.csv successfully.');
  };

  const handleExportMeals = () => {
    // Flatten meals and meal items for comprehensive spreadsheets
    const headers = [
      'meal_id',
      'meal_name',
      'date',
      'item_id',
      'food_name',
      'quantity_logged',
      'serving_unit',
      'calories_calculated',
      'protein_calculated'
    ];
    
    const rows: any[][] = [];
    meals.forEach(m => {
      const activeItems = mealItems.filter(mi => mi.mealId === m.id);
      if (activeItems.length === 0) {
        rows.push([m.id, m.name, m.date, '', '', '', '', 0, 0]);
      } else {
        activeItems.forEach(item => {
          const foodRef = foods.find(f => f.id === item.foodId);
          rows.push([
            m.id,
            m.name,
            m.date,
            item.id,
            foodRef ? foodRef.name : 'Unknown food',
            item.quantity,
            foodRef ? foodRef.unit : 'unit',
            item.caloriesCalculated,
            item.proteinCalculated
          ]);
        });
      }
    });

    triggerCSVDownload('meals.csv', headers, rows);
    triggerToast('Exported meals logs to meals.csv successfully.');
  };

  const handleExportWeights = () => {
    const headers = ['id', 'date', 'weight_kg'];
    const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
    const rows = sorted.map(w => [w.id, w.date, w.weight]);
    triggerCSVDownload('weights.csv', headers, rows);
    triggerToast('Exported weight_history.csv successfully.');
  };

  // Master wipe reset offline storage keys
  const handleConfirmClearAllData = () => {
    clearAllData();
    localStorage.clear();
    setFoods([]);
    setMeals([]);
    setMealItems([]);
    setWeights([]);
    setSettings({ dailyCalorieGoal: 2800 });
    setRecentFoodIds([]);
    setClearDataConfirm(false);
    triggerToast('All data has been wiped from local disk storage.');
    // Force simple page reload to trigger clean setup state templates if user wishes
    setTimeout(() => {
       window.location.reload();
    }, 1200);
  };

  // Safe helper to get food information by ID
  const findFoodById = (id: string) => {
    return foods.find(f => f.id === id);
  };

  // SVG Weight trend calculated scaling
  const renderedWeightChartSVG = useMemo(() => {
    if (weights.length < 2) return null;

    // Sort ascending by date
    const sortedList = [...weights].sort((a, b) => a.date.localeCompare(b.date));
    
    // limit to most recent 10 logs for tidy visibility on responsive width
    const limitedList = sortedList.slice(-10);

    const values = limitedList.map(e => e.weight);
    const minW = Math.min(...values) - 0.5;
    const maxW = Math.max(...values) + 0.5;
    const range = maxW - minW || 1;

    // Layout configuration
    const width = 310;
    const height = 140;
    const paddingLeft = 32;
    const paddingRight = 10;
    const paddingTop = 15;
    const paddingBottom = 25;

    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;

    // Convert weights to coordinates
    const points = limitedList.map((entry, index) => {
      const x = paddingLeft + (index / (limitedList.length - 1)) * chartWidth;
      const pctY = (entry.weight - minW) / range;
      const y = paddingTop + chartHeight - pctY * chartHeight;
      return { x, y, entry };
    });

    // Create path strings
    let linePath = '';
    let areaPath = '';

    if (points.length > 0) {
      linePath = `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ');
      
      // Closing points for gradient area fill
      areaPath = `${linePath} L ${points[points.length - 1].x} ${paddingTop + chartHeight} L ${points[0].x} ${paddingTop + chartHeight} Z`;
    }

    return {
      width,
      height,
      points,
      linePath,
      areaPath,
      minW,
      maxW,
      paddingLeft,
      paddingTop,
      chartWidth,
      chartHeight,
      limitedList
    };
  }, [weights]);

  return (
    <div id="app-wrapper" className="min-h-screen bg-[#070707] py-6 px-4 flex flex-col items-center justify-center font-sans antialiased">
      
      {/* Dynamic Native Prompt Alert message box */}
      {messageToast && (
        <div 
          id="toast-notification"
          className={`fixed top-4 z-50 max-w-sm w-full mx-auto px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-3 animate-bounce ${
            messageToast.type === 'error' 
              ? 'bg-rose-950/90 border-rose-850 text-rose-200' 
              : messageToast.type === 'info'
                ? 'bg-sky-950/90 border-sky-850 text-sky-200'
                : 'bg-emerald-950/90 border-emerald-850 text-emerald-300'
          }`}
        >
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-xs font-medium">{messageToast.text}</p>
        </div>
      )}

      {/* Unified Frame Wrapper matching professional container layout design */}
      <div 
        id="sleek-app-frame" 
        className="w-full max-w-[430px] min-h-[820px] bg-[#0c0c0c] border border-zinc-800 rounded-[3rem] shadow-2xl flex flex-col overflow-hidden relative"
      >
        
        {/* Beautiful Mobile Header Ambient Notch Design */}
        <div className="w-full py-4 border-b border-[#1A1A1A] bg-[#0a0a0a] flex items-center px-6">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 block animate-pulse"></span>
            <span className="text-sm font-black tracking-widest text-[#00d492] uppercase">MACROLOG</span>
          </div>
        </div>

        {/* Display Current View Target Area */}
        <main className="flex-1 overflow-y-auto px-5 py-6">
          
          {/* 1. HOME VIEW */}
          {activeTab === 'home' && (
            <div id="view-home" className="space-y-6">
              
              {/* Heading Title strip */}
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-black text-zinc-100 tracking-tight">DASHBOARD</h2>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>

              {/* Goal Card layout */}
              <div id="card-goal" className="bg-[#121212] p-5 rounded-3xl border border-[#222222] hover:border-zinc-800 transition duration-150">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Daily Intake Target</span>
                    <div className="mt-1 text-3xl font-light text-zinc-100">
                      {settings.dailyCalorieGoal.toLocaleString()} <span className="text-sm text-zinc-500">kcal</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      setNewGoalInput(settings.dailyCalorieGoal);
                      setShowEditGoalModal(true);
                    }}
                    className="text-[10px] text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full outline-none font-bold tracking-wider hover:bg-emerald-500/20 active:scale-95 transition"
                  >
                    EDIT TARGET
                  </button>
                </div>
              </div>

              {/* Circular Daily Progress Card */}
              <div id="card-progress" className="bg-[#121212] p-6 rounded-3xl border border-[#222222] flex flex-col items-center">
                <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-4 self-start">Today's Intake Metrics</span>

                <div className="relative w-40 h-40 flex items-center justify-center my-3">
                  {/* Dynamic SVG Circular Dial */}
                  <svg className="w-full h-full -rotate-90">
                    <circle 
                      cx="80" 
                      cy="80" 
                      r="68" 
                      fill="none" 
                      stroke="#1e1e1e" 
                      strokeWidth="8" 
                    />
                    <circle 
                      cx="80" 
                      cy="80" 
                      r="68" 
                      fill="none" 
                      stroke={
                        todayStats.percentOfGoal > 100 
                          ? '#f97316' // Orange above target limits
                          : todayStats.percentOfGoal >= 80 
                            ? '#10b981' // Green on solid target
                            : '#fda4af' // Default pastel red/pink below range
                      } 
                      strokeWidth="8" 
                      strokeDasharray="427.25" 
                      strokeDashoffset={Math.max(0, 427.25 - (427.25 * Math.min(todayStats.percentOfGoal, 100)) / 100)} 
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center text-center">
                    <span className="text-3xl font-black text-zinc-100 tracking-tight">{todayStats.totalCalories}</span>
                    <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-black">kcal logged</span>
                    <span className={`text-[10px] mt-1 font-bold ${todayStats.percentOfGoal > 100 ? 'text-orange-400' : todayStats.percentOfGoal >= 80 ? 'text-emerald-400' : 'text-zinc-400'}`}>
                      {todayStats.percentOfGoal}% Goal
                    </span>
                  </div>
                </div>

                {/* Sub-grid readouts */}
                <div className="grid grid-cols-2 w-full mt-6 gap-2">
                  <div className="text-center p-3 bg-[#181818] rounded-2xl border border-zinc-900">
                    <div className="text-[9px] text-zinc-500 uppercase tracking-wider font-bold">Calories Remaining</div>
                    <div className={`text-lg font-bold mt-0.5 text-[#f4f4f4] ${todayStats.remainingCalories < 0 ? 'font-extrabold' : ''}`}>
                      {todayStats.remainingCalories} <span className="text-[10px] text-zinc-500 font-normal">kcal</span>
                    </div>
                  </div>
                  <div className="text-center p-3 bg-[#181818] rounded-2xl border border-zinc-900">
                    <div className="text-[9px] text-zinc-500 uppercase tracking-wider font-bold">Total Protein Intake</div>
                    <div className="text-lg font-bold text-zinc-200 mt-0.5">
                      {todayStats.totalProtein} <span className="text-[10px] text-zinc-500 font-normal">g</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Today's Weight Card with quick modal updates */}
              <div id="card-todays-weight" className="bg-[#121212] p-5 rounded-3xl border border-[#222222] flex justify-between items-center">
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Fast Weight Tracker</span>
                  <div className="text-2xl mt-0.5 font-bold text-zinc-200">
                    {weightStats.current ? `${weightStats.current} kg` : '-- kg'}
                    <span className="text-xs font-normal text-zinc-500 block ml-0.5">Context day value</span>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    const todayEntry = weights.find(w => w.date === '2026-06-18');
                    setQuickWeightVal(todayEntry ? String(todayEntry.weight) : (weightStats.current ? String(weightStats.current) : '63.4'));
                    setShowWeightQuickModal(true);
                  }}
                  className="w-12 h-12 rounded-2xl bg-[#1A1A1A] border border-zinc-800 hover:border-zinc-700 active:bg-zinc-800 flex items-center justify-center text-zinc-200 transition outline-none"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

            </div>
          )}

          {/* 2. CALENDAR ENTRIES VIEW */}
          {activeTab === 'calendar' && (
            <div id="view-calendar" className="space-y-6">
              
              {/* Header Titles */}
              <div className="flex justify-between items-center">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-widest">NUTRITION DIARY</span>
                  <h2 className="text-2xl font-black text-zinc-100 tracking-tight">MEAL LOGS</h2>
                </div>
                
                {/* Standard Inline Date Picker so you don't constrain users to simple buttons */}
                <input 
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) {
                      setSelectedDate(e.target.value);
                    }
                  }}
                  className="bg-[#1A1A1A] border border-zinc-800 text-base md:text-xs text-zinc-200 font-mono px-3 py-1.5 rounded-xl outline-none focus:border-emerald-500"
                />
              </div>

              {/* Horizontal Slider Tape Calendars */}
              <div className="bg-[#121212] p-3 rounded-2xl border border-zinc-900 flex justify-between gap-1">
                {calendarTapeDays.map((td, i) => {
                  const isCur = td.fullDate === selectedDate;
                  return (
                    <button
                      key={i}
                      onClick={() => setSelectedDate(td.fullDate)}
                      className={`flex-1 flex flex-col items-center justify-center py-2.5 rounded-xl transition ${
                        isCur
                          ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                          : 'bg-transparent border border-transparent text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      <span className={`text-base font-black ${isCur ? 'text-emerald-400' : 'text-zinc-300'}`}>
                        {td.num}
                      </span>
                      <span className="text-[8px] uppercase tracking-widest font-black mt-0.5">
                        {td.month}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Day Meals Container */}
              <div className="space-y-4">
                <div className="flex justify-between items-center pb-1">
                  <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Meal Blocks</h3>
                  <button
                    onClick={() => {
                      setNewMealName('');
                      setMealNamePresetClicked(null);
                      setShowAddMealModal(true);
                    }}
                    className="text-xs font-black text-emerald-400 flex items-center gap-1 bg-emerald-500/5 px-2.5 py-1 rounded-lg border border-emerald-500/10"
                  >
                    <Plus className="w-3.5 h-3.5" /> ADD MEAL
                  </button>
                </div>

                {selectedDateStats.mealsList.length === 0 ? (
                  <div className="p-8 bg-[#121212] rounded-3xl border border-zinc-900 text-center space-y-3">
                    <BookOpen className="w-8 h-8 text-zinc-500 mx-auto" />
                    <p className="text-zinc-400 text-xs">
                      {selectedDate === '2026-06-18' 
                        ? "No meals logged today. Tap Add Meal to get started." 
                        : "No meals logged on this date. Tap Add Meal to get started."}
                    </p>
                    <button
                      onClick={() => setShowAddMealModal(true)}
                      className="mt-2 text-xs bg-[#1a1a1a] border border-zinc-800 hover:bg-zinc-700 text-zinc-300 px-4 py-2 rounded-xl text-center"
                    >
                      + Quick Add Meal Box
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedDateStats.mealsList.map(meal => {
                      // Retrieve items loaded for this meal
                      const itemsMatchingMeal = mealItems.filter(item => item.mealId === meal.id);
                      
                      // Calculate individual totals
                      const totalCals = itemsMatchingMeal.reduce((sum, i) => sum + i.caloriesCalculated, 0);
                      const totalProt = itemsMatchingMeal.reduce((sum, i) => sum + i.proteinCalculated, 0);

                      return (
                        <div 
                          key={meal.id} 
                          className="bg-[#121212] rounded-3xl border border-zinc-900 overflow-hidden"
                        >
                          {/* Meal Header Block */}
                          <div className="p-4 bg-[#161616] border-b border-zinc-900 flex justify-between items-center">
                            <div>
                              <h4 className="text-sm font-black text-zinc-200">{meal.name}</h4>
                              <p className="text-[10px] text-zinc-500">
                                {itemsMatchingMeal.length} food item{itemsMatchingMeal.length === 1 ? '' : 's'}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              {/* Summary calculations pill */}
                              <div className="text-right">
                                <span className="text-xs font-black text-zinc-300">{Math.round(totalCals)} kcal</span>
                                <span className="text-[10px] text-zinc-500 block">{Math.round(totalProt)}g Prot</span>
                              </div>
                              <button
                                onClick={() => handleDeleteMeal(meal.id)}
                                className="p-1 px-2 text-zinc-600 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition"
                                title="Remove meal group"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* List of ingredients/foods logged inside the meal */}
                          <div className="p-4 space-y-3">
                            {itemsMatchingMeal.length === 0 ? (
                              <p className="text-[11px] text-zinc-500 italic pb-1">No foods added to this meal yet.</p>
                            ) : (
                              <div className="divide-y divide-zinc-900">
                                {itemsMatchingMeal.map(item => {
                                  const foodRef = findFoodById(item.foodId);
                                  return (
                                    <div key={item.id} className="py-2.5 first:pt-0 last:pb-0 flex justify-between items-center text-xs">
                                      <div className="flex-1 pr-2">
                                        <div className="font-bold text-zinc-300">
                                          {foodRef ? foodRef.name : 'Deleted Reference'}
                                        </div>
                                        <div className="text-[10px] text-zinc-500 mt-0.5">
                                          {item.quantity} {foodRef ? foodRef.unit : 'unit'} &bull; {Math.round(item.caloriesCalculated)} kcal
                                        </div>
                                      </div>
                                      
                                      <div className="flex items-center gap-2">
                                        <span className="text-[11px] font-mono font-bold text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                                          {Math.round(item.proteinCalculated)}g P
                                        </span>

                                        {/* Inline control actions */}
                                        <button
                                          onClick={() => handleBeginEditMealItem(item)}
                                          className="p-1 text-zinc-500 hover:text-zinc-300"
                                        >
                                          <Edit2 className="w-3 h-3" />
                                        </button>
                                        <button
                                          onClick={() => handleDeleteMealItem(item.id)}
                                          className="p-1 text-zinc-500 hover:text-rose-400"
                                        >
                                          <Trash className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Add Food trigger */}
                            <button
                              onClick={() => {
                                setFoodSearchQuery('');
                                setActiveAddFoodMealId(meal.id);
                              }}
                              className="w-full mt-2 py-2 border border-dashed border-zinc-800 rounded-xl text-zinc-500 text-xs font-bold uppercase tracking-wider hover:border-zinc-700 hover:text-zinc-300 transition"
                            >
                              + Add Food
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bottom day total summaries */}
              <div className="bg-[#121212] p-5 rounded-3xl border border-zinc-900 space-y-4">
                <h4 className="text-xs font-black tracking-wider uppercase text-zinc-400 border-b border-zinc-950 pb-2">Selected Date Summary</h4>
                
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="text-zinc-500">Goal:</div>
                    <div className="font-mono text-zinc-300">{settings.dailyCalorieGoal} kcal</div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-zinc-500">Calories Consumed:</div>
                    <div className="font-mono text-emerald-400 font-bold">{selectedDateStats.totalCalories} kcal</div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-zinc-500">Total Protein:</div>
                    <div className="font-mono text-zinc-300 font-bold mb-1">{selectedDateStats.totalProtein}g</div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-zinc-500">Calories Remaining:</div>
                    <div className="font-mono text-zinc-300">{selectedDateStats.remainingCalories} kcal</div>
                  </div>
                </div>
              </div>

              {/* Copy Yesterday's Entries widget */}
              <div className="pt-2">
                {copyYesterdayConfirm ? (
                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl space-y-3">
                    <p className="text-xs text-zinc-300">
                      Copy all meal names and ingredients from the previous day into this day?
                    </p>
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => setCopyYesterdayConfirm(false)}
                        className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider bg-zinc-800 text-zinc-400 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleCopyYesterdayMeals}
                        className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-500 text-black rounded-lg"
                      >
                        Yes, Copy Logs
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setCopyYesterdayConfirm(true)}
                    className="w-full bg-[#161616] hover:bg-[#1a1a1a] border border-zinc-800 text-zinc-300 py-3 rounded-2xl text-[10px] font-bold tracking-widest uppercase transition active:scale-[98%]"
                  >
                    COPY YESTERDAY'S MEALS
                  </button>
                )}
              </div>

            </div>
          )}

          {/* 3. FOOD LIBRARY VIEW */}
          {activeTab === 'library' && (
            <div id="view-library" className="space-y-6">
              
              {/* Heading */}
              <div className="flex justify-between items-center">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-widest">MASTER LIBRARY</span>
                  <h2 className="text-2xl font-black text-zinc-100 tracking-tight">FOOD ITEMS</h2>
                </div>
                <button
                  onClick={() => setShowCreateFoodModal(true)}
                  className="w-10 h-10 rounded-2xl bg-emerald-500 text-black flex items-center justify-center outline-none hover:bg-emerald-600 transition active:scale-95"
                  title="Create custom food"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

              {/* Description helper info box */}
              <p className="text-[11px] text-zinc-500 leading-relaxed font-light">
                Define the food parameters per typical weights or pieces. These become fully searchable lists when configuring active tracking days.
              </p>

              {/* Local Autocomplete search bar */}
              <div className="relative">
                <Search className="w-4 h-4 ml-3.5 absolute top-[13px] text-zinc-400" />
                <input
                  type="text"
                  placeholder="Query food catalog..."
                  value={foodLibrarySearch}
                  onChange={(e) => setFoodLibrarySearch(e.target.value)}
                  className="w-full bg-[#121212] text-zinc-100 border border-zinc-900 rounded-2xl py-2.5 pl-10 pr-4 text-base md:text-xs outline-none focus:border-zinc-700 transition"
                />
                {foodLibrarySearch && (
                  <button 
                    onClick={() => setFoodLibrarySearch('')}
                    className="absolute right-3.5 top-[11px] p-0.5 rounded-full bg-zinc-800 text-zinc-500 hover:text-zinc-200"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Entries list container */}
              <div className="space-y-2.5">
                {libraryFoodsFiltered.length === 0 ? (
                  <div className="p-10 bg-[#121212] rounded-3xl border border-zinc-900 text-center space-y-2">
                    <HelpCircle className="w-7 h-7 text-zinc-500 mx-auto" />
                    <p className="text-zinc-500 text-xs">
                      {foodLibrarySearch 
                        ? "No foods match this filter query." 
                        : "No foods added yet. Create your first food item."}
                    </p>
                    {!foodLibrarySearch && (
                      <button
                        onClick={() => setShowCreateFoodModal(true)}
                        className="text-xs bg-[#1A1A1A] text-zinc-300 border border-zinc-800 px-4 py-2 mt-2 rounded-xl"
                      >
                        + Create Eggs, Oats, Rice etc
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {libraryFoodsFiltered.map(food => (
                      <div 
                        key={food.id} 
                        className="bg-[#121212] p-4 rounded-2xl border border-zinc-900 flex justify-between items-center"
                      >
                        <div>
                          <h4 className="text-sm font-black text-zinc-200">{food.name}</h4>
                          <p className="text-[10px] text-zinc-500 mt-0.5 uppercase tracking-wide">
                            Base: {food.baseQuantity} {food.unit} &bull; {food.calories} kcal &bull; {food.protein}g Prot
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          {food.usageCount > 0 && (
                            <span className="text-[9px] bg-[#161616] text-zinc-500 px-2 py-0.5 rounded font-mono font-bold">
                              {food.usageCount}x logs
                            </span>
                          )}
                          <button
                            onClick={() => handleDeleteFoodFromLibrary(food.id)}
                            className="p-1.5 text-zinc-700 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition"
                            title="Delete food template"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}

          {/* 4. WEIGHT TRACKER VIEW */}
          {activeTab === 'weight' && (
            <div id="view-weight" className="space-y-6">
              
              {/* Header Title */}
              <div className="flex justify-between items-center">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-widest">BODYMETRICS</span>
                  <h2 className="text-2xl font-black text-zinc-100 tracking-tight">WEIGHT TRACKER</h2>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <Scale className="w-5 h-5" />
                </div>
              </div>

              {/* Dual Readout Grid Analytics Block */}
              <div className="grid grid-cols-2 gap-3.5">
                <div className="bg-[#121212] p-4 rounded-2xl border border-zinc-900">
                  <div className="text-[9px] font-black uppercase tracking-wider text-zinc-400">Change vs Yesterday</div>
                  <div className="text-lg font-bold mt-1 text-emerald-400 font-mono">
                    {weightStats.changeYesterday !== '-' ? (
                      <span className={weightStats.isYesterdayUp ? 'text-orange-400' : 'text-emerald-400'}>
                        {weightStats.changeYesterday}
                      </span>
                    ) : (
                      <span className="text-zinc-400">- kg</span>
                    )}
                  </div>
                </div>
                <div className="bg-[#121212] p-4 rounded-2xl border border-zinc-900">
                  <div className="text-[9px] font-black uppercase tracking-wider text-zinc-400">Change from 7 Days</div>
                  <div className="text-lg font-bold mt-1 text-emerald-400 font-mono">
                    {weightStats.change7Days !== '-' ? (
                      <span className={weightStats.is7DaysUp ? 'text-orange-400' : 'text-emerald-400'}>
                        {weightStats.change7Days}
                      </span>
                    ) : (
                      <span className="text-zinc-400">- kg</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Weight Graph Render System Block */}
              <div className="bg-[#121212] p-4 rounded-3xl border border-zinc-900">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] tracking-widest font-black uppercase text-zinc-500">Weight Trend Line</span>
                  <span className="text-[9px] text-zinc-600 font-mono">Latest 10 logs</span>
                </div>

                {weights.length < 2 ? (
                  <div className="h-[140px] bg-[#161616]/50 rounded-xl border border-dashed border-zinc-800 flex flex-col items-center justify-center text-center p-4">
                    <TrendingUp className="w-5 h-5 text-zinc-700 mb-1" />
                    <span className="text-[11px] text-zinc-500 max-w-[210px]">
                      Add at least 2 weight entries with different dates to build a visual trend chart.
                    </span>
                  </div>
                ) : (
                  renderedWeightChartSVG && (
                    <div className="w-full flex flex-col justify-center overflow-x-auto select-none mt-2">
                      <svg 
                        viewBox={`0 0 ${renderedWeightChartSVG.width} ${renderedWeightChartSVG.height}`}
                        className="w-full h-auto"
                      >
                        {/* Define gradients for a premium glow area */}
                        <defs>
                          <linearGradient id="glow-area-gradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="#10b981" stopOpacity="0.00" />
                          </linearGradient>
                        </defs>

                        {/* Y-axis grid guides */}
                        <line 
                          x1={renderedWeightChartSVG.paddingLeft} 
                          y1={renderedWeightChartSVG.paddingTop} 
                          x2={renderedWeightChartSVG.width - 10} 
                          y2={renderedWeightChartSVG.paddingTop} 
                          stroke="#181818" 
                          strokeWidth="1" 
                        />
                        <line 
                          x1={renderedWeightChartSVG.paddingLeft} 
                          y1={renderedWeightChartSVG.paddingTop + renderedWeightChartSVG.chartHeight / 2} 
                          x2={renderedWeightChartSVG.width - 10} 
                          y2={renderedWeightChartSVG.paddingTop + renderedWeightChartSVG.chartHeight / 2} 
                          stroke="#181818" 
                          strokeWidth="1" 
                        />
                        <line 
                          x1={renderedWeightChartSVG.paddingLeft} 
                          y1={renderedWeightChartSVG.paddingTop + renderedWeightChartSVG.chartHeight} 
                          x2={renderedWeightChartSVG.width - 10} 
                          y2={renderedWeightChartSVG.paddingTop + renderedWeightChartSVG.chartHeight} 
                          stroke="#222" 
                          strokeWidth="1.5" 
                        />

                        {/* Graph Plots */}
                        <path 
                          d={renderedWeightChartSVG.areaPath} 
                          fill="url(#glow-area-gradient)" 
                        />
                        <path 
                          d={renderedWeightChartSVG.linePath} 
                          fill="none" 
                          stroke="#10b981" 
                          strokeWidth="2.5" 
                          strokeLinecap="round" 
                        />

                        {/* Node markers */}
                        {renderedWeightChartSVG.points.map((p, idx) => (
                          <g key={idx}>
                            <circle 
                              cx={p.x} 
                              cy={p.y} 
                              r="4" 
                              fill="#121212" 
                              stroke="#10b981" 
                              strokeWidth="2" 
                            />
                            {/* Value text labels on end points */}
                            {(idx === 0 || idx === renderedWeightChartSVG.points.length - 1) && (
                              <text 
                                x={p.x} 
                                y={p.y - 8} 
                                fontSize="8" 
                                fontFamily="monospace" 
                                fontWeight="bold" 
                                fill="#aaa" 
                                textAnchor="middle"
                              >
                                {p.entry.weight}
                              </text>
                            )}
                          </g>
                        ))}

                        {/* Scaling Y axis labels */}
                        <text x="2" y={renderedWeightChartSVG.paddingTop + 6} fontSize="7" fill="#666" fontFamily="monospace">
                          {renderedWeightChartSVG.maxW.toFixed(1)}
                        </text>
                        <text x="2" y={renderedWeightChartSVG.paddingTop + renderedWeightChartSVG.chartHeight + 2} fontSize="7" fill="#666" fontFamily="monospace">
                          {renderedWeightChartSVG.minW.toFixed(1)}
                        </text>
                      </svg>

                      {/* Timeline dates at the base */}
                      <div className="flex justify-between mt-2 px-6 text-[8px] font-mono text-zinc-500">
                        <span>{renderedWeightChartSVG.limitedList[0].date.substring(5)}</span>
                        <span>{renderedWeightChartSVG.limitedList[renderedWeightChartSVG.limitedList.length - 1].date.substring(5)}</span>
                      </div>
                    </div>
                  )
                )}
              </div>

              {/* Direct Weight Logging Input Box */}
              <div className="bg-[#121212] p-5 rounded-3xl border border-zinc-900">
                <span className="text-[10px] tracking-widest font-black uppercase text-zinc-500 mb-3 block">Log Morning Weight</span>

                <form onSubmit={handleLogWeightSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[9px] block text-zinc-500 uppercase font-black mb-1">Target Log Date</label>
                      <input
                        type="date"
                        value={weightLogDate}
                        onChange={(e) => setWeightLogDate(e.target.value)}
                        className="w-full bg-[#1A1A1A] text-zinc-100 border border-zinc-800 rounded-xl py-2 px-3 text-base md:text-xs outline-none focus:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] block text-zinc-500 uppercase font-black mb-1">Weight Value (kg)</label>
                      <input
                        type="number"
                        step="any"
                        placeholder="e.g. 63.4"
                        value={weightLogVal}
                        onChange={(e) => setWeightLogVal(e.target.value)}
                        onFocus={(e) => e.target.select()}
                        className="w-full bg-[#1A1A1A] text-zinc-100 border border-zinc-800 rounded-xl py-2 px-3 text-base md:text-xs outline-none focus:border-zinc-700 font-mono"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-black text-xs uppercase py-3 rounded-2xl tracking-wider transition active:scale-[98%]"
                  >
                    Log Daily Weight
                  </button>
                </form>
              </div>

              {/* Historical entries */}
              <div className="space-y-2">
                <span className="text-[10px] tracking-widest font-black uppercase text-zinc-500 px-1">Log History</span>

                {weightStats.sortedList.length === 0 ? (
                  <p className="text-xs text-zinc-500 italic p-4 text-center bg-[#121212] rounded-2xl border border-zinc-900">
                    No weight entries yet.
                  </p>
                ) : (
                  <div className="max-h-[180px] overflow-y-auto space-y-1.5 pr-1 divide-y divide-zinc-950">
                    {weightStats.sortedList.map(item => (
                      <div 
                        key={item.id} 
                        className="flex justify-between items-center py-2 px-3 bg-[#121212] rounded-xl border border-zinc-950 text-xs text-zinc-300"
                      >
                        <span className="font-mono text-zinc-400">{item.date}</span>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-zinc-200">{item.weight} kg</span>
                          <button
                            onClick={() => handleDeleteWeightEntry(item.id)}
                            className="text-zinc-600 hover:text-rose-400 p-1"
                            title="Delete entry record"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}

          {/* 5. SETTINGS VIEW */}
          {activeTab === 'settings' && (
            <div id="view-settings" className="space-y-6">
              
              {/* Header Title */}
              <div className="flex justify-between items-center">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-widest">SETUP ENGINE</span>
                  <h2 className="text-2xl font-black text-zinc-100 tracking-tight">SETTINGS</h2>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <SettingsIcon className="w-5 h-5" />
                </div>
              </div>

              {/* Edit Targets Block */}
              <div className="bg-[#121212] p-5 rounded-3xl border border-zinc-900 space-y-4">
                <span className="text-[10px] tracking-widest font-black uppercase text-zinc-500 block">Personal Metrics Target</span>
                
                <div className="space-y-2">
                  <label className="text-[10px] block text-zinc-400 uppercase font-bold">Daily Intake Target (Calories)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="any"
                      value={newGoalInput}
                      onChange={(e) => setNewGoalInput(e.target.value)}
                      onFocus={(e) => e.target.select()}
                      className="flex-1 bg-[#1A1A1A] text-zinc-100 border border-zinc-800 rounded-xl py-2 px-3 text-base md:text-xs outline-none focus:border-zinc-700 font-mono"
                    />
                    <button
                      onClick={handleSaveCalorieGoal}
                      className="bg-emerald-500 hover:bg-emerald-600 text-black font-black text-xs px-4 rounded-xl transition"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>

              {/* CSV Exporters Block */}
              <div className="bg-[#121212] p-5 rounded-3xl border border-zinc-900 space-y-3.5">
                <span className="text-[10px] tracking-widest font-black uppercase text-zinc-500 block">Data Import / Export</span>
                
                <p className="text-[11px] text-zinc-500 leading-relaxed font-light">
                  Download database tables locally in standard CSV format. These can be imported directly into spreadsheets such as Excel or Google Sheets.
                </p>

                <div className="space-y-2 pt-1.5">
                  <button
                    onClick={handleExportFoods}
                    className="w-full flex items-center justify-between bg-[#1A1A1A] hover:bg-[#202020] border border-zinc-800 text-zinc-300 py-3 px-4 rounded-xl text-xs font-bold transition"
                  >
                    <span className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-emerald-400" />
                      Export Foods Library
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono">foods.csv</span>
                  </button>

                  <button
                    onClick={handleExportMeals}
                    className="w-full flex items-center justify-between bg-[#1A1A1A] hover:bg-[#202020] border border-zinc-800 text-zinc-300 py-3 px-4 rounded-xl text-xs font-bold transition"
                  >
                    <span className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-emerald-400" />
                      Export Meal Log Sheets
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono">meals.csv</span>
                  </button>

                  <button
                    onClick={handleExportWeights}
                    className="w-full flex items-center justify-between bg-[#1A1A1A] hover:bg-[#202020] border border-zinc-800 text-zinc-300 py-3 px-4 rounded-xl text-xs font-bold transition"
                  >
                    <span className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-emerald-400 text-glow" />
                      Export Weight History
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono">weights.csv</span>
                  </button>
                </div>
              </div>

              {/* Sandbox Wipe Data Box */}
              <div className="bg-[#121212] p-5 rounded-3xl border border-rose-950/40 space-y-3.5">
                <span className="text-[10px] tracking-widest font-black uppercase text-rose-400 block">Hazard Control</span>
                <p className="text-[11px] text-rose-300/60 leading-relaxed font-light">
                  This wipes all saved entries from your device's browser cache. This action is direct, instant, and entirely irreversible.
                </p>

                {clearDataConfirm ? (
                  <div className="mt-3 p-3 bg-rose-950/30 border border-rose-900/40 rounded-xl space-y-3">
                    <p className="text-[11px] font-bold text-rose-300 leading-normal">
                      Are you absolutely sure you want to clear all data? This clears your private library, weight logs, and daily food items.
                    </p>
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setClearDataConfirm(false)}
                        className="px-3 py-1.5 bg-zinc-800 text-zinc-300 hover:bg-zinc-700 text-[10px] font-bold rounded-lg uppercase"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmClearAllData}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold rounded-lg uppercase"
                      >
                        Yes, Wipe Everything
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setClearDataConfirm(true)}
                    className="w-full mt-1.5 bg-[#1C1111] hover:bg-[#241313] border border-rose-950 text-rose-400 py-3.5 rounded-xl text-xs font-black uppercase tracking-wider transition outline-none"
                  >
                    Clear All App Data
                  </button>
                )}
              </div>



            </div>
          )}

        </main>

        {/* ----------------- SUB INTERFACE SYSTEM SLOTS (MODALS & AUTOCEPTS) ----------------- */}

        {/* DIALOG 1: EDIT GENERAL GOAL CALORIE TARGET */}
        {showEditGoalModal && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6 animate-fade-in">
            <div className="w-full max-w-sm bg-[#121212] border border-zinc-800 rounded-[2.5rem] p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black uppercase tracking-widest text-[#F5F5F5]">Daily Calorie Goal</h3>
                <button 
                  onClick={() => setShowEditGoalModal(false)}
                  className="p-1 rounded-full hover:bg-zinc-800 text-zinc-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-zinc-500 block">Calorie Amount (kcal)</label>
                <input
                  type="number"
                  step="any"
                  value={newGoalInput}
                  onChange={(e) => setNewGoalInput(e.target.value)}
                  onFocus={(e) => e.target.select()}
                  className="w-full bg-[#1A1A1A] text-zinc-200 border border-zinc-800 rounded-xl py-2 px-3 text-base md:text-sm focus:border-zinc-700 outline-none font-mono"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditGoalModal(false)}
                  className="flex-1 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-[10px] uppercase tracking-wider rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveCalorieGoal}
                  className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 text-black font-black text-[10px] uppercase tracking-wider rounded-xl transition"
                >
                  Save Goal
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DIALOG 2: MEAL LOG QUICK CREATOR */}
        {showAddMealModal && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <div className="w-full max-w-sm bg-[#121212] border border-zinc-800 rounded-[2.5rem] p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black uppercase tracking-widest text-[#F5F5F5]">Create Meal</h3>
                <button 
                  onClick={() => setShowAddMealModal(false)}
                  className="p-1 rounded-full hover:bg-zinc-800 text-zinc-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateMeal} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-bold text-zinc-500 block">Custom Meal Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Snack, Post Workout, Midnight"
                    value={newMealName}
                    onChange={(e) => {
                      setNewMealName(e.target.value);
                      setMealNamePresetClicked(null);
                    }}
                    className="w-full bg-[#1A1A1A] text-[#F5F5F5] border border-zinc-800 rounded-xl py-2.5 px-3 text-base md:text-xs focus:border-zinc-700 outline-none"
                  />
                </div>

                {/* Preset suggestions tags as stated: Breakfast, Lunch, Dinner, Pre-work, Post-work, Snack */}
                <div className="space-y-1.5">
                  <span className="text-[9px] uppercase font-bold text-zinc-500 block">Recommendations</span>
                  <div className="flex flex-wrap gap-1.5">
                    {['Breakfast', 'Lunch', 'Dinner', 'Pre Workout', 'Post Workout', 'Evening Snack'].map(preset => {
                      const isSel = (newMealName === '' && mealNamePresetClicked === preset) || newMealName === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setNewMealName('');
                            setMealNamePresetClicked(preset);
                          }}
                          className={`text-[9px] px-2.5 py-1.5 rounded-lg border font-medium transition ${
                            isSel
                              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddMealModal(false)}
                    className="flex-1 py-3 bg-zinc-800 text-zinc-400 hover:text-zinc-200 font-bold text-[10px] uppercase tracking-wider rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 text-black font-extrabold text-[10px] uppercase tracking-wider rounded-xl transition"
                  >
                    Create
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* DIALOG 3: NESTED PANEL FOR SEARCHING FOODS FOR ADDACTIVE MEAL */}
        {activeAddFoodMealId && (
          <div className="absolute inset-0 bg-[#0c0c0c] z-45 flex flex-col p-6 overflow-y-auto">
            
            {/* Header row area */}
            <div className="flex items-center justify-between pb-4 border-b border-zinc-900 mb-4">
              <div>
                <span className="text-[9px] font-mono tracking-widest text-emerald-400 font-bold uppercase block">
                  MEAL LOG INTEGRATOR
                </span>
                <h3 className="text-xl font-black text-zinc-100 tracking-tight">Add Food Item</h3>
              </div>
              <button
                onClick={() => {
                  setActiveAddFoodMealId(null);
                  setSelectedFoodForQuantity(null);
                  setFoodSearchQuery('');
                }}
                className="w-8 h-8 rounded-full bg-[#1A1A1A] border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* If a specific food has already been clicked, prompt the serving quantity scale overlay */}
            {selectedFoodForQuantity ? (
              <div id="view-quantity-selector" className="space-y-6">
                
                <div role="contentinfo" className="bg-[#121212] p-5 rounded-3xl border border-zinc-900 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] tracking-widest text-[#10b981] uppercase font-black block">Selected Item</span>
                      <h4 className="text-lg font-black text-zinc-200 mt-0.5">{selectedFoodForQuantity.name}</h4>
                    </div>
                    <button
                      onClick={() => setSelectedFoodForQuantity(null)}
                      className="px-2 py-1 text-[9px] bg-zinc-900 text-zinc-400 rounded-lg hover:text-zinc-200 border border-zinc-800"
                    >
                      Back
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5 divide-x divide-zinc-950 text-xs">
                    <div>
                      <span className="text-[10px] text-zinc-500 font-mono">Template Serving:</span>
                      <p className="mt-1 font-bold text-zinc-200">
                        {selectedFoodForQuantity.baseQuantity} {selectedFoodForQuantity.unit}
                      </p>
                    </div>
                    <div className="pl-3.5">
                      <span className="text-[10px] text-zinc-500 font-mono">Template Metrics:</span>
                      <p className="mt-1 font-medium text-zinc-400">
                        {selectedFoodForQuantity.calories} kcal &bull; {selectedFoodForQuantity.protein}g P
                      </p>
                    </div>
                  </div>
                </div>

                {/* Input form */}
                <div className="p-5 bg-gradient-to-b from-[#121212] to-[#0A0A0A] rounded-3xl border border-zinc-900 space-y-5">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-black tracking-wider text-zinc-500 block">
                      Desired serving Quantity in {selectedFoodForQuantity.unit === 'Piece' ? 'Pieces' : selectedFoodForQuantity.unit}
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        step="any"
                        className="flex-1 bg-[#1A1A1A] text-zinc-100 border border-zinc-800 rounded-xl py-3 px-4 text-base md:text-sm font-bold focus:border-zinc-700 outline-none font-mono"
                        value={inputQuantity}
                        onChange={(e) => setInputQuantity(e.target.value)}
                        onFocus={(e) => e.target.select()}
                        placeholder="1.0"
                      />
                      <span className="text-zinc-500 text-sm font-bold pr-2 bg-transparent">
                        {selectedFoodForQuantity.unit}
                      </span>
                    </div>
                  </div>

                  {/* Dynamic calculations live indicator readout panel */}
                  <div role="status" className="bg-[#181818]/60 p-4 rounded-2xl border border-zinc-900 flex justify-between items-center">
                    <div>
                      <span className="text-[9px] uppercase text-zinc-500 font-bold block tracking-wider">Live Calories</span>
                      <span className="text-lg font-black text-emerald-400">{liveCalculation.calories} <span className="text-xs text-zinc-500 font-normal">kcal</span></span>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] uppercase text-zinc-500 font-bold block tracking-wider">Live Protein</span>
                      <span className="text-lg font-black text-zinc-200">{liveCalculation.protein} <span className="text-xs text-zinc-500 font-normal">g</span></span>
                    </div>
                  </div>
                </div>

                {/* Actions row */}
                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedFoodForQuantity(null)}
                    className="flex-1 py-3.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 rounded-2xl font-bold text-xs uppercase tracking-wider transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveMealItem}
                    className="flex-1 py-4 bg-emerald-500 hover:bg-emerald-600 text-black rounded-2xl font-black text-xs uppercase tracking-wider transition active:scale-[98%]"
                  >
                    Add To Meal
                  </button>
                </div>

              </div>
            ) : (
              <div className="space-y-4 flex-1 flex flex-col min-h-0">
                
                {/* Search query box */}
                <div className="relative shrink-0">
                  <Search className="w-4 h-4 ml-3.5 absolute top-[12px] text-zinc-400" />
                  <input
                    type="text"
                    placeholder="Search by food name..."
                    value={foodSearchQuery}
                    onChange={(e) => setFoodSearchQuery(e.target.value)}
                    className="w-full bg-[#121212] text-zinc-100 border border-zinc-900 rounded-2xl py-2 pl-11 pr-4 text-base md:text-xs outline-none focus:border-zinc-800 transition"
                  />
                  {foodSearchQuery && (
                    <button 
                      onClick={() => setFoodSearchQuery('')}
                      className="absolute right-3 top-[10px] p-0.5 rounded-full bg-zinc-800 text-zinc-400 hover:text-zinc-200"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Scroll container for selection list */}
                <div className="flex-1 overflow-y-auto pr-1 space-y-5 min-h-0 pt-2">
                  
                  {/* Category 1: Recent Foods (Only display when search is empty) */}
                  {!foodSearchQuery && (
                    <div className="space-y-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 block px-1">
                        Recent Foods
                      </span>
                      {recentFoodIds.length === 0 ? (
                        <p className="text-[10px] text-zinc-400 italic px-1 pt-1">
                          No recent logs recorded. Frequently used ingredients will automatically auto-populate here.
                        </p>
                      ) : (
                        <div className="flex flex-col gap-1 rounded-2xl bg-zinc-950/40 p-2.5 border border-zinc-950">
                          {recentFoodIds.map(fid => {
                            const found = findFoodById(fid);
                            if (!found) return null;
                            return (
                              <button
                                key={fid}
                                onClick={() => handleSelectFoodToLog(found)}
                                className="w-full py-2.5 px-3 rounded-xl hover:bg-[#121212] text-left flex justify-between items-center transition"
                              >
                                <span className="text-xs font-bold text-zinc-200">{found.name}</span>
                                <span className="text-[10px] text-zinc-400 font-mono bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                                  {found.baseQuantity} {found.unit === 'Piece' ? found.unit.toLowerCase() : found.unit.toLowerCase()}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Category 2: General / Searched Foods */}
                  <div className="space-y-2 flex-1 flex flex-col min-h-0">
                    <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 block px-1">
                      {foodSearchQuery ? 'Matching Results' : 'Supported Food Catalog'}
                    </span>

                    {searchedFoods.length === 0 ? (
                      <div className="p-8 text-center bg-[#121212] rounded-2xl border border-dashed border-zinc-800 space-y-2 mt-1">
                        <p className="text-xs text-zinc-500">
                          "No matching food found."
                        </p>
                        <button
                          onClick={() => {
                            // Populate creation field with current query and switch active view
                            setFoodForm({ name: foodSearchQuery, unit: 'Gram', baseQuantity: 100, calories: 150, protein: 10 });
                            setActiveAddFoodMealId(null);
                            setActiveTab('library');
                            setShowCreateFoodModal(true);
                          }}
                          className="mt-1.5 text-xs text-emerald-400 hover:underline inline-flex items-center gap-1 font-bold"
                        >
                          Create food item in Library <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1 animate-fade-in pb-4">
                        {searchedFoods.map(food => (
                          <button
                            key={food.id}
                            onClick={() => handleSelectFoodToLog(food)}
                            className="w-full text-left p-3.5 rounded-2xl bg-[#121212] border border-zinc-950 hover:border-zinc-800 flex justify-between items-center transition inline-block pointer"
                          >
                            <div>
                              <div className="text-xs font-bold text-zinc-200">{food.name}</div>
                              <div className="text-[9px] text-zinc-500 mt-1 uppercase tracking-wide">
                                Base: {food.baseQuantity} {food.unit}
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {food.usageCount > 0 && (
                                <span className="text-[9px] font-mono text-zinc-400 font-bold bg-[#181818] px-1.5 py-0.5 rounded border border-zinc-800">
                                  {food.usageCount} &bull; rank
                                </span>
                              )}
                              <span className="text-zinc-500 text-xs font-bold uppercase tracking-wider font-mono text-[9px] border border-zinc-800 px-2 py-1 rounded-xl">
                                Select
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                </div>

                <div className="shrink-0 pt-3 border-t border-zinc-900 bg-[#0c0c0c]">
                  <p className="text-[9px] text-zinc-600 font-mono text-center">
                    Note: Search is case-insensitive. Standard formulas sort items according to your custom usage statistics.
                  </p>
                </div>

              </div>
            )}

          </div>
        )}

        {/* DIALOG 4: MINIMAL NUMBER UNIT QUANTITY DIRECT EDIT MODAL INLINE */}
        {editingMealItem && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <div className="w-full max-w-sm bg-[#121212] border border-zinc-800 rounded-[2.5rem] p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black uppercase tracking-widest text-zinc-200">Edit Logged Serving</h3>
                <button 
                  onClick={() => setEditingMealItem(null)}
                  className="p-1 rounded-full hover:bg-zinc-800 text-zinc-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-[#181818] p-4 rounded-2xl border border-zinc-900">
                <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold block">Selected Product</span>
                <span className="text-xs font-bold text-zinc-300 block mt-1">
                  {findFoodById(editingMealItem.foodId)?.name || 'Food'}
                </span>
                <span className="text-[10px] text-zinc-500 block">
                  Original: {findFoodById(editingMealItem.foodId)?.baseQuantity} {findFoodById(editingMealItem.foodId)?.unit}
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-zinc-500 block">
                  New logged value in ({findFoodById(editingMealItem.foodId)?.unit})
                </label>
                <input
                  type="number"
                  step="any"
                  value={editingQuantityInput}
                  onChange={(e) => setEditingQuantityInput(e.target.value)}
                  onFocus={(e) => e.target.select()}
                  className="w-full bg-[#1A1A1A] text-zinc-100 border border-zinc-800 rounded-xl py-3 px-3 text-base md:text-sm outline-none focus:border-zinc-700 font-mono"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingMealItem(null)}
                  className="flex-1 py-3 bg-zinc-800 text-zinc-400 font-bold text-[10px] uppercase rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEditMealItem}
                  className="flex-1 py-3 bg-emerald-500 text-black font-extrabold text-[10px] uppercase rounded-xl"
                >
                  Update Item
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DIALOG 5: CREATE FOOD TEMPLATE IN LIBRARY FORM MODAL */}
        {showCreateFoodModal && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-6 mt-1">
            <div className="w-full max-w-sm bg-[#121212] border border-zinc-800 rounded-[2.5rem] p-6 space-y-4 max-h-[750px] overflow-y-auto">
              
              <div className="flex justify-between items-center pb-1">
                <h3 className="text-sm font-black uppercase tracking-widest text-[#F5F5F5]">New Custom Food</h3>
                <button 
                  onClick={() => {
                    setShowCreateFoodModal(false);
                    setDuplicateAlertFood(null);
                  }}
                  className="p-1 rounded-full hover:bg-zinc-800 text-zinc-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Duplicate Prevention warnings and view helpers overlay logic */}
              {duplicateAlertFood ? (
                <div role="alert" className="p-4 bg-orange-950/50 border border-orange-900/60 rounded-2xl text-center space-y-3.5 animate-fadeIn">
                  <AlertCircle className="w-8 h-8 text-orange-400 mx-auto" />
                  <div className="space-y-1">
                    <p className="text-xs font-black text-orange-300">Food item already exists.</p>
                    <p className="text-[10px] text-zinc-400">
                      An item matching "{foodForm.name}" was found in your library.
                    </p>
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setDuplicateAlertFood(null)}
                      className="flex-1 py-2 bg-zinc-900 border border-zinc-800 text-zinc-400 text-[9px] font-bold uppercase rounded-lg"
                    >
                      Change Name
                    </button>
                    <button
                      type="button"
                      onClick={() => handleActionViewExistingFood(duplicateAlertFood)}
                      className="flex-1 py-2 bg-emerald-500 text-black text-[9px] font-bold uppercase rounded-lg"
                    >
                      View Existing
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCreateFoodItemSubmit} className="space-y-3">
                  
                  <div className="space-y-1">
                    <label className="text-[9px] block text-zinc-500 uppercase font-black">Food Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Eggs, Whey, Almonds"
                      value={foodForm.name}
                      onChange={(e) => setFoodForm({ ...foodForm, name: e.target.value })}
                      className="w-full bg-[#1A1A1A] text-zinc-200 border border-zinc-800 rounded-xl py-2 px-3 text-base md:text-xs outline-none focus:border-zinc-700"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[9px] block text-[#9CA3AF] uppercase font-black mb-1">Serving Unit</label>
                      <select
                        value={foodForm.unit}
                        onChange={(e) => setFoodForm({ ...foodForm, unit: e.target.value as ServingUnit })}
                        className="w-full bg-[#1A1A1A] text-zinc-300 border border-zinc-800 rounded-xl py-2 px-2.5 text-base md:text-xs outline-none focus:border-zinc-700 font-sans"
                      >
                        <option value="Piece">Piece</option>
                        <option value="Gram">Gram</option>
                        <option value="Tablespoon">Tablespoon</option>
                        <option value="Cup">Cup</option>
                        <option value="Glass">Glass</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[9px] block text-[#9CA3AF] uppercase font-black mb-1">Base Quantity</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={foodForm.baseQuantity}
                        onChange={(e) => setFoodForm({ ...foodForm, baseQuantity: e.target.value })}
                        onFocus={(e) => e.target.select()}
                        className="w-full bg-[#1A1A1A] text-zinc-200 border border-zinc-800 rounded-xl py-2 px-3 text-base md:text-xs outline-none focus:border-zinc-700 font-mono"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[9px] block text-zinc-400 uppercase font-black mb-1">Base Calories</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        placeholder="kcal"
                        value={foodForm.calories}
                        onChange={(e) => setFoodForm({ ...foodForm, calories: e.target.value })}
                        onFocus={(e) => e.target.select()}
                        className="w-full bg-[#1A1A1A] text-zinc-200 border border-zinc-800 rounded-xl py-2 px-3 text-base md:text-xs outline-none focus:border-zinc-700 font-mono"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[9px] block text-zinc-400 uppercase font-black mb-1">Base Protein (g)</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        placeholder="grams"
                        value={foodForm.protein}
                        onChange={(e) => setFoodForm({ ...foodForm, protein: e.target.value })}
                        onFocus={(e) => e.target.select()}
                        className="w-full bg-[#1A1A1A] text-[#f4f4f4] border border-zinc-800 rounded-xl py-2 px-3 text-base md:text-xs outline-none focus:border-zinc-700 font-mono"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 pt-3">
                    <button
                      type="button"
                      onClick={() => setShowCreateFoodModal(false)}
                      className="flex-1 py-3 bg-zinc-800 text-zinc-400 text-[10px] font-black uppercase tracking-wider rounded-xl hover:text-zinc-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-3 bg-emerald-500 text-black text-[10px] font-black uppercase tracking-wider rounded-xl transition hover:bg-emerald-600 active:scale-95"
                    >
                      Save Template
                    </button>
                  </div>

                </form>
              )}
            </div>
          </div>
        )}

        {/* DIALOG 6: QUICK WEIGHT CARD CARD MODAL ON TODAY */}
        {showWeightQuickModal && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <div className="w-full max-w-sm bg-[#121212] border border-zinc-800 rounded-[2.5rem] p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black uppercase tracking-widest text-[#F5F5F5]">Log Today's Weight</h3>
                <button 
                  onClick={() => setShowWeightQuickModal(false)}
                  className="p-1 rounded-full hover:bg-zinc-800 text-zinc-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleQuickWeightSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-zinc-400 block">Weight in Kilograms (kg)</label>
                  <input
                    type="number"
                    step="any"
                    className="w-full bg-[#1A1A1A] text-zinc-200 border border-zinc-800 rounded-xl py-3 px-3 text-base md:text-sm focus:border-zinc-700 outline-none font-mono font-bold"
                    value={quickWeightVal}
                    placeholder="e.g. 63.4"
                    onChange={(e) => setQuickWeightVal(e.target.value)}
                    onFocus={(e) => e.target.select()}
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowWeightQuickModal(false)}
                    className="flex-1 py-3 bg-zinc-800 text-zinc-400 font-bold text-[10px] uppercase rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-emerald-500 text-black font-extrabold text-[10px] uppercase rounded-xl transition"
                  >
                    Update Weight
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* DIALOG 7: CUSTOM NON-BLOCKING CONFIRM DIALOG */}
        {confirmDialog && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <div className="w-full max-w-sm bg-[#121212] border border-zinc-900 rounded-[2.5rem] p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-400">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-black uppercase tracking-widest text-zinc-100">{confirmDialog.title}</h3>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed font-light">{confirmDialog.message}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDialog(null)}
                  className="flex-1 py-3 bg-zinc-800 text-zinc-400 font-bold text-[10px] uppercase tracking-wider rounded-xl hover:text-zinc-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    confirmDialog.onConfirm();
                    setConfirmDialog(null);
                  }}
                  className="flex-1 py-3 bg-rose-500 hover:bg-rose-600 text-black font-extrabold text-[10px] uppercase tracking-wider rounded-xl transition"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Tab Navigation controls (Home, Calendar, Library, Weights, Settings) */}
        <nav 
          id="bottom-tab-bar" 
          className="mt-auto bg-[#0a0a0a] border-t border-[#1a1a1a] px-3 py-4 flex justify-between items-center z-10 shrink-0"
        >
          {/* Item 1: Home */}
          <button
            onClick={() => setActiveTab('home')}
            className={`flex-1 py-2 flex flex-col items-center justify-center transition outline-none ${
              activeTab === 'home' ? 'text-emerald-400 font-bold scale-103' : 'text-zinc-600 hover:text-zinc-400'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[8px] uppercase tracking-wider font-semibold mt-1">Home</span>
          </button>

          {/* Item 2: Calendar */}
          <button
            onClick={() => setActiveTab('calendar')}
            className={`flex-1 py-2 flex flex-col items-center justify-center transition outline-none ${
              activeTab === 'calendar' ? 'text-emerald-400 font-bold scale-103' : 'text-zinc-600 hover:text-zinc-400'
            }`}
          >
            <CalendarIcon className="w-5 h-5" />
            <span className="text-[8px] uppercase tracking-wider font-semibold mt-1">Calendar</span>
          </button>

          {/* Item 3: Foods */}
          <button
            onClick={() => setActiveTab('library')}
            className={`flex-1 py-2 flex flex-col items-center justify-center transition outline-none ${
              activeTab === 'library' ? 'text-emerald-400 font-bold scale-103' : 'text-zinc-600 hover:text-zinc-400'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span className="text-[8px] uppercase tracking-wider font-semibold mt-1">Library</span>
          </button>

          {/* Item 4: Weight */}
          <button
            onClick={() => setActiveTab('weight')}
            className={`flex-1 py-2 flex flex-col items-center justify-center transition outline-none ${
              activeTab === 'weight' ? 'text-emerald-400 font-bold scale-103' : 'text-zinc-600 hover:text-zinc-400'
            }`}
          >
            <Scale className="w-5 h-5" />
            <span className="text-[8px] uppercase tracking-wider font-semibold mt-1">Weight</span>
          </button>

          {/* Item 5: Settings */}
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex-1 py-2 flex flex-col items-center justify-center transition outline-none ${
              activeTab === 'settings' ? 'text-emerald-400 font-bold scale-103' : 'text-zinc-600 hover:text-zinc-400'
            }`}
          >
            <SettingsIcon className="w-5 h-5" />
            <span className="text-[8px] uppercase tracking-wider font-semibold mt-1">Settings</span>
          </button>
        </nav>

      </div>

    </div>
  );
}
