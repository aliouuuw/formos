import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'

import { cn } from '#/lib/utils'

export type { IconSvgElement }

export function Icon({
  icon,
  size = 16,
  strokeWidth = 1.75,
  className,
  ...props
}: {
  icon: IconSvgElement
  size?: number
  strokeWidth?: number
  className?: string
  'aria-hidden'?: boolean | 'true' | 'false'
}) {
  return (
    <HugeiconsIcon
      icon={icon}
      size={size}
      strokeWidth={strokeWidth}
      aria-hidden={props['aria-hidden'] ?? true}
      className={cn('shrink-0', className)}
    />
  )
}
