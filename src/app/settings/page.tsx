'use client'

import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import * as z from 'zod'
import { toast } from 'sonner'
import { Store, Server, ShieldCheck, Printer, Cog, KeyRound, Eye, EyeOff } from 'lucide-react'

import { useSettingsStore } from '@/store/settings.store'
import { PageHeader } from '@/components/shared/page-header'
import { PageLoading } from '@/components/shared/loading'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'

const settingsSchema = z.object({
  storeName: z.string().min(1, 'Store Name is required'),
  storeMobile: z.string().min(1, 'Mobile is required'),
  storeEmail: z.string().email().optional().or(z.literal('')),
  storeAddress: z.string().optional(),
  storeCity: z.string().optional(),
  gstNumber: z.string().optional(),
  termsConditions: z.string().optional(),
  
  invoicePrefix: z.string().optional(),
  taxPercentage: z.number().min(0).max(100),
  currencySymbol: z.string().min(1, 'Symbol required'),
  printTemplate: z.enum(['THERMAL_80MM', 'THERMAL_58MM', 'A4']),
  allowNegativeStock: z.boolean(),
  
  bankName: z.string().optional(),
  bankAccountName: z.string().optional(),
  bankAccountNumber: z.string().optional(),
  bankIfsc: z.string().optional(),
  bankBranch: z.string().optional(),
})

type SettingsFormValues = z.infer<typeof settingsSchema>

export default function SettingsPage() {
  const { settings, loadSettings, updateSettings } = useSettingsStore()
  const [systemStatus, setSystemStatus] = useState<any>(null)
  const [isSaving, setIsSaving] = useState(false)

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('Please fill in all password fields')
      return
    }
    if (newPassword.length < 4) {
      toast.error('New password must be at least 4 characters')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirm password do not match')
      return
    }

    try {
      setIsChangingPassword(true)
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to change password')
        return
      }
      toast.success('Password updated successfully')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch {
      toast.error('Failed to change password')
    } finally {
      setIsChangingPassword(false)
    }
  }

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      storeName: '',
      storeMobile: '',
      storeEmail: '',
      storeAddress: '',
      storeCity: '',
      gstNumber: '',
      termsConditions: '',
      invoicePrefix: 'INV-',
      taxPercentage: 0 as number,
      currencySymbol: '₹',
      printTemplate: 'THERMAL_80MM',
      allowNegativeStock: false,
      bankName: '',
      bankAccountName: '',
      bankAccountNumber: '',
      bankIfsc: '',
      bankBranch: '',
    }
  })

  useEffect(() => {
    loadSettings()
    fetch('/api/settings/status')
      .then(res => res.json())
      .then(d => setSystemStatus(d))
      .catch(() => console.error('Failed to get system status'))
  }, [])

  useEffect(() => {
    if (settings) {
      form.reset({
        storeName: settings.storeName || '',
        storeMobile: settings.storeMobile || '',
        storeEmail: settings.storeEmail || '',
        storeAddress: settings.storeAddress || '',
        storeCity: settings.storeCity || '',
        gstNumber: settings.gstNumber || '',
        termsConditions: settings.termsConditions || '',
        invoicePrefix: settings.invoicePrefix || 'INV-',
        taxPercentage: settings.taxPercentage || 0,
        currencySymbol: settings.currencySymbol || '₹',
        printTemplate: settings.printTemplate as any || 'THERMAL_80MM',
        allowNegativeStock: settings.allowNegativeStock || false,
        bankName: settings.bankName || '',
        bankAccountName: settings.bankAccountName || '',
        bankAccountNumber: settings.bankAccountNumber || '',
        bankIfsc: settings.bankIfsc || '',
        bankBranch: settings.bankBranch || '',
      })
    }
  }, [settings, form])

  const onSubmit = async (values: SettingsFormValues) => {
    try {
      setIsSaving(true)
      await updateSettings(values)
      toast.success('Settings saved successfully')
    } catch (error) {
      toast.error('Failed to save settings')
    } finally {
      setIsSaving(false)
    }
  }

  if (!settings) return <PageLoading />

  return (
    <div className="flex h-full flex-col space-y-6 p-6 overflow-auto">
      <PageHeader 
        title="Settings" 
        description="Manage your business profile, billing preferences, and system configuration." 
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        <div className="md:col-span-2 space-y-6">
          <form id="settings-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-lg">
                  <Store className="mr-2 h-5 w-5 text-primary" /> Store Profile
                </CardTitle>
                <CardDescription>
                  This information will be printed on your invoices and receipts.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Store Name *</label>
                    <Input {...form.register('storeName')} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Mobile Number *</label>
                    <Input {...form.register('storeMobile')} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Email Address</label>
                    <Input {...form.register('storeEmail')} type="email" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">GSTIN / Tax ID</label>
                    <Input {...form.register('gstNumber')} />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <label className="text-sm font-medium">Full Address</label>
                    <Input {...form.register('storeAddress')} />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <label className="text-sm font-medium">Terms & Conditions (Printed on Bill)</label>
                    <textarea
                      {...form.register('termsConditions')}
                      className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      placeholder="Returns allowed within 7 days with valid receipt."
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-lg">
                  <Cog className="mr-2 h-5 w-5 text-primary" /> Billing System Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Invoice Prefix</label>
                    <Input {...form.register('invoicePrefix')} placeholder="e.g. INV-" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Currency Symbol</label>
                    <Input {...form.register('currencySymbol')} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Default Tax %</label>
                    <Input {...form.register('taxPercentage')} type="number" step="0.1" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium flex items-center gap-2">
                      <Printer className="h-4 w-4" /> Print Format
                    </label>
                    <select
                      {...form.register('printTemplate')}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="A4">A4 Invoice (Professional)</option>
                      <option value="THERMAL_80MM">Thermal Receipt (80mm)</option>
                      <option value="THERMAL_58MM">Thermal Receipt (58mm)</option>
                    </select>
                  </div>
                  <div className="space-y-2 flex flex-col justify-end pb-2">
                    <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                      <input 
                        type="checkbox" 
                        {...form.register('allowNegativeStock')} 
                        className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                      />
                      Allow Billing Below 0 Stock
                    </label>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-lg">
                  <Server className="mr-2 h-5 w-5 text-blue-600" /> Bank Details
                </CardTitle>
                <CardDescription>
                  Bank details will be printed on A4 invoices for customer payments.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Bank Name</label>
                    <Input {...form.register('bankName')} placeholder="e.g. State Bank of India" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Account Name</label>
                    <Input {...form.register('bankAccountName')} placeholder="Account holder name" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Account Number</label>
                    <Input {...form.register('bankAccountNumber')} placeholder="Bank account number" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">IFSC Code</label>
                    <Input {...form.register('bankIfsc')} placeholder="e.g. SBIN0001234" />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <label className="text-sm font-medium">Branch</label>
                    <Input {...form.register('bankBranch')} placeholder="Bank branch name" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </form>
        </div>

        <div className="space-y-6">
          <Card>
             <CardContent className="p-6">
               <Button type="submit" form="settings-form" className="w-full h-12 text-lg font-medium" disabled={isSaving}>
                 {isSaving ? 'Saving...' : 'Save Settings'}
               </Button>
             </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center text-lg">
                <Server className="mr-2 h-5 w-5 text-blue-600" /> System Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b">
                 <span className="text-muted-foreground text-sm">Database</span>
                 <span className="inline-flex items-center px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                   <ShieldCheck className="w-3 h-3 mr-1" /> RUNNING
                 </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                 <span className="text-muted-foreground text-sm">Total Invoices</span>
                 <span className="font-semibold">{systemStatus?.totalSales || 0}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                 <span className="text-muted-foreground text-sm">Customers</span>
                 <span className="font-semibold">{systemStatus?.totalCustomers || 0}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                 <span className="text-muted-foreground text-sm">Products</span>
                 <span className="font-semibold">{systemStatus?.totalProducts || 0}</span>
              </div>
              <div className="flex justify-between items-center py-2 text-xs text-muted-foreground">
                 <span>App Version</span>
                 <span>v1.0.0 (Local Build)</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between text-lg">
                <span className="flex items-center">
                  <KeyRound className="mr-2 h-5 w-5 text-primary" /> Change Password
                </span>
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="text-muted-foreground hover:text-foreground p-1 rounded"
                  aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                >
                  {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </CardTitle>
              <CardDescription>
                Update the login password for your POS account.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Current Password</label>
                  <Input
                    type={showPasswords ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    autoComplete="current-password"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">New Password</label>
                  <Input
                    type={showPasswords ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min. 4 characters"
                    autoComplete="new-password"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Confirm New Password</label>
                  <Input
                    type={showPasswords ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                  />
                </div>
                <Button
                  type="submit"
                  variant="outline"
                  className="w-full mt-2"
                  disabled={isChangingPassword}
                >
                  {isChangingPassword ? 'Updating...' : 'Update Password'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
