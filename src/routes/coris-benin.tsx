import { createFileRoute, redirect } from '@tanstack/react-router'

/** The Bénin page moved to /: links already shared keep working, UTMs kept. */
export const Route = createFileRoute('/coris-benin')({
  beforeLoad: ({ location }) => {
    throw redirect({ href: `/${location.searchStr}`, statusCode: 301 })
  },
})
