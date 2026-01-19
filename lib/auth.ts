import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function getUser() {
  const supabase = await createClient()
  if (!supabase) {
    return null
  }
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function requireAuth() {
  const user = await getUser()
  if (!user) {
    redirect('/auth')
  }
  return user
}

export async function getUserProfile(userId: string) {
  const supabase = await createClient()
  if (!supabase) {
    return null
  }
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  return profile
}

export async function getUserSubscription(userId: string) {
  const supabase = await createClient()
  if (!supabase) {
    return null
  }
  const { data: subscription } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .single()

  return subscription
}

export async function isUserPro(userId: string): Promise<boolean> {
  const subscription = await getUserSubscription(userId)
  return subscription?.status === 'active' || subscription?.status === 'trialing'
}
