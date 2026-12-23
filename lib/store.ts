import { create } from 'zustand'

export interface RecognizedFood {
  name: string
  weight_g: number
  calories: number
  protein: number
  carbs: number
  fat: number
  confidence: number
  tips: string
}

interface AppState {
  // Usage tracking for paywall
  dailyUsageCount: number
  lastUsageDate: string
  isVIP: boolean
  
  // Current food recognition result
  resultId: number
  currentFoods: RecognizedFood[]
  currentImageUrl: string | null
  currentContext: string | null
  
  // Today's totals
  todayCalories: number
  todayProtein: number
  todayCarbs: number
  todayFat: number
  caloriesTarget: number
  
  // Macro targets (from profile calculations)
  proteinTarget: number
  carbsTarget: number
  fatTarget: number
  
  // Actions
  incrementUsage: () => void
  setVIP: (status: boolean) => void
  setFoodResult: (foods: RecognizedFood[], imageUrl: string | null, context: string | null) => void
  clearFoodResult: () => void
  updateTodayTotals: (calories: number, protein: number, carbs: number, fat: number) => void
  setCaloriesTarget: (target: number) => void
  setMacroTargets: (protein: number, carbs: number, fat: number) => void
}

export const useAppStore = create<AppState>((set, get) => ({
  // Initial state
  dailyUsageCount: 0,
  lastUsageDate: new Date().toDateString(),
  isVIP: false,
  
  resultId: 0,
  currentFoods: [],
  currentImageUrl: null,
  currentContext: null,
  
  todayCalories: 0,
  todayProtein: 0,
  todayCarbs: 0,
  todayFat: 0,
  caloriesTarget: 2000,
  
  // Macro targets - will be updated from profile
  proteinTarget: 66,  // Default for 55kg 维持
  carbsTarget: 316,
  fatTarget: 57,
  
  // Actions
  incrementUsage: () => {
    const today = new Date().toDateString()
    const state = get()
    
    // Reset count if new day
    if (state.lastUsageDate !== today) {
      set({ dailyUsageCount: 1, lastUsageDate: today })
    } else {
      set({ dailyUsageCount: state.dailyUsageCount + 1 })
    }
  },
  
  setVIP: (status: boolean) => set({ isVIP: status }),
  
  setFoodResult: (foods, imageUrl, context) => set((state) => ({
    currentFoods: foods,
    currentImageUrl: imageUrl,
    currentContext: context,
    resultId: state.resultId + 1
  })),
  
  clearFoodResult: () => set({
    currentFoods: [],
    currentImageUrl: null,
    currentContext: null
  }),
  
  updateTodayTotals: (calories, protein, carbs, fat) => set({
    todayCalories: calories,
    todayProtein: protein,
    todayCarbs: carbs,
    todayFat: fat
  }),
  
  setCaloriesTarget: (target) => set({ caloriesTarget: target }),
  
  setMacroTargets: (protein, carbs, fat) => set({
    proteinTarget: protein,
    carbsTarget: carbs,
    fatTarget: fat
  })
}))

// Helper to check if paywall should show
export function shouldShowPaywall(): boolean {
  const { dailyUsageCount, isVIP } = useAppStore.getState()
  return dailyUsageCount >= 3 && !isVIP
}
