'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Printer, Trash2, IndianRupee, CheckCircle2, AlertCircle, Clock, Banknote, Smartphone, CreditCard, Building2, RotateCcw } from 'lucide-react'
import { format } from 'date-fns'

import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { PageLoading } from '@/components/shared/loading'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { printSaleById } from '@/lib/print-invoice'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export default function SaleDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [sale, setSale] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [isPrinting, setIsPrinting] = useState(false)

  // Payment dialog state
  const [isPaymentOpen, setIsPaymentOpen] = useState(false)
  const [payAmount, setPayAmount] = useState('')
  const [payMode, setPayMode] = useState<'CASH' | 'UPI' | 'CARD' | 'CREDIT'>('CASH')
  const [payNotes, setPayNotes] = useState('')
  const [isRecordingPayment, setIsRecordingPayment] = useState(false)

  // Return / Exchange dialog state
  const [isReturnOpen, setIsReturnOpen] = useState(false)
  const [returnQuantities, setReturnQuantities] = useState<Record<string, number>>({})
  const [returnReason, setReturnReason] = useState('')
  const [isProcessingReturn, setIsProcessingReturn] = useState(false)

  const handleOpenReturnDialog = () => {
    const initial: Record<string, number> = {}
    for (const item of (sale?.saleItems ?? sale?.items ?? [])) {
      initial[item.id] = 0
    }
    setReturnQuantities(initial)
    setReturnReason('')
    setIsReturnOpen(true)
  }

  const handleProcessReturn = async () => {
    const itemsToReturn = Object.entries(returnQuantities)
      .filter(([, qty]) => qty > 0)
      .map(([saleItemId, quantity]) => ({ saleItemId, quantity }))

    if (itemsToReturn.length === 0) {
      toast.error('Select at least one item quantity to return')
      return
    }

    try {
      setIsProcessingReturn(true)
      const res = await fetch(`/api/sales/${sale.id}/return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: itemsToReturn,
          reason: returnReason.trim() || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to process return')

      const refundMsg = data.refundAmount > 0
        ? ` Refund to customer: ₹${Number(data.refundAmount).toFixed(2)}.`
        : ''
      toast.success(`Return processed & stock updated.${refundMsg}`)
      setIsReturnOpen(false)
      await loadSale()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Return failed')
    } finally {
      setIsProcessingReturn(false)
    }
  }

  const loadSale = async () => {
    if (!params.id) return
    try {
      const res = await fetch(`/api/sales/${params.id}`)
      const d = await res.json()
      if (d.error) throw new Error(d.error)
      setSale(d)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSale()
  }, [params.id])

  const handlePrint = async () => {
    if (!sale?.id) return
    try {
      setIsPrinting(true)
      await printSaleById(sale.id)
      toast.success('Bill sent to printer')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Print failed')
    } finally {
      setIsPrinting(false)
    }
  }

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/sales/${sale.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete sale')
      toast.success('Sale deleted successfully. Stock and ledger updated.')
      router.push('/sales')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Delete failed')
      setIsDeleteOpen(false)
    }
  }

  const handleRecordPayment = async () => {
    const amount = Number(payAmount)
    const dueAmount = Number(sale.dueAmount)

    if (!amount || amount <= 0) {
      toast.error('Enter a valid payment amount')
      return
    }
    if (amount > dueAmount) {
      toast.error(`Amount cannot exceed due amount of ₹${dueAmount.toFixed(2)}`)
      return
    }

    try {
      setIsRecordingPayment(true)
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          saleId: sale.id,
          customerId: sale.customerId || null,
          amount,
          paymentMode: payMode,
          notes: payNotes || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to record payment')

      toast.success(`₹${amount.toFixed(2)} payment recorded successfully!`)
      setIsPaymentOpen(false)
      setPayAmount('')
      setPayNotes('')
      setPayMode('CASH')
      // Reload sale data to reflect new status
      await loadSale()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Payment failed')
    } finally {
      setIsRecordingPayment(false)
    }
  }

  if (loading) return <PageLoading />
  if (!sale) return <div className="p-6">Invoice not found</div>

  const lineItems = sale.saleItems ?? sale.items ?? []
  const customerName = sale.customer?.name ?? sale.customerName ?? 'Walk-in Customer'
  const customerMobile = sale.customer?.mobile ?? sale.customerMobile ?? null
  const grandTotal = Number(sale.grandTotal)
  const paidAmount = Number(sale.paidAmount)
  const dueAmount = Number(sale.dueAmount)

  const statusColor = sale.paymentStatus === 'PAID'
    ? 'bg-emerald-100 text-emerald-700'
    : sale.paymentStatus === 'PARTIAL'
      ? 'bg-amber-100 text-amber-700'
      : 'bg-destructive/10 text-destructive'

  const StatusIcon = sale.paymentStatus === 'PAID'
    ? CheckCircle2
    : sale.paymentStatus === 'PARTIAL'
      ? Clock
      : AlertCircle

  const canRecordPayment = sale.paymentStatus !== 'PAID' && dueAmount > 0

  const modeKey = String(sale.paymentMode || 'CASH').toUpperCase()
  const paymentModeMeta =
    modeKey === 'UPI'
      ? { label: 'UPI', className: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800', icon: Smartphone }
      : modeKey === 'CARD'
        ? { label: 'Card', className: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800', icon: CreditCard }
        : modeKey === 'CREDIT'
          ? { label: 'Credit', className: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800', icon: Building2 }
          : { label: 'Cash', className: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800', icon: Banknote }
  const PaymentModeIcon = paymentModeMeta.icon

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between p-6 pb-2 shrink-0">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <PageHeader
            title={`Invoice ${sale.invoiceNumber}`}
            description={format(new Date(sale.createdAt), 'MMMM do yyyy, h:mm a')}
          />
        </div>
        <div className="flex items-center gap-3">
          {canRecordPayment && (
            <Button
              variant="default"
              onClick={() => {
                setPayAmount(dueAmount.toFixed(2))
                setIsPaymentOpen(true)
              }}
            >
              <IndianRupee className="w-4 h-4 mr-2" />
              Collect Payment
            </Button>
          )}
          {lineItems.length > 0 && (
            <Button variant="outline" onClick={handleOpenReturnDialog}>
              <RotateCcw className="w-4 h-4 mr-2" /> Return / Exchange
            </Button>
          )}
          <Button variant="outline" onClick={handlePrint} disabled={isPrinting}>
            <Printer className="w-4 h-4 mr-2" /> {isPrinting ? 'Printing...' : 'Print'}
          </Button>
          <Button variant="destructive" onClick={() => setIsDeleteOpen(true)}>
            <Trash2 className="w-4 h-4 mr-2" /> Delete Invoice
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6 pt-4 grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-[50px]">#</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">Rate</TableHead>
                  <TableHead className="text-center">Qty</TableHead>
                  {lineItems.some((i: any) => Number(i.discountPercent) > 0) && (
                    <TableHead className="text-center">Disc%</TableHead>
                  )}
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lineItems.map((item: any, idx: number) => {
                  const rate = Number(item.unitPrice ?? item.sellingPriceAtSale ?? item.saleRate ?? 0)
                  const amount = Number(item.totalPrice ?? rate * item.quantity)
                  const name = item.productName ?? item.product?.name ?? '—'
                  const sku = item.sku ?? item.product?.sku ?? '—'
                  const discPct = Number(item.discountPercent ?? 0)
                  const hasDisc = lineItems.some((i: any) => Number(i.discountPercent) > 0)

                  return (
                    <TableRow key={item.id}>
                      <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
                      <TableCell>
                        <div className="font-medium">{name}</div>
                        <div className="text-xs text-muted-foreground">SKU: {sku}</div>
                      </TableCell>
                      <TableCell className="text-right">₹{rate.toFixed(2)}</TableCell>
                      <TableCell className="text-center">{item.quantity}</TableCell>
                      {hasDisc && (
                        <TableCell className="text-center">
                          {discPct > 0 ? (
                            <span className="text-destructive text-xs font-medium">{discPct}%</span>
                          ) : '—'}
                        </TableCell>
                      )}
                      <TableCell className="text-right font-medium">
                        ₹{amount.toFixed(2)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-lg">Customer Info</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-1">
              <div className="font-medium">{customerName}</div>
              {customerMobile && <div className="text-muted-foreground">{customerMobile}</div>}
              {sale.customer && sale.customer.address && (
                <div className="text-sm text-muted-foreground mt-2">{sale.customer.address}</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-lg">Payment Summary</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-3">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>₹{(grandTotal + Number(sale.discountAmount ?? 0) - Number(sale.labourCost ?? 0)).toFixed(2)}</span>
              </div>

              {Number(sale.discountAmount ?? 0) > 0 && (
                <div className="flex justify-between text-destructive">
                  <span>Discount</span>
                  <span>- ₹{Number(sale.discountAmount).toFixed(2)}</span>
                </div>
              )}

              {Number(sale.labourCost ?? 0) > 0 && (
                <div className="flex justify-between text-blue-600">
                  <span>GST ({Number(sale.gstPercentage ?? 0)}%)</span>
                  <span>+ ₹{Number(sale.labourCost).toFixed(2)}</span>
                </div>
              )}

              <Separator />

              <div className="flex justify-between font-bold text-lg">
                <span>Grand Total</span>
                <span className="text-primary">₹{grandTotal.toFixed(2)}</span>
              </div>

              <Separator />

              {/* Paid / Due breakdown */}
              <div className="flex justify-between text-emerald-700">
                <span className="text-sm font-medium">Amount Paid</span>
                <span className="font-bold">₹{paidAmount.toFixed(2)}</span>
              </div>

              {dueAmount > 0 && (
                <div className="flex justify-between text-destructive">
                  <span className="text-sm font-medium">Balance Due</span>
                  <span className="font-bold">₹{dueAmount.toFixed(2)}</span>
                </div>
              )}

              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-muted-foreground">Payment Mode</span>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-medium ${paymentModeMeta.className}`}>
                  <PaymentModeIcon className="w-3.5 h-3.5" />
                  {paymentModeMeta.label}
                </span>
              </div>

              <div className={`pt-2 flex justify-between items-center p-2 rounded ${statusColor} bg-opacity-10`}>
                <span className="text-sm font-medium flex items-center gap-1">
                  <StatusIcon className="w-4 h-4" />
                  Status
                </span>
                <span className={`inline-flex px-2 py-1 rounded text-xs font-semibold ${statusColor}`}>
                  {sale.paymentStatus}
                </span>
              </div>

              {/* Payment history */}
              {sale.payments && sale.payments.length > 0 && (
                <div className="mt-2 pt-2 border-t space-y-2">
                  <div className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Payment History</div>
                  {sale.payments.map((p: any) => (
                    <div key={p.id} className="flex justify-between text-sm">
                      <div>
                        <div className="font-medium">{p.paymentMode}</div>
                        <div className="text-xs text-muted-foreground">
                          {format(new Date(p.createdAt), 'dd MMM yyyy, hh:mm a')}
                        </div>
                      </div>
                      <div className="font-bold text-emerald-700">₹{Number(p.amount).toFixed(2)}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Return / Invoice Notes */}
              {sale.notes && (
                <div className="mt-2 pt-2 border-t space-y-1">
                  <div className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Notes / Returns</div>
                  <div className="text-xs whitespace-pre-line text-muted-foreground bg-muted/40 rounded-md p-2 border">
                    {sale.notes}
                  </div>
                </div>
              )}

              {canRecordPayment && (
                <Button
                  className="w-full mt-2"
                  onClick={() => {
                    setPayAmount(dueAmount.toFixed(2))
                    setIsPaymentOpen(true)
                  }}
                >
                  <IndianRupee className="w-4 h-4 mr-2" />
                  Collect ₹{dueAmount.toFixed(2)} Due
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Record Payment Dialog */}
      <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="bg-muted/50 rounded-lg p-3 space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Grand Total</span>
                <span className="font-medium">₹{grandTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Already Paid</span>
                <span className="font-medium text-emerald-700">₹{paidAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold">
                <span>Balance Due</span>
                <span className="text-destructive">₹{dueAmount.toFixed(2)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="pay-amount">Amount Received</Label>
              <Input
                id="pay-amount"
                type="number"
                min={0.01}
                max={dueAmount}
                step={0.01}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder={dueAmount.toFixed(2)}
                className="text-right text-lg font-bold"
              />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  onClick={() => setPayAmount(dueAmount.toFixed(2))}
                >
                  Full amount
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  onClick={() => setPayAmount((dueAmount / 2).toFixed(2))}
                >
                  Half
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Payment Mode</Label>
              <Select value={payMode} onValueChange={(v: any) => setPayMode(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH">Cash</SelectItem>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="CARD">Card</SelectItem>
                  <SelectItem value="CREDIT">Credit</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="pay-notes">Notes (optional)</Label>
              <Input
                id="pay-notes"
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                placeholder="e.g. UPI ref: 123456"
              />
            </div>

            {Number(payAmount) > 0 && Number(payAmount) < dueAmount && (
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-md px-3 py-2 text-sm">
                <span className="text-amber-700 dark:text-amber-300 font-medium">
                  Remaining due after this: ₹{(dueAmount - Number(payAmount)).toFixed(2)}
                </span>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPaymentOpen(false)} disabled={isRecordingPayment}>
              Cancel
            </Button>
            <Button onClick={handleRecordPayment} disabled={isRecordingPayment || !payAmount}>
              {isRecordingPayment ? 'Recording...' : 'Record Payment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Return / Exchange Dialog */}
      <Dialog open={isReturnOpen} onOpenChange={setIsReturnOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RotateCcw className="h-5 w-5 text-primary" />
              Return / Exchange Items
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-xs text-muted-foreground">
              Choose the quantity being returned for each item. Physical products are automatically added back to inventory stock, and the invoice total & balance are recalculated.
            </p>

            <div className="border rounded-md divide-y max-h-64 overflow-auto">
              {lineItems.map((item: any) => {
                const maxQty = Number(item.quantity) || 0
                const retQty = returnQuantities[item.id] ?? 0
                const unitPrice = Number(item.unitPrice ?? item.sellingPriceAtSale ?? 0)
                const isService = item.sku === 'SERVICE' || item.sku === 'SERVICE-CUSTOM'

                return (
                  <div key={item.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{item.productName ?? item.product?.name ?? 'Item'}</div>
                      <div className="text-xs text-muted-foreground">
                        Sold: {maxQty} × ₹{unitPrice.toFixed(2)}
                        {isService ? ' • Service (no stock)' : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Label className="text-xs text-muted-foreground">Return:</Label>
                      <Input
                        type="number"
                        min={0}
                        max={maxQty}
                        step={1}
                        value={retQty}
                        onChange={(e) => {
                          const val = Math.max(0, Math.min(maxQty, parseInt(e.target.value, 10) || 0))
                          setReturnQuantities((prev) => ({ ...prev, [item.id]: val }))
                        }}
                        className="w-20 h-8 text-center font-semibold"
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="return-reason">Reason (optional)</Label>
              <Input
                id="return-reason"
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                placeholder="e.g. Defective piece, wrong model, customer exchange"
              />
            </div>

            {(() => {
              const estimatedReturn = lineItems.reduce((sum: number, item: any) => {
                const retQty = returnQuantities[item.id] ?? 0
                if (retQty <= 0) return sum
                const unitPrice = Number(item.unitPrice ?? item.sellingPriceAtSale ?? 0)
                const discPct = Number(item.discountPercent ?? 0)
                const gross = unitPrice * retQty
                return sum + (gross - (gross * discPct) / 100)
              }, 0)
              if (estimatedReturn <= 0) return null
              return (
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-md px-3 py-2 flex justify-between text-sm font-medium text-amber-800 dark:text-amber-200">
                  <span>Estimated Return Value</span>
                  <span>₹{estimatedReturn.toFixed(2)}</span>
                </div>
              )
            })()}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsReturnOpen(false)} disabled={isProcessingReturn}>
              Cancel
            </Button>
            <Button onClick={handleProcessReturn} disabled={isProcessingReturn}>
              {isProcessingReturn ? 'Processing...' : 'Confirm Return'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="Delete Invoice"
        description="Are you absolutely sure? This will delete the invoice, restock the inventory, and reverse the customer balance adjustment. This action cannot be undone."
        variant="destructive"
        onConfirm={handleDelete}
      />
    </div>
  )
}

