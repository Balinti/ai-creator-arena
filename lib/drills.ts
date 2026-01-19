import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export interface Drill {
  id: string
  title: string
  prompt: string
  constraints: {
    maxWords?: number
    minWords?: number
    requiredElements?: string[]
    forbiddenWords?: string[]
    tone?: string
    genre?: string
  }
  rubric: Record<string, string>
  starts_at: string
  ends_at: string
  status: 'active' | 'completed' | 'upcoming'
  created_at: string
}

export async function getActiveDrill(): Promise<Drill | null> {
  const supabase = await createClient()
  if (!supabase) {
    return null
  }
  const now = new Date().toISOString()

  const { data, error } = await supabase
    .from('drills')
    .select('*')
    .eq('status', 'active')
    .lte('starts_at', now)
    .gte('ends_at', now)
    .order('starts_at', { ascending: false })
    .limit(1)
    .single()

  if (error || !data) {
    // Fallback: get any active drill
    const { data: fallback } = await supabase
      .from('drills')
      .select('*')
      .eq('status', 'active')
      .order('starts_at', { ascending: false })
      .limit(1)
      .single()

    return fallback as Drill | null
  }

  return data as Drill
}

export async function getDrillById(id: string): Promise<Drill | null> {
  const supabase = await createClient()
  if (!supabase) {
    return null
  }

  const { data } = await supabase
    .from('drills')
    .select('*')
    .eq('id', id)
    .single()

  return data as Drill | null
}

// Default drill to seed the database
export const DEFAULT_DRILL: Omit<Drill, 'id' | 'created_at'> = {
  title: 'The Constraint Challenge',
  prompt: `Write a short story or scene where a character faces an unexpected choice. The catch? You must incorporate the following elements naturally into your narrative:

1. A specific color that appears at least three times
2. A sound that the character notices
3. A physical object that holds significance

Your writing should create tension and reveal something about your character's personality through their choice.`,
  constraints: {
    maxWords: 500,
    minWords: 150,
    requiredElements: ['a color mentioned 3+ times', 'a described sound', 'a significant object'],
    tone: 'literary',
  },
  rubric: {
    clarity: 'Is the narrative easy to follow? Are the sentences well-constructed?',
    voice_consistency: 'Does the writing maintain a consistent tone and style throughout?',
    constraint_adherence: 'Were all required elements incorporated naturally?',
    originality: 'Does the piece show creative thinking and fresh perspectives?',
    edit_quality: 'If edited, did the revisions improve the overall quality?',
  },
  starts_at: new Date().toISOString(),
  ends_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 1 week from now
  status: 'active',
}

export async function seedDefaultDrill(): Promise<{ success: boolean; drill?: Drill; error?: string }> {
  try {
    const adminClient = createAdminClient()
    if (!adminClient) {
      return { success: false, error: 'Supabase not configured' }
    }

    // Check if any active drill exists
    const { data: existing } = await adminClient
      .from('drills')
      .select('id')
      .eq('status', 'active')
      .limit(1)

    if (existing && existing.length > 0) {
      return {
        success: true,
        error: 'Active drill already exists',
      }
    }

    // Insert the default drill
    const { data, error } = await adminClient
      .from('drills')
      .insert(DEFAULT_DRILL)
      .select()
      .single()

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true, drill: data as Drill }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}
