'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function getApplications() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data, error } = await supabase
    .from('applications')
    .select('*, application_images(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data
}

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

  // Delete removed images from storage + DB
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

  // Insert new images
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

  // Get all image paths first to remove from storage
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