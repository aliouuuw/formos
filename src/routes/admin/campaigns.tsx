import { createFileRoute, redirect } from '@tanstack/react-router'

/** The campaign list is gone: the rail picker scopes everything. Old links land on Leads. */
export const Route = createFileRoute('/admin/campaigns')({
  beforeLoad: ({ location }) => {
    if (location.pathname.replace(/\/$/, '') !== '/admin/campaigns') return
    throw redirect({ to: '/admin/leads', search: {} as never, replace: true })
  },
})
