import { createClient, type Session } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsYWNlaG9sZGVyIiwicm9sZSI6ImFub24iLCJpYXQiOjE2NDUxOTI4MDAsImV4cCI6MTk2MDc2ODgwMH0.placeholder'

// Check if using placeholder values
export const isConfigured = 
  supabaseUrl !== 'https://placeholder.supabase.co' && 
  !supabaseAnonKey.includes('placeholder')

export const supabase = createClient(supabaseUrl, supabaseAnonKey)


// ============ DEMO MODE ============
// A zero-setup local mode for visitors who just want to try the product:
// clicking “先体验一下” stores a flag and keeps profile + logs in this browser.
// Nothing here is used for signed-in accounts.

const DEMO_FLAG_KEY = 'nutrisnap:demo-mode'
const DEMO_LOGS_KEY = 'nutrisnap:demo-logs'
const DEMO_PROFILE_KEY = 'nutrisnap:demo-profile'

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage can be full or blocked; the demo keeps working for this page view.
  }
}

export function isDemoMode(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(DEMO_FLAG_KEY) === '1'
  } catch {
    return false
  }
}

function demoTodayAt(hours: number, minutes: number): string {
  const d = new Date()
  d.setHours(hours, minutes, 0, 0)
  return d.toISOString()
}

function createDemoProfile(): Profile {
  const now = new Date().toISOString()
  return {
    id: 'demo-profile',
    device_id: getDeviceId(),
    email: 'demo@nutrisnap.local',
    is_vip: true,
    vip_expiry: null,
    daily_calories_target: 2037,
    weight: 55,
    height: 164,
    age: 20,
    gender: '女',
    activity_level: '中度活动 (每周3-5次)',
    goal: '维持',
    body_fat: undefined,
    created_at: now,
    updated_at: now,
  }
}

function createDemoLogs(): FoodLog[] {
  const deviceId = getDeviceId()
  const seeds = [
    { food_name: '燕麦酸奶碗', calories: 380, protein: 18, carbs: 52, fat: 11, weight_g: 320, context_tag: '食堂', confidence: 0.92, at: [8, 12] },
    { food_name: '香煎鸡胸糙米饭', calories: 620, protein: 46, carbs: 68, fat: 18, weight_g: 420, context_tag: '食堂', confidence: 0.95, at: [12, 24] },
    { food_name: '希腊酸奶坚果杯', calories: 190, protein: 12, carbs: 14, fat: 9, weight_g: 180, context_tag: '便利店', confidence: 0.9, at: [15, 40] },
  ] as const

  return seeds
    .map((s, index) => ({
      id: `demo-seed-${index + 1}`,
      user_id: null,
      device_id: deviceId,
      image_url: null,
      food_name: s.food_name,
      calories: s.calories,
      protein: s.protein,
      carbs: s.carbs,
      fat: s.fat,
      weight_g: s.weight_g,
      context_tag: s.context_tag,
      confidence: s.confidence,
      created_at: demoTodayAt(s.at[0], s.at[1]),
    }))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
}

/** Enter the browser-local demo: seeds a sample day and never calls Supabase. */
export function enterDemoMode(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(DEMO_FLAG_KEY, '1')
  } catch {
    return
  }
  if (!readJson<Profile>(DEMO_PROFILE_KEY)) writeJson(DEMO_PROFILE_KEY, createDemoProfile())
  if (!readJson<FoodLog[]>(DEMO_LOGS_KEY)) writeJson(DEMO_LOGS_KEY, createDemoLogs())
}

export function leaveDemoMode(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(DEMO_FLAG_KEY)
  } catch {
    // ignore
  }
}

function getDemoProfile(): Profile {
  const existing = readJson<Profile>(DEMO_PROFILE_KEY)
  if (existing) return existing
  const profile = createDemoProfile()
  writeJson(DEMO_PROFILE_KEY, profile)
  return profile
}

function getDemoLogs(): FoodLog[] {
  const logs = readJson<FoodLog[]>(DEMO_LOGS_KEY)
  if (logs) return logs
  const seeded = createDemoLogs()
  writeJson(DEMO_LOGS_KEY, seeded)
  return seeded
}


// ============ AUTH FUNCTIONS ============

// Sign up with email and password
export async function signUp(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  })
  if (error) throw error
  return data
}

// Sign in with email and password
export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  if (error) throw error
  leaveDemoMode()
  return data
}

// Sign out
export async function signOut() {
  if (isDemoMode()) {
    leaveDemoMode()
    return
  }
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

// Get current user
export async function getUser() {
  if (isDemoMode()) return null
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

// Listen to auth state changes
export function onAuthStateChange(callback: (event: string, session: Session | null) => void) {
  return supabase.auth.onAuthStateChange(callback)
}


// ============ DATABASE TYPES ============

export interface Profile {
  id: string
  user_id?: string            // NEW: Link to auth.users
  device_id: string
  email?: string              // NEW: User email for display
  is_vip: boolean
  vip_expiry: string | null
  daily_calories_target: number
  
  // User body metrics
  weight: number           // kg
  height: number           // cm
  age: number
  gender: string           // '男' or '女'
  activity_level: string
  goal: string             // '增肌', '减脂', '维持'
  body_fat?: number | null // Optional body fat percentage
  
  created_at: string
  updated_at: string
}

export interface FoodLog {
  id: string
  user_id: string | null
  device_id: string
  image_url: string | null
  food_name: string
  calories: number
  protein: number
  carbs: number
  fat: number
  weight_g: number | null
  context_tag: string | null
  confidence: number
  created_at: string
}


// ============ DEVICE ID (Fallback for non-logged-in users) ============

export function getDeviceId(): string {
  if (typeof window === 'undefined') return ''
  
  let deviceId = localStorage.getItem('nutrisnap_device_id')
  if (!deviceId) {
    deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    localStorage.setItem('nutrisnap_device_id', deviceId)
  }
  return deviceId
}


// ============ PROFILE FUNCTIONS ============

// Get or create user profile (supports both auth users and anonymous device users)
export async function getUserProfile(): Promise<Profile | null> {
  if (isDemoMode()) return getDemoProfile()
  const deviceId = getDeviceId()
  
  // First, check if user is logged in
  const user = await getUser()
  
  if (user) {
    // Logged-in user: first try to fetch by user_id
    const { data: existingByUser } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()
    
    if (existingByUser) return existingByUser
    
    // Fallback: check if there's a profile by device_id (from before login)
    const { data: existingByDevice, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('device_id', deviceId)
      .maybeSingle()
    
    void error
    
    if (existingByDevice) {
      // Link this profile to the authenticated user
      const { data: updated, error: updateError } = await supabase
        .from('profiles')
        .update({ user_id: user.id, email: user.email })
        .eq('id', existingByDevice.id)
        .select()
        .maybeSingle()
      
      void updateError
      return updated || existingByDevice
    }
    
    // Create new profile for authenticated user
    const { data: newProfile } = await supabase
      .from('profiles')
      .insert({ 
        user_id: user.id,
        device_id: deviceId,
        email: user.email
      })
      .select()
      .maybeSingle()
    
    return newProfile
  } else {
    // Anonymous user: use device_id
    const { data: existing } = await supabase
      .from('profiles')
      .select('*')
      .eq('device_id', deviceId)
      .maybeSingle()  // Use maybeSingle to avoid error if not found
    
    if (existing) return existing
    
    // Create new anonymous profile
    const { data: newProfile } = await supabase
      .from('profiles')
      .insert({ device_id: deviceId })
      .select()
      .single()
    
    return newProfile
  }
}

/** Persist profile changes for both real accounts and the local demo. */
export async function updateUserProfile(patch: Partial<Profile>): Promise<Profile | null> {
  if (isDemoMode()) {
    const next = { ...getDemoProfile(), ...patch, updated_at: new Date().toISOString() }
    writeJson(DEMO_PROFILE_KEY, next)
    return next
  }

  const profile = await getUserProfile()
  if (!profile) return null

  const { data, error } = await supabase
    .from('profiles')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', profile.id)
    .select()
    .maybeSingle()

  if (error) throw error
  return data
}

// Link anonymous profile to authenticated user (call after login)
export async function linkProfileToUser(userId: string, email: string): Promise<void> {
  const deviceId = getDeviceId()
  
  // Check if there's an existing anonymous profile
  const { data: anonProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('device_id', deviceId)
    .is('user_id', null)
    .maybeSingle()
  
  if (anonProfile) {
    // Link the anonymous profile to this user
    await supabase
      .from('profiles')
      .update({ user_id: userId, email })
      .eq('id', anonProfile.id)
  }
}


// ============ FOOD LOG FUNCTIONS ============

export async function saveFoodLog(log: Omit<FoodLog, 'id' | 'created_at' | 'user_id'>) {
  if (isDemoMode()) {
    const entry: FoodLog = {
      ...log,
      id: `demo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      user_id: null,
      created_at: new Date().toISOString(),
    }
    writeJson(DEMO_LOGS_KEY, [entry, ...getDemoLogs()])
    return entry
  }

  const user = await getUser()
  
  const { data, error } = await supabase
    .from('logs')
    .insert({
      ...log,
      user_id: user?.id || null
    })
    .select()
    .single()
  
  if (error) throw error
  return data
}

export async function getTodayLogs(): Promise<FoodLog[]> {
  if (isDemoMode()) {
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    const startIso = start.toISOString()
    return getDemoLogs().filter((log) => log.created_at >= startIso)
  }

  const user = await getUser()
  const deviceId = getDeviceId()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  let query = supabase
    .from('logs')
    .select('*')
    .gte('created_at', today.toISOString())
    .order('created_at', { ascending: false })
  
  if (user) {
    query = query.eq('user_id', user.id)
  } else {
    query = query.eq('device_id', deviceId)
  }
  
  const { data } = await query
  return data || []
}


// ============ STORAGE FUNCTIONS ============

export async function uploadFoodImage(file: File): Promise<string | null> {
  if (isDemoMode()) return null
  const user = await getUser()
  const folder = user?.id || getDeviceId()
  const fileName = `${folder}/${Date.now()}_${file.name}`
  
  const { data, error } = await supabase.storage
    .from('food-images')
    .upload(fileName, file)
  
  if (error) {
    console.error('Upload error:', error)
    return null
  }
  
  const { data: { publicUrl } } = supabase.storage
    .from('food-images')
    .getPublicUrl(data.path)
  
  return publicUrl
}
