import { getApplications } from './actions'
import DashboardClient from './components/dashboardClient'
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const applications = await getApplications()

  return <DashboardClient applications={applications} />
}