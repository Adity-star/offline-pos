'use client'

import { useState, useRef, useEffect } from 'react'
import { Search, Loader2, Wrench, Plus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { useDebounce } from '@/hooks/use-debounce'
import { useBillingStore } from '@/store/billing.store'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface Category {
  id: string
  name: string
}

export function ProductSearch() {
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebounce(query, 300)
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [results, setResults] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)

  // Custom / Repair service dialog
  const [isCustomOpen, setIsCustomOpen] = useState(false)
  const [customName, setCustomName] = useState('')
  const [customRate, setCustomRate] = useState('')
  const [customCost, setCustomCost] = useState('')
  const [customQty, setCustomQty] = useState('1')

  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const addItem = useBillingStore((state) => state.addItem)

  // Load categories for quick-tap buttons
  useEffect(() => {
    fetch('/api/categories')
      .then((res) => res.json())
      .then((data) => {
        const list = Array.isArray(data) ? data : (Array.isArray(data?.categories) ? data.categories : [])
        setCategories(list)
      })
      .catch(() => console.error('Failed to load categories'))
  }, [])

  // Fetch products when query or quick-tap category changes
  useEffect(() => {
    if (!debouncedQuery && !selectedCategory) {
      setResults([])
      setIsOpen(false)
      return
    }

    const fetchProducts = async () => {
      setLoading(true)
      try {
        let res: Response
        if (selectedCategory && !debouncedQuery) {
          res = await fetch(`/api/products?categoryId=${encodeURIComponent(selectedCategory.id)}&limit=50`)
        } else {
          res = await fetch(`/api/products/search?q=${encodeURIComponent(debouncedQuery)}&limit=50`)
          if (!res.ok) {
            res = await fetch(`/api/products?search=${encodeURIComponent(debouncedQuery)}&limit=50`)
          }
        }

        if (!res.ok) {
          console.error(`Product search failed with status ${res.status}`)
          return
        }

        const data = await res.json()
        const productList = Array.isArray(data) ? data : (Array.isArray(data?.products) ? data.products : [])
        setResults(productList)
        setIsOpen(true)
        setSelectedIndex(0)
      } catch (error) {
        console.error('Failed to search products:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchProducts()
  }, [debouncedQuery, selectedCategory])

  // Focus input on load
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      inputRef.current?.focus()
    }, 100)
    return () => clearTimeout(timeoutId)
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSelect = (product: any) => {
    if (product.currentStock <= 0) {
      toast.error('Out of stock!')
      return
    }

    addItem({
      productId: product.id,
      name: product.name,
      quantity: 1,
      saleRate: Number(product.sellingPrice),
      buyRate: Number(product.costPrice),
      maxStock: product.currentStock,
    })

    setQuery('')
    setSelectedCategory(null)
    setResults([])
    setIsOpen(false)
    inputRef.current?.focus()
  }

  const handleCategoryClick = (category: Category) => {
    setQuery('')
    if (selectedCategory?.id === category.id) {
      setSelectedCategory(null)
      setResults([])
      setIsOpen(false)
      return
    }
    setSelectedCategory(category)
  }

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault()
    const name = customName.trim()
    const rate = Number(customRate)
    const cost = Math.max(0, Number(customCost) || 0)
    const qty = Math.max(1, parseInt(customQty, 10) || 1)

    if (!name) {
      toast.error('Enter service or item name')
      return
    }
    if (!rate || rate <= 0) {
      toast.error('Enter a valid amount')
      return
    }

    addItem({
      productId: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      quantity: qty,
      saleRate: rate,
      buyRate: cost,
      maxStock: 9999,
      isCustom: true,
    })

    toast.success(`Added "${name}" to bill`)
    setCustomName('')
    setCustomRate('')
    setCustomCost('')
    setCustomQty('1')
    setIsCustomOpen(false)
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || results.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev - 1 + results.length) % results.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      handleSelect(results[selectedIndex])
    } else if (e.key === 'Escape') {
      setIsOpen(false)
    }
  }

  return (
    <div className="w-full space-y-2" ref={containerRef}>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          {loading ? (
            <Loader2 className="h-5 w-5 text-muted-foreground animate-spin" />
          ) : (
            <Search className="h-5 w-5 text-muted-foreground" />
          )}
        </div>
        <Input
          ref={inputRef}
          type="text"
          className="pl-10 h-14 text-lg w-full bg-white dark:bg-slate-900 border-2 rounded-xl focus-visible:ring-primary shadow-sm"
          placeholder="Search by product name, category, SKU or barcode (F3 to focus)..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            if (e.target.value) setSelectedCategory(null)
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (results.length > 0) setIsOpen(true)
          }}
        />

        {isOpen && results.length > 0 && (
          <div className="absolute z-50 w-full mt-2 bg-popover rounded-md border shadow-lg overflow-hidden max-h-80 overflow-y-auto">
            {selectedCategory && !query && (
              <div className="px-4 py-1.5 bg-muted/60 text-xs font-medium text-muted-foreground border-b flex justify-between items-center">
                <span>Showing category: {selectedCategory.name} ({results.length})</span>
                <button
                  type="button"
                  className="text-primary hover:underline"
                  onClick={() => {
                    setSelectedCategory(null)
                    setResults([])
                    setIsOpen(false)
                  }}
                >
                  Clear
                </button>
              </div>
            )}
            <ul>
              {results.map((product, index) => {
                const isSelected = index === selectedIndex
                const isOutOfStock = product.currentStock <= 0

                return (
                  <li
                    key={product.id}
                    className={cn(
                      'flex items-center justify-between px-4 py-3 cursor-pointer border-b last:border-0',
                      isSelected ? 'bg-accent/50' : 'hover:bg-accent/30',
                      isOutOfStock && 'opacity-60'
                    )}
                    onClick={() => handleSelect(product)}
                    onMouseEnter={() => setSelectedIndex(index)}
                  >
                    <div className="flex flex-col">
                      <span className="font-medium">{product.name}</span>
                      <span className="text-xs text-muted-foreground">
                        SKU: {product.sku}
                        {product.category?.name ? ` • ${product.category.name}` : ''}
                      </span>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="font-bold text-primary">₹{product.sellingPrice}</span>
                      <span className={cn(
                        'text-xs font-semibold px-2 py-0.5 rounded-full mt-1',
                        isOutOfStock ? 'bg-destructive/10 text-destructive' : 'bg-emerald-100 text-emerald-700'
                      )}>
                        Stock: {product.currentStock}
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {isOpen && (query || selectedCategory) && results.length === 0 && !loading && (
          <div className="absolute z-50 w-full mt-2 bg-popover rounded-md border shadow-lg p-4 text-center text-muted-foreground">
            {selectedCategory && !query
              ? `No products in "${selectedCategory.name}" yet`
              : `No products found matching "${query}"`}
          </div>
        )}
      </div>

      {/* Quick Category Buttons + Custom Repair Service */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 shrink-0 rounded-full text-xs border-primary/40 text-primary hover:bg-primary/10 px-2.5"
          onClick={() => setIsCustomOpen(true)}
        >
          <Wrench className="h-3 w-3 mr-1" />
          Repair / Custom
        </Button>

        {categories.map((cat) => {
          const isActive = selectedCategory?.id === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryClick(cat)}
              className={cn(
                'h-7 shrink-0 rounded-full px-3 text-xs font-medium border transition-colors cursor-pointer',
                isActive
                  ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                  : 'bg-background hover:bg-muted text-foreground border-border'
              )}
            >
              {cat.name}
            </button>
          )
        })}
      </div>

      {/* Add Repair / Custom Service Dialog */}
      <Dialog open={isCustomOpen} onOpenChange={setIsCustomOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-primary" />
              Add Repair / Custom Service
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddCustomItem} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="custom-name">Service / Item Description *</Label>
              <Input
                id="custom-name"
                placeholder="e.g. Folder Change, Charging Port Repair"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                autoFocus
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="custom-rate">Price (₹) *</Label>
                <Input
                  id="custom-rate"
                  type="number"
                  min={0.01}
                  step="0.01"
                  placeholder="0.00"
                  value={customRate}
                  onChange={(e) => setCustomRate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="custom-qty">Qty</Label>
                <Input
                  id="custom-qty"
                  type="number"
                  min={1}
                  step={1}
                  value={customQty}
                  onChange={(e) => setCustomQty(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="custom-cost">Cost (₹)</Label>
                <Input
                  id="custom-cost"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="0.00"
                  value={customCost}
                  onChange={(e) => setCustomCost(e.target.value)}
                />
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              This service is billed without affecting inventory stock. Leave Cost as 0 if there is no spare part expense.
            </p>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCustomOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <Plus className="h-4 w-4 mr-1" />
                Add to Bill
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
