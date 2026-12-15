import { createFileRoute, redirect } from '@tanstack/react-router'

/** Campaign overview removed: Leads is the campaign home. */
export const Route = createFileRoute('/admin/campaigns/$campaignId')({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: '/admin/leads',
      search: { campaign: params.campaignId } as never,
      replace: true,
    })
  },
})
