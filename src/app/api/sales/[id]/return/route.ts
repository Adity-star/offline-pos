import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { saleService } from '@/lib/services/sale.service'
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const items = Array.isArray(body?.items) ? body.items : []

    if (items.length === 0) {
      return NextResponse.json(
        { error: 'Select at least one item to return' },
        { status: 400 }
      )
    }

    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value
    const session = verifySessionToken(token)
    let userId = session?.userId

    if (!userId) {
      const user = await prisma.user.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: 'asc' },
      })
      if (!user) {
        return NextResponse.json(
          { error: 'No active user found' },
          { status: 400 }
        )
      }
      userId = user.id
    }

    const result = await saleService.returnItems(
      id,
      items,
      userId,
      body?.reason
    )

    return NextResponse.json(result)
  } catch (error) {
    console.error('POST /sales/[id]/return error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to process return' },
      { status: 400 }
    )
  }
}
