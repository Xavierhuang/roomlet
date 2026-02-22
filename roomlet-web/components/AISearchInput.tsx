'use client'

import { useState, useRef, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Search, Sparkles, Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

interface AISearchInputProps {
  value: string
  onChange: (value: string) => void
  onSearch: (enhancedFilters: {
    keywords: string[]
    filters: {
      priceRange?: { min?: number; max?: number }
      location?: string
      city?: string
      bedrooms?: number
      amenities?: string[]
    }
  }) => void
  placeholder?: string
  className?: string
}

export function AISearchInput({
  value,
  onChange,
  onSearch,
  placeholder = 'Describe your ideal room... (e.g., "affordable room near campus with parking under $1000")',
  className = '',
}: AISearchInputProps) {
  const [isProcessing, setIsProcessing] = useState(false)
  const [aiEnabled, setAiEnabled] = useState(false)
  const [extractedFilters, setExtractedFilters] = useState<{
    keywords: string[]
    filters: any
  } | null>(null)
  const searchTimeoutRef = useRef<NodeJS.Timeout>()

  // Check if AI is enabled
  useEffect(() => {
    // We'll check this when user tries to use AI search
  }, [])

  const handleSearch = async () => {
    if (!value.trim()) return

    setIsProcessing(true)
    try {
      const response = await fetch('/api/v1/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: value }),
      })

      const data = await response.json()
      setAiEnabled(data.aiEnabled || false)
      
      if (data.filters) {
        setExtractedFilters({
          keywords: data.keywords || [],
          filters: data.filters || {},
        })
        onSearch({
          keywords: data.keywords || [],
          filters: data.filters || {},
        })
      } else {
        // Fallback to regular search
        onSearch({
          keywords: [value],
          filters: {},
        })
      }
    } catch (error) {
      console.error('AI search error:', error)
      // Fallback to regular search
      onSearch({
        keywords: [value],
        filters: {},
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSearch()
    }
  }

  // Auto-search with debounce for AI (optional - can be removed if too aggressive)
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    // Only auto-search if query is long enough and contains natural language indicators
    const isNaturalLanguage = value.length > 20 && (
      value.includes('$') ||
      value.includes('near') ||
      value.includes('with') ||
      value.includes('under') ||
      value.includes('bedroom') ||
      value.includes('apartment')
    )

    if (isNaturalLanguage && value.trim().length > 0) {
      searchTimeoutRef.current = setTimeout(() => {
        handleSearch()
      }, 1000) // 1 second debounce
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Search input with AI button */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5 z-10" />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="pl-10 pr-24 h-12 text-base"
          disabled={isProcessing}
        />
        <Button
          onClick={handleSearch}
          disabled={isProcessing || !value.trim()}
          size="sm"
          className="absolute right-2 top-1/2 -translate-y-1/2"
          variant={aiEnabled ? 'default' : 'outline'}
        >
          {isProcessing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-1" />
              AI
            </>
          )}
        </Button>
      </div>
      
      {/* Show extracted keywords and filters */}
      {extractedFilters && (extractedFilters.keywords?.length > 0 || Object.keys(extractedFilters.filters || {}).length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          {/* Show all keywords */}
          {extractedFilters.keywords && extractedFilters.keywords.length > 0 && extractedFilters.keywords.map((keyword, index) => (
            <Badge key={index} variant="default" className="text-xs bg-primary">
              <Sparkles className="w-3 h-3 mr-1" />
              {keyword}
            </Badge>
          ))}
          {/* Show filters */}
          {extractedFilters.filters.priceRange && (
            <Badge variant="secondary" className="text-xs">
              ${extractedFilters.filters.priceRange.min || '0'} - ${extractedFilters.filters.priceRange.max || '∞'}
            </Badge>
          )}
          {extractedFilters.filters.city && (
            <Badge variant="secondary" className="text-xs">
              {extractedFilters.filters.city}
            </Badge>
          )}
          {extractedFilters.filters.location && (
            <Badge variant="secondary" className="text-xs">
              {extractedFilters.filters.location}
            </Badge>
          )}
          {extractedFilters.filters.bedrooms && (
            <Badge variant="secondary" className="text-xs">
              {extractedFilters.filters.bedrooms} bedrooms
            </Badge>
          )}
        </div>
      )}
    </div>
  )
}

