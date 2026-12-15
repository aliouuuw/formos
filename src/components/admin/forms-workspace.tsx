'use client'

import {
  Archive02Icon,
  Delete02Icon,
  LinkSquare02Icon,
  MoreHorizontalIcon,
  RotateLeft01Icon,
  ArrowUpRight01Icon,
} from '@hugeicons/core-free-icons'
import { Link } from '@tanstack/react-router'
import { useMemo, useState } from 'react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#/components/ui/alert-dialog'
import {
  Badge,
  Button,
  Icon,
  Panel,
  PanelToolbar,
  SearchInput,
  SegmentedControl,
} from '#/components/ui'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import type { FormStatus } from '#/lib/form-types'
import { FORM_STATUS_LABELS, FORM_STATUS_VARIANTS } from '#/lib/form-status'
import { buttonVariants } from '#/components/ui/button'
import { cn } from '#/lib/utils'

export type FormListItem = {
  id: string
  title: string
  slug: string
  status: string
  updatedAt: Date | string
  publishedAt?: Date | string | null
  campaignId?: string | null
  campaignLabel?: string | null
}

type FormView = 'active' | 'archived'

type PendingAction =
  | { type: 'archive'; form: FormListItem }
  | { type: 'restore'; form: FormListItem }
  | { type: 'delete'; form: FormListItem; force?: boolean }

export function FormsListPanel({
  forms,
  view,
  onViewChange,
  isLoading,
  onArchive,
  onRestore,
  onDelete,
  pendingId,
  forceDeleteTarget,
  onConfirmForceDelete,
  onCancelForceDelete,
  showCampaign,
  activeCount,
  archivedCount,
  emptyLabel,
}: {
  forms: FormListItem[]
  view: FormView
  onViewChange: (view: FormView) => void
  isLoading?: boolean
  onArchive: (form: FormListItem) => void
  onRestore: (form: FormListItem) => void
  onDelete: (form: FormListItem, force?: boolean) => void
  pendingId?: string | null
  forceDeleteTarget?: FormListItem | null
  onConfirmForceDelete?: () => void
  onCancelForceDelete?: () => void
  showCampaign?: boolean
  activeCount: number
  archivedCount: number
  emptyLabel?: string
}) {
  const [pending, setPending] = useState<PendingAction | null>(null)
  const [search, setSearch] = useState('')

  const needle = search.trim().toLowerCase()
  const filteredForms = useMemo(() => {
    if (!needle) return forms
    return forms.filter((form) =>
      `${form.title} ${form.slug} ${form.campaignLabel ?? ''}`.toLowerCase().includes(needle),
    )
  }, [forms, needle])

  const closeDialog = () => setPending(null)

  const confirm = () => {
    if (!pending) return
    if (pending.type === 'archive') onArchive(pending.form)
    if (pending.type === 'restore') onRestore(pending.form)
    if (pending.type === 'delete') onDelete(pending.form, pending.force)
    closeDialog()
  }

  return (
    <>
      <Panel className="overflow-hidden">
        <PanelToolbar className="bg-card">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <SegmentedControl<FormView>
              label="Vue des formulaires"
              value={view}
              onValueChange={onViewChange}
              items={[
                { value: 'active', label: 'Actifs', count: activeCount },
                { value: 'archived', label: 'Archivés', count: archivedCount },
              ]}
            />

            <SearchInput
              value={search}
              onValueChange={setSearch}
              placeholder="Rechercher un formulaire…"
              className="basis-full sm:min-w-48 sm:flex-1 sm:max-w-xs"
            />
          </div>

          {needle && !isLoading ? (
            <p role="status" className="text-xs tabular-nums text-muted-foreground">
              {filteredForms.length} résultat{filteredForms.length !== 1 ? 's' : ''}
            </p>
          ) : null}
        </PanelToolbar>

        {isLoading ? (
          <div className="px-6 py-12 text-sm text-muted-foreground">Chargement des formulaires…</div>
        ) : filteredForms.length === 0 ? (
          <div className="px-6 py-12 text-sm text-muted-foreground">
            {needle
              ? `Aucun formulaire pour « ${search} ».`
              : view === 'archived'
                ? 'Aucun formulaire archivé.'
                : (emptyLabel ?? 'Aucun formulaire actif. Créez-en un ci-dessus.')}
          </div>
        ) : (
          <ul className="divide-y divide-[var(--separator)]">
            {filteredForms.map((form) => {
              const status = form.status as FormStatus
              const isPending = pendingId === form.id

              return (
                <li
                  key={form.id}
                  className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 px-4 py-4 hover:bg-[var(--surface-secondary)]/60 sm:px-6 md:grid-cols-[minmax(0,1fr)_8rem_9rem_auto]"
                >
                  <div className="min-w-0 max-md:col-span-2">
                    <Link
                      to="/admin/forms/$formId"
                      params={{ formId: form.id }}
                      className="font-semibold break-words text-foreground underline-offset-4 hover:underline"
                    >
                      {form.title}
                    </Link>
                    <p className="mt-1 text-xs break-words text-muted-foreground">
                      {showCampaign ? `${form.campaignLabel ?? 'Sans campagne'} · ` : ''}
                      /f/{form.slug}
                    </p>
                  </div>
                  <div>
                    <Badge
                      variant={FORM_STATUS_VARIANTS[status] ?? 'outline'}
                      className="normal-case tracking-normal"
                    >
                      {FORM_STATUS_LABELS[status] ?? form.status}
                    </Badge>
                  </div>
                  <p className="text-xs tabular-nums text-muted-foreground">
                    Modifié le {new Date(form.updatedAt).toLocaleDateString('fr-FR', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                  <div className="flex items-center justify-between gap-2 max-md:col-span-2 md:justify-end">
                    <Link
                      to="/admin/forms/$formId/submissions"
                      params={{ formId: form.id }}
                      aria-label={`Soumissions de ${form.title}`}
                      data-ui="button"
                      data-variant="secondary"
                      className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                    >
                      Soumissions <Icon icon={ArrowUpRight01Icon} size={14} />
                    </Link>
                    <FormActionsMenu
                      form={form}
                      disabled={isPending}
                      onArchive={() => setPending({ type: 'archive', form })}
                      onRestore={() => setPending({ type: 'restore', form })}
                      onDelete={() => setPending({ type: 'delete', form })}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>

      <AlertDialog open={Boolean(pending)} onOpenChange={(open) => !open && closeDialog()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending?.type === 'archive'
                ? 'Archiver ce formulaire ?'
                : pending?.type === 'restore'
                  ? 'Restaurer ce formulaire ?'
                  : pending?.force
                    ? 'Supprimer définitivement ?'
                    : 'Supprimer ce formulaire ?'}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                {pending?.type === 'archive' ? (
                  <p>
                    <span className="font-medium text-foreground">{pending.form.title}</span> ne
                    sera plus accessible sur{' '}
                    <span className="font-mono text-everest-green">/f/{pending.form.slug}</span>.
                    Les réponses et leads existants sont conservés.
                  </p>
                ) : null}
                {pending?.type === 'restore' ? (
                  <p>
                    Le formulaire repassera en brouillon. Vous pourrez le modifier et le republier.
                  </p>
                ) : null}
                {pending?.type === 'delete' ? (
                  <>
                    <p>
                      {pending.force
                        ? 'Toutes les réponses, leads et statistiques liés seront supprimés de façon irréversible.'
                        : 'La suppression est réservée aux formulaires sans réponses. Sinon, archivez-le.'}
                    </p>
                    {!pending.force ? (
                      <p className="text-xs">
                        Si le formulaire contient des données, une confirmation supplémentaire vous
                        sera demandée.
                      </p>
                    ) : null}
                  </>
                ) : null}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={Boolean(pendingId)}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirm}
              disabled={Boolean(pendingId)}
              className={cn(
                pending?.type === 'delete' &&
                  'bg-destructive hover:bg-destructive/90 focus-visible:shadow-[0_0_0_3px_rgba(220,38,38,0.2)]',
              )}
            >
              {pending?.type === 'archive'
                ? 'Archiver'
                : pending?.type === 'restore'
                  ? 'Restaurer'
                  : 'Supprimer'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(forceDeleteTarget)}
        onOpenChange={(open) => !open && onCancelForceDelete?.()}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer avec les données ?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-medium text-foreground">{forceDeleteTarget?.title}</span>{' '}
              contient des réponses ou des leads. Cette action supprime définitivement toutes les
              données associées.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={Boolean(pendingId)}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              disabled={Boolean(pendingId)}
              onClick={onConfirmForceDelete}
              className="bg-destructive hover:bg-destructive/90 focus-visible:shadow-[0_0_0_3px_rgba(220,38,38,0.2)]"
            >
              Supprimer tout
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function FormActionsMenu({
  form,
  disabled,
  onArchive,
  onRestore,
  onDelete,
}: {
  form: FormListItem
  disabled?: boolean
  onArchive: () => void
  onRestore: () => void
  onDelete: () => void
}) {
  const isArchived = form.status === 'archived'
  const isPublished = form.status === 'published'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" disabled={disabled}>
          <Icon icon={MoreHorizontalIcon} size={16} />
          <span className="sr-only">Actions pour {form.title}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {isPublished ? (
          <DropdownMenuItem asChild>
            <Link
              to="/f/$slug"
              params={{ slug: form.slug }}
              target="_blank"
              className="cursor-pointer"
            >
              <Icon icon={LinkSquare02Icon} size={15} />
              Voir en ligne
            </Link>
          </DropdownMenuItem>
        ) : null}
        {isPublished ? <DropdownMenuSeparator /> : null}
        {isArchived ? (
          <DropdownMenuItem onClick={onRestore}>
            <Icon icon={RotateLeft01Icon} size={15} />
            Restaurer
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onClick={onArchive}>
            <Icon icon={Archive02Icon} size={15} />
            Archiver
          </DropdownMenuItem>
        )}
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          <Icon icon={Delete02Icon} size={15} />
          Supprimer
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export type { FormView }
