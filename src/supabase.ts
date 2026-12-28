/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!url || !key) throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. See README.')

export const supabase = createClient(url, key)

export type List = { id: string; name: string; user_id: string; list_members: { user_id: string; label: string }[] }
export type Item = { id: string; list_id: string; text: string; done: boolean; due_date: string | null; position: number }
