import { getApplications, getApplicationStats } from './actions'
import DashboardClient from './components/dashboardClient'
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'

type SearchParams = {
  search?: string
  status?: string
  dateFrom?: string
  dateTo?: string
  page?: string
  pageSize?: string
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const sp = await searchParams

  const page     = Math.max(1, Number(sp.page     ?? 1))
  const pageSize = [10, 25, 50].includes(Number(sp.pageSize ?? 10))
    ? Number(sp.pageSize ?? 10)
    : 10

  const params = {
    search:   sp.search   ?? '',
    status:   sp.status   ?? 'All',
    dateFrom: sp.dateFrom ?? '',
    dateTo:   sp.dateTo   ?? '',
    page,
    pageSize,
  }

  const [{ data: applications, total }, stats] = await Promise.all([
    getApplications(params),
    getApplicationStats(),
  ])

  return (
    <DashboardClient
      applications={applications}
      total={total}
      stats={stats}
      params={params}
    />
  )
}