'use client'

import React, { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'

export interface PaperSearchBarProps {
  onSearch: (query: string) => void
  placeholder?: string
  defaultValue?: string
}

export function PaperSearchBar({ 
  onSearch, 
  placeholder = '搜索论文...', 
  defaultValue = '' 
}: PaperSearchBarProps) {
  const [searchQuery, setSearchQuery] = useState(defaultValue)

  const handleSearch = (value: string) => {
    setSearchQuery(value)
    onSearch(value)
  }

  return (
    <div className="relative w-full">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="text"
        placeholder={placeholder}
        value={searchQuery}
        onChange={(e) => handleSearch(e.target.value)}
        className="pl-10 w-full"
      />
    </div>
  )
}

