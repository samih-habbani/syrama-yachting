import { prisma } from '@/lib/prisma'
import { invoiceToPdfData } from '@/lib/invoice'
import { generateInvoicePdf } from '@/lib/invoice-pdf'
import { getSessionUserId } from '@/lib/session'

async function checkAuth() {
  const userId = await getSessionUserId()
  if (!userId) {
    throw new Error('Unauthorized')
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await checkAuth()
    const { id } = await params

    const invoice = await prisma.invoice.findUnique({ where: { id: parseInt(id) } })
    if (!invoice) {
      return Response.json({ error: 'Invoice not found' }, { status: 404 })
    }

    const pdfBuffer = await generateInvoicePdf(await invoiceToPdfData(invoice))

    return new Response(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${invoice.invoiceNumber}.pdf"`,
      },
    })
  } catch (error) {
    console.error('Invoice PDF error:', error)
    return Response.json({ error: 'Failed to generate invoice' }, { status: 500 })
  }
}
