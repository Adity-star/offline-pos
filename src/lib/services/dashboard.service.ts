import { prisma } from '@/lib/prisma'

export const dashboardService = {
  async getStats() {
    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

    // Run queries in parallel
    const [
      todaysSales,
      monthlySales,
      allTimeSales,
      todaysPurchases,
      monthlyPurchases,
      allTimePurchases,
      totalCustomers,
      totalSuppliers,
      totalProducts,
      pendingCustomerAmount,
      pendingSupplierAmount,
      allSalesWithPayments,
    ] = await Promise.all([
      // Today's revenue
      prisma.sale.aggregate({
        where: {
          isDeleted: false,
          createdAt: { gte: todayStart },
        },
        _sum: { grandTotal: true, totalProfit: true, labourCost: true, paidAmount: true },
        _count: { id: true },
      }),
      // Monthly revenue
      prisma.sale.aggregate({
        where: {
          isDeleted: false,
          createdAt: { gte: monthStart },
        },
        _sum: { grandTotal: true, totalProfit: true, labourCost: true, paidAmount: true },
        _count: { id: true },
      }),
      // All time revenue
      prisma.sale.aggregate({
        where: { isDeleted: false },
        _sum: { grandTotal: true, totalProfit: true, labourCost: true, paidAmount: true },
        _count: { id: true },
        _avg: { grandTotal: true },
      }),
      // Today's purchases
      prisma.purchase.aggregate({
        where: {
          isDeleted: false,
          createdAt: { gte: todayStart },
        },
        _sum: { grandTotal: true, paidAmount: true },
        _count: { id: true },
      }),
      // Monthly purchases
      prisma.purchase.aggregate({
        where: {
          isDeleted: false,
          createdAt: { gte: monthStart },
        },
        _sum: { grandTotal: true, paidAmount: true },
        _count: { id: true },
      }),
      // All time purchases
      prisma.purchase.aggregate({
        where: { isDeleted: false },
        _sum: { grandTotal: true, paidAmount: true },
        _count: { id: true },
      }),
      // Total customers
      prisma.customer.count(),
      // Total suppliers
      prisma.supplier.count(),
      // Total products sold (sum of quantities)
      prisma.saleItem.aggregate({
        _sum: { quantity: true },
      }),
      // Total pending from customers
      prisma.customer.aggregate({
        _sum: { pendingAmount: true },
      }),
      // Total pending to suppliers
      prisma.supplier.aggregate({
        _sum: { pendingAmount: true },
      }),
      // Payment mode breakdown (sales + any follow-up due payments)
      prisma.sale.findMany({
        where: { isDeleted: false },
        select: {
          paymentMode: true,
          paidAmount: true,
          createdAt: true,
          payments: {
            select: {
              amount: true,
              paymentMode: true,
              createdAt: true,
            },
          },
        },
      }),
    ])

    let todayCashPayment = 0
    let todayUpiPayment = 0
    let totalCashPayment = 0
    let totalUpiPayment = 0

    for (const sale of allSalesWithPayments) {
      const followUpTotal = sale.payments.reduce((sum, p) => sum + Number(p.amount ?? 0), 0)
      const initialPaid = Math.max(0, Number(sale.paidAmount ?? 0) - followUpTotal)
      const saleMode = String(sale.paymentMode || 'CASH').toUpperCase()
      const isSaleToday = sale.createdAt >= todayStart

      if (initialPaid > 0) {
        if (saleMode === 'CASH') {
          totalCashPayment += initialPaid
          if (isSaleToday) todayCashPayment += initialPaid
        } else if (saleMode === 'UPI') {
          totalUpiPayment += initialPaid
          if (isSaleToday) todayUpiPayment += initialPaid
        }
      }

      for (const p of sale.payments) {
        const amt = Number(p.amount ?? 0)
        const mode = String(p.paymentMode || 'CASH').toUpperCase()
        const isPaymentToday = p.createdAt >= todayStart
        if (amt > 0) {
          if (mode === 'CASH') {
            totalCashPayment += amt
            if (isPaymentToday) todayCashPayment += amt
          } else if (mode === 'UPI') {
            totalUpiPayment += amt
            if (isPaymentToday) todayUpiPayment += amt
          }
        }
      }
    }

    const todayCashIn = Number(todaysSales._sum.paidAmount ?? 0)
    const todayCashOut = Number(todaysPurchases._sum.paidAmount ?? 0)

    const monthlyCashIn = Number(monthlySales._sum.paidAmount ?? 0)
    const monthlyCashOut = Number(monthlyPurchases._sum.paidAmount ?? 0)

    const totalCashIn = Number(allTimeSales._sum.paidAmount ?? 0)
    const totalCashOut = Number(allTimePurchases._sum.paidAmount ?? 0)

    return {
      todayRevenue: Number(todaysSales._sum.grandTotal ?? 0),
      todaysProfit: Number(todaysSales._sum.totalProfit ?? 0),
      todaysTransactions: todaysSales._count.id,
      todaysLabourCost: Number(todaysSales._sum.labourCost ?? 0),
      todayCashIn,
      todayCashOut,
      todayNetCashFlow: todayCashIn - todayCashOut,
      todayCashPayment,
      todayUpiPayment,
      totalCashPayment,
      totalUpiPayment,

      monthlyRevenue: Number(monthlySales._sum.grandTotal ?? 0),
      monthlyProfit: Number(monthlySales._sum.totalProfit ?? 0),
      monthlyTransactions: monthlySales._count.id,
      monthlyLabourCost: Number(monthlySales._sum.labourCost ?? 0),
      monthlyCashIn,
      monthlyCashOut,
      monthlyNetCashFlow: monthlyCashIn - monthlyCashOut,

      totalRevenue: Number(allTimeSales._sum.grandTotal ?? 0),
      totalProfit: Number(allTimeSales._sum.totalProfit ?? 0),
      totalTransactions: allTimeSales._count.id,
      totalLabourCost: Number(allTimeSales._sum.labourCost ?? 0),
      avgOrderValue: Number(allTimeSales._avg.grandTotal ?? 0),

      totalPurchases: Number(allTimePurchases._sum.grandTotal ?? 0),
      totalPurchasesCount: allTimePurchases._count.id,
      totalCashIn,
      totalCashOut,
      netCashFlow: totalCashIn - totalCashOut,

      totalCustomers,
      totalSuppliers,
      totalProductsSold: totalProducts._sum.quantity ?? 0,
      pendingRecovery: Number(pendingCustomerAmount._sum.pendingAmount ?? 0),
      supplierPendingDues: Number(pendingSupplierAmount._sum.pendingAmount ?? 0),
    }
  },

  async getDailySales(days = 30) {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)
    const startMs = startDate.getTime()

    const sales = await prisma.$queryRaw<
      Array<{ date: string; revenue: number; profit: number; count: bigint | number }>
    >`
      SELECT
        DATE(createdAt / 1000, 'unixepoch') as date,
        SUM(CAST(grandTotal AS REAL)) as revenue,
        SUM(CAST(totalProfit AS REAL)) as profit,
        COUNT(*) as count
      FROM Sale
      WHERE isDeleted = 0 AND createdAt >= ${startMs}
      GROUP BY DATE(createdAt / 1000, 'unixepoch')
      ORDER BY date ASC
    `

    return sales.map((row) => ({
      date: row.date,
      revenue: Number(row.revenue ?? 0),
      profit: Number(row.profit ?? 0),
      count: Number(row.count ?? 0),
    }))
  },

  async getTopProducts(limit = 10) {
    const products = await prisma.$queryRaw<
      Array<{ productName: string; totalQuantity: number; totalRevenue: number }>
    >`
      SELECT
        productName,
        SUM(quantity) as totalQuantity,
        SUM(CAST(totalPrice AS REAL)) as totalRevenue
      FROM SaleItem
      GROUP BY productName
      ORDER BY totalQuantity DESC
      LIMIT ${limit}
    `

    return products.map((row, index) => ({
      id: String(index + 1),
      name: row.productName,
      sku: '—',
      _count: { sales: Number(row.totalQuantity ?? 0) },
      totalRevenue: Number(row.totalRevenue ?? 0),
    }))
  },

  async getMonthlySales(months = 12) {
    const startDate = new Date()
    startDate.setMonth(startDate.getMonth() - months)
    const startMs = startDate.getTime()

    const sales = await prisma.$queryRaw<
      Array<{ month: string; revenue: number; profit: number; count: bigint | number }>
    >`
      SELECT
        strftime('%Y-%m', createdAt / 1000, 'unixepoch') as month,
        SUM(CAST(grandTotal AS REAL)) as revenue,
        SUM(CAST(totalProfit AS REAL)) as profit,
        COUNT(*) as count
      FROM Sale
      WHERE isDeleted = 0 AND createdAt >= ${startMs}
      GROUP BY strftime('%Y-%m', createdAt / 1000, 'unixepoch')
      ORDER BY month ASC
    `

    return sales.map((row) => ({
      month: row.month,
      revenue: Number(row.revenue ?? 0),
      profit: Number(row.profit ?? 0),
      count: Number(row.count ?? 0),
    }))
  },
}
