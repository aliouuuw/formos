import { Link } from '@tanstack/react-router'

import { cn } from '#/lib/utils'

export type PageBreadcrumb = {
  label: string
  to?: string
  params?: Record<string, string>
  search?: Record<string, unknown>
}

export function PageHeader({
  breadcrumbs,
  title,
  description,
  badge,
  actions,
  meta,
  className,
}: {
  breadcrumbs?: PageBreadcrumb[]
  title: string
  description?: string
  badge?: React.ReactNode
  actions?: React.ReactNode
  /** Figures line under the title (see `MastheadFigure`). */
  meta?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('admin-masthead admin-on-ink pt-4 sm:pt-6', className)}>
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 max-w-2xl space-y-2">
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <nav aria-label="Fil d'Ariane" className="flex flex-wrap items-center gap-1.5 text-xs">
            {breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1
              return (
                <span key={`${crumb.label}-${index}`} className="inline-flex items-center gap-1.5">
                  {index > 0 ? (
                    <span className="text-[var(--muted)]/50" aria-hidden>
                      /
                    </span>
                  ) : null}
                  {crumb.to && !isLast ? (
                    <Link
                      to={crumb.to as never}
                      params={crumb.params as never}
                      search={crumb.search as never}
                      className="font-medium text-[var(--muted)] no-underline transition-colors hover:text-[var(--foreground)]"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span
                      className={cn(
                        isLast ? 'font-medium text-[var(--foreground)]' : 'text-[var(--muted)]',
                      )}
                    >
                      {crumb.label}
                    </span>
                  )}
                </span>
              )
            })}
          </nav>
        ) : null}

        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[2rem] leading-[1.05] font-semibold tracking-[-0.03em] text-balance text-[var(--foreground)] sm:text-[2.5rem]">
            {title}
          </h1>
          {badge}
        </div>

        {description ? (
          <p className="max-w-xl text-[0.9375rem] leading-relaxed text-[var(--muted)]">{description}</p>
        ) : null}
      </div>

      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
    {meta ? (
      <div className="mt-5 flex flex-wrap items-baseline gap-x-6 gap-y-2 sm:mt-8 sm:gap-x-9 sm:gap-y-3">{meta}</div>
    ) : null}
    </div>
  )
}

/** One figure in the masthead line. Pass `onClick` to make it a filter toggle. */
export function MastheadFigure({
  value,
  label,
  tone,
  onClick,
  pressed,
}: {
  value: React.ReactNode
  label: React.ReactNode
  tone?: 'alert'
  onClick?: () => void
  pressed?: boolean
}) {
  const content = (
    <>
      <span className="admin-figure-value">{value}</span>
      <span>{label}</span>
    </>
  )
  return onClick ? (
    <button type="button" className="admin-figure" data-tone={tone} aria-pressed={pressed} onClick={onClick}>
      {content}
    </button>
  ) : (
    <span className="admin-figure" data-tone={tone}>
      {content}
    </span>
  )
}
