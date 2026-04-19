'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ApplicationsParams = {
  search?: string
  status?: string
  dateFrom?: string
  dateTo?: string
  page?: number
  pageSize?: number
}

export type ApplicationsResult = {
  data: any[]
  total: number
}

export type StatCounts = {
  total: number
  today: number
  applied: number
  interview: number
  offer: number
  rejected: number
  ghosted: number
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export async function getApplications(params: ApplicationsParams = {}): Promise<ApplicationsResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { data: [], total: 0 }

  const search   = params.search   ?? ''
  const status   = params.status   ?? 'All'
  const dateFrom = params.dateFrom ?? ''
  const dateTo   = params.dateTo   ?? ''
  const page     = params.page     ?? 1
  const pageSize = params.pageSize ?? 10

  // Build shared filter helper to avoid duplicating conditions
  const applyFilters = (q: any) => {
    if (search.trim()) {
      q = q.or(`company_name.ilike.%${search}%,job_title.ilike.%${search}%,origin.ilike.%${search}%`)
    }
    if (status && status !== 'All') {
      q = q.eq('status', status)
    }
    if (dateFrom) {
      q = q.gte('created_at', `${dateFrom}T00:00:00`)
      q = q.lte('created_at', dateTo ? `${dateTo}T23:59:59` : `${dateFrom}T23:59:59`)
    }
    return q
  }

  const countQuery = applyFilters(
    supabase.from('applications').select('*', { count: 'exact', head: true }).eq('user_id', user.id)
  )

  const from = (page - 1) * pageSize
  const dataQuery = applyFilters(
    supabase
      .from('applications')
      .select('*, application_images(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
  ).range(from, from + pageSize - 1)

  const [{ count, error: countError }, { data, error: dataError }] = await Promise.all([
    countQuery,
    dataQuery,
  ])

  if (countError) throw new Error(countError.message)
  if (dataError)  throw new Error(dataError.message)

  return { data: data ?? [], total: count ?? 0 }
}

export async function getApplicationStats(): Promise<StatCounts> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { total: 0, today: 0, applied: 0, interview: 0, offer: 0, rejected: 0, ghosted: 0 }

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const todayEnd = new Date()
  todayEnd.setHours(23, 59, 59, 999)

  const byStatus = (s: string) =>
    supabase.from('applications').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', s)

  const [total, today, applied, interview, offer, rejected, ghosted] = await Promise.all([
    supabase.from('applications').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
    supabase.from('applications').select('*', { count: 'exact', head: true }).eq('user_id', user.id)
      .gte('created_at', todayStart.toISOString())
      .lte('created_at', todayEnd.toISOString()),
    byStatus('Applied'),
    byStatus('Interview'),
    byStatus('Offer'),
    byStatus('Rejected'),
    byStatus('Ghosted'),
  ])

  return {
    total:     total.count     ?? 0,
    today:     today.count     ?? 0,
    applied:   applied.count   ?? 0,
    interview: interview.count ?? 0,
    offer:     offer.count     ?? 0,
    rejected:  rejected.count  ?? 0,
    ghosted:   ghosted.count   ?? 0,
  }
}

// ---------------------------------------------------------------------------
// Mutations (unchanged)
// ---------------------------------------------------------------------------

export async function createApplication(formData: {
  company_name: string
  job_title: string
  description: string
  status: string
  origin: string
  thumbnail_url: string | null
  imageFiles: { url: string; path: string }[]
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data: app, error } = await supabase
    .from('applications')
    .insert({
      user_id: user.id,
      company_name: formData.company_name,
      job_title: formData.job_title,
      description: formData.description || null,
      status: formData.status,
      origin: formData.origin || null,
      thumbnail_url: formData.thumbnail_url,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)

  if (formData.imageFiles.length > 0) {
    const { error: imgError } = await supabase
      .from('application_images')
      .insert(formData.imageFiles.map(f => ({
        application_id: app.id,
        url: f.url,
        path: f.path,
      })))
    if (imgError) throw new Error(imgError.message)
  }

  revalidatePath('/dashboard')
  return app
}

export async function updateApplication(id: string, formData: {
  company_name: string
  job_title: string
  description: string
  status: string
  origin: string
  thumbnail_url: string | null
  newImageFiles: { url: string; path: string }[]
  deletedImageIds: string[]
  deletedImagePaths: string[]
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('applications')
    .update({
      company_name: formData.company_name,
      job_title: formData.job_title,
      description: formData.description || null,
      status: formData.status,
      origin: formData.origin || null,
      thumbnail_url: formData.thumbnail_url,
    })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw new Error(error.message)

  if (formData.deletedImagePaths.length > 0) {
    await supabase.storage
      .from('application-images')
      .remove(formData.deletedImagePaths)
  }
  if (formData.deletedImageIds.length > 0) {
    await supabase
      .from('application_images')
      .delete()
      .in('id', formData.deletedImageIds)
  }
  if (formData.newImageFiles.length > 0) {
    await supabase
      .from('application_images')
      .insert(formData.newImageFiles.map(f => ({
        application_id: id,
        url: f.url,
        path: f.path,
      })))
  }

  revalidatePath('/dashboard')
}

export async function deleteApplication(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data: images } = await supabase
    .from('application_images')
    .select('path')
    .eq('application_id', id)

  if (images && images.length > 0) {
    await supabase.storage
      .from('application-images')
      .remove(images.map(i => i.path))
  }

  const { error } = await supabase
    .from('applications')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw new Error(error.message)
  revalidatePath('/dashboard')
}