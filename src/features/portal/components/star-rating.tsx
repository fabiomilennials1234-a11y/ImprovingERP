import { useState } from 'react'
import { Star } from 'lucide-react'
import { cn } from '@/shared/lib/cn'

interface StarRatingProps {
  value: number
  onChange: (rating: number) => void
}

export function StarRating({ value, onChange }: StarRatingProps) {
  const [hovered, setHovered] = useState(0)

  const display = hovered || value

  return (
    <div
      className="flex gap-1"
      onMouseLeave={() => { setHovered(0) }}
    >
      {Array.from({ length: 5 }, (_, i) => {
        const star = i + 1
        return (
          <button
            key={star}
            type="button"
            className={cn(
              'rounded-md p-0.5 transition-colors',
              star <= display ? 'text-accent' : 'text-foreground-subtle',
            )}
            onMouseEnter={() => { setHovered(star) }}
            onClick={() => { onChange(star) }}
            aria-label={`${star} estrela${star > 1 ? 's' : ''}`}
          >
            <Star
              size={24}
              fill={star <= display ? 'currentColor' : 'none'}
              strokeWidth={1.5}
            />
          </button>
        )
      })}
    </div>
  )
}
