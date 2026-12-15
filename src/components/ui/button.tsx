import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '#/lib/utils'

/**
 * Everest Summit button language (aligned with public / IPO pages)
 *
 * | Variant      | Role                         | Typical use                          |
 * |--------------|------------------------------|--------------------------------------|
 * | default      | Gold primary CTA             | Export CSV, Voir en ligne (public preview) |
 * | everest      | Solid institutional action   | Enregistrer, Détail, Modifier, navigation  |
 * | mauve        | Heritage compose action      | Créer, Publier, Paramètres, Restaurer      |
 * | secondary    | Green outline (public twin)  | Pagination, back links, filter reset       |
 * | outline      | Quiet bordered peer          | Toggle groups, rare low-priority nav       |
 * | ghost        | Tertiary / chrome            | Icon menus, remove row actions             |
 * | ghost-light  | On dark / green fields       | Public header on hero                |
 * | destructive  | Irreversible                 | Supprimer                            |
 */
export const buttonVariants = cva(
  // HeroUI `button` gives structure and states; `button--<variant>` sets the Everest tokens (styles.css).
  'button group gap-2 rounded-full tracking-wide no-underline duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline-none active:scale-[0.985]',
  {
    variants: {
      variant: {
        default: 'button--gold',
        everest: 'button--everest',
        mauve: 'button--mauve',
        secondary: 'button--everest-outline',
        outline: 'button--everest-quiet',
        ghost: 'button--everest-ghost',
        'ghost-light': 'button--on-dark',
        destructive: 'button--danger',
      },
      size: {
        default: 'h-10 px-5 py-2',
        sm: 'h-9 px-4 text-xs',
        lg: 'h-11 px-6 text-sm',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function ButtonArrow() {
  return (
    <span className="ml-1 flex h-7 w-7 items-center justify-center rounded-full bg-white/15 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-px">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
        <path
          d="M3 7h8M8 4l3 3-3 3"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  showArrow?: boolean
}

export function Button({
  className,
  variant,
  size,
  showArrow,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      data-ui="button"
      data-variant={variant ?? 'default'}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {children}
      {showArrow ? <ButtonArrow /> : null}
    </button>
  )
}
