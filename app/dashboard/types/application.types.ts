export type Application = {
  id: string
  user_id: string
  company_name: string
  job_title: string
  description: string | null
  status: string
  origin: string | null
  thumbnail_url: string | null
  created_at: string
  updated_at: string
  application_images?: ApplicationImage[]
}

export type ApplicationImage = {
  id: string
  application_id: string
  url: string
  path: string
  created_at: string
}