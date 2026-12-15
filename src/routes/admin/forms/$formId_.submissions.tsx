import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'

import { EmptyState } from '#/components/empty-state'
import { PageHeader } from '#/components/page-header'
import { Button } from '#/components/ui/button'
import { Panel, PanelBody } from '#/components/ui/panel'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import { orpc } from '#/orpc/client'

export const Route = createFileRoute('/admin/forms/$formId_/submissions')({
  component: SubmissionsPage,
})

function SubmissionsPage() {
  const { formId } = Route.useParams()
  const formQuery = useQuery(orpc.forms.getById.queryOptions({ input: { id: formId } }))
  const submissionsQuery = useQuery(
    orpc.submissions.list.queryOptions({ input: { formId } }),
  )
  const exportQuery = useQuery({
    ...orpc.submissions.exportCsv.queryOptions({ input: { formId } }),
    enabled: false,
  })

  function handleExport() {
    void exportQuery.refetch().then(({ data }) => {
      if (!data?.csv) return
      const blob = new Blob([data.csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${formQuery.data?.slug ?? formId}-submissions.csv`
      a.click()
      URL.revokeObjectURL(url)
    })
  }

  const form = formQuery.data
  const submissions = submissionsQuery.data ?? []
  const fields = form?.definition.pages.flatMap((p) => p.fields) ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Formulaires', to: '/admin' },
          { label: form?.title ?? 'Formulaire', to: '/admin/forms/$formId', params: { formId } },
          { label: 'Soumissions' },
        ]}
        title={form?.title ?? 'Soumissions'}
        description={`${submissions.length} soumission${submissions.length === 1 ? '' : 's'} collectée${submissions.length === 1 ? '' : 's'}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/admin/forms/$formId" params={{ formId }}>
              <Button variant="secondary" size="sm">
                Ouvrir l&apos;éditeur
              </Button>
            </Link>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExport}
              disabled={submissions.length === 0 || exportQuery.isFetching}
            >
              {exportQuery.isFetching ? 'Export…' : 'Exporter CSV'}
            </Button>
          </div>
        }
      />

      {submissionsQuery.isLoading ? (
        <Panel>
          <PanelBody className="py-10 text-sm text-text-secondary">Chargement des soumissions…</PanelBody>
        </Panel>
      ) : submissions.length === 0 ? (
        <EmptyState
          title="Aucune soumission"
          description="Les visiteurs qui complètent ce formulaire apparaîtront ici."
        />
      ) : (
        <Panel>
          <Table className="min-w-[640px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-4 sm:px-6">Reçue le</TableHead>
                {fields.slice(0, 4).map((f) => (
                  <TableHead key={f.id}>{f.label}</TableHead>
                ))}
                {fields.length > 4 ? (
                  <TableHead>+{fields.length - 4} autres</TableHead>
                ) : null}
                <TableHead className="px-4 text-right sm:px-6" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {submissions.map((sub) => {
                const answers = sub.answers as Record<string, string>
                return (
                  <TableRow key={sub.id}>
                    <TableCell className="px-4 tabular-nums text-text-secondary sm:px-6">
                      {new Date(sub.createdAt).toLocaleString('fr-FR')}
                    </TableCell>
                    {fields.slice(0, 4).map((f) => (
                      <TableCell
                        key={f.id}
                        className="max-w-[200px] truncate text-night-80"
                      >
                        {answers[f.id] ?? <span className="text-night-40">-</span>}
                      </TableCell>
                    ))}
                    {fields.length > 4 ? <TableCell className="text-night-40">…</TableCell> : null}
                    <TableCell className="px-4 text-right sm:px-6">
                      <Link
                        to="/admin/forms/$formId/submissions/$submissionId"
                        params={{ formId, submissionId: sub.id }}
                      >
                        <Button variant="secondary" size="sm">
                          Voir
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Panel>
      )}
    </div>
  )
}
