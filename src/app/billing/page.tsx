'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useBillingStore, useHydrateBillingStore } from '@/store/billing.store'
import { printSaleById } from '@/lib/print-invoice'

import { ProductSearch } from '@/components/billing/product-search'
import { BillItemsTable } from '@/components/billing/bill-items-table'
import { BillingSummary } from '@/components/billing/billing-summary'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'
import { useDebounce } from '@/hooks/use-debounce'

export default function BillingPage() {
  // Rehydrate the persisted Zustand store from localStorage on the client only.
  // This prevents SSR/client HTML mismatch (hydration error) caused by
  // Zustand's persist middleware reading localStorage before React hydrates.
  useHydrateBillingStore()

  const { 
    clearCart, 
    setCustomer, 
    items, 
    customer, 
    discountValue, 
    discountType, 
    labourCost,
    amountReceived,
    paymentMode,
    getGrandTotal,
  } = useBillingStore()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPrinting, setIsPrinting] = useState(false)
  const [lastSaleId, setLastSaleId] = useState<string | null>(null)
  const [customerSearch, setCustomerSearch] = useState('')
  const debouncedCustomerSearch = useDebounce(customerSearch, 300)
  const [customerResults, setCustomerResults] = useState<any[]>([])

  // Customer Search Logic
  useEffect(() => {
    if (!debouncedCustomerSearch) {
      setCustomerResults([])
      return
    }

    fetch(`/api/customers/search?q=${encodeURIComponent(debouncedCustomerSearch)}&limit=5`)
      .then(res => res.json())
      .then(data => setCustomerResults(data))
      .catch(() => console.error('Failed to search customers'))
  }, [debouncedCustomerSearch])

  const selectCustomer = (c: any) => {
    setCustomer({
      id: c.id,
      name: c.name,
      mobile: c.mobile
    }, Number(c.pendingAmount))
    setCustomerSearch('')
    setCustomerResults([])
  }

  const handlePrint = useCallback(async (saleId?: string | null) => {
    const id = saleId ?? lastSaleId
    if (!id) {
      toast.error('Save the sale before printing the bill')
      return
    }

    try {
      setIsPrinting(true)
      await printSaleById(id)
      toast.success('Bill sent to printer')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Print failed')
    } finally {
      setIsPrinting(false)
    }
  }, [lastSaleId])

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F3') {
        e.preventDefault()
        // Focus is handled in product-search component using its ref
      } else if (e.key === 'F2') {
        e.preventDefault()
        handlePrint()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handlePrint])

  const handleCompleteSale = useCallback(async () => {
    if (items.length === 0) {
      toast.error('Cart is empty. Add products to bill.')
      return
    }

    try {
      setIsSubmitting(true)
      
      const grandTotal = getGrandTotal()
      // If amountReceived is null it means full payment
      const effectivePaidAmount = amountReceived === null ? grandTotal : amountReceived

      const payload = {
        customerId: customer.id ?? null,
        customerName: customer.name?.trim() || null,
        customerMobile: customer.mobile?.trim() || null,
        items: items.map((i) => ({
          productId: i.productId,
          name: i.isCustom ? i.name : undefined,
          buyRate: i.isCustom ? i.buyRate : undefined,
          isCustom: Boolean(i.isCustom),
          quantity: i.quantity,
          saleRate: i.saleRate,
          discountPercent: i.discountPercent || 0,
        })),
        discountType,
        discountValue,
        labourCost,
        gstPercentage: labourCost,
        paymentMode: paymentMode,
        paidAmount: effectivePaidAmount,
      }

      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to complete sale')
      }

      toast.success('Sale completed successfully!')
      setLastSaleId(data.id)
      clearCart()

      try {
        await printSaleById(data.id)
        toast.success('Bill printed')
      } catch (printError) {
        toast.error(
          printError instanceof Error ? printError.message : 'Sale saved but print failed'
        )
      }
      
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error processing sale')
    } finally {
      setIsSubmitting(false)
    }
  }, [items, customer, discountType, discountValue, labourCost, amountReceived, paymentMode, getGrandTotal, clearCart])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 's' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        handleCompleteSale()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleCompleteSale])

  return (
    <div className="flex h-full max-h-screen overflow-hidden">
      {/* Left Column: POS Entry */}
      <div className="flex-[7] flex flex-col p-4 gap-4 overflow-hidden h-full"> 
        
        {/* Top Tools: Customer & Product Search */}
        <div className="flex gap-4 items-start">
          <div className="flex-[3]">
            <ProductSearch />
          </div>
          <div className="flex-[2] relative">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Find Customer (Mobile/Name)..." 
                className="pl-9 bg-white"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
              />
            </div>
            {/* Customer Search Dropdown */}
            {customerResults.length > 0 && (
              <div className="absolute top-full mt-1 w-full z-50 bg-popover border shadow-md rounded-md overflow-hidden">
                {customerResults.map(c => (
                  <div 
                    key={c.id} 
                    className="p-3 hover:bg-accent cursor-pointer border-b last:border-0"
                    onClick={() => selectCustomer(c)}
                  >
                    <div className="font-medium">{c.name}</div>
                    <div className="text-xs text-muted-foreground">{c.mobile}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Selected Customer Tags (If manual entry) */}
        {!customer.id && (
           <div className="flex gap-2 items-center text-sm px-2">
             <span className="text-muted-foreground">Walk-in:</span>
             <Input 
                placeholder="Name" 
                className="h-8 w-40" 
                value={customer.name}
                onChange={e => setCustomer({...customer, name: e.target.value})}
              />
             <Input 
                placeholder="Mobile" 
                className="h-8 w-32"
                value={customer.mobile}
                onChange={e => setCustomer({...customer, mobile: e.target.value})}
              />
           </div>
        )}

        {/* Bill Items Table */}
        <BillItemsTable />
      </div>

      {/* Right Column: Checkout Summary */}
      <div className="flex-[3] max-w-sm shrink-0 h-full overflow-y-auto">
        <BillingSummary 
          onCompleteSale={handleCompleteSale}
          onPrint={() => handlePrint()}
          isSubmitting={isSubmitting}
          isPrinting={isPrinting}
        />
      </div>
    </div>
  )
}
