import { NextResponse } from 'next/server';
import { getServerSession } from "next-auth";
import { prisma } from '@/lib/prisma';
import { authOptions } from "@/lib/auth";

export async function GET(request: Request) {
    const session = await getServerSession(authOptions as any);
    const role = ((session as any)?.user as any)?.role;
    if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { searchParams } = new URL(request.url);
        const search = searchParams.get('search') || '';
        const status = searchParams.get('status') || '';

        const where: any = {};
        if (status && status !== 'ALL') {
            where.status = status;
        }

        if (search) {
            where.OR = [
                { fullName: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { receiptNumber: { contains: search, mode: 'insensitive' } },
                { qualification: { contains: search, mode: 'insensitive' } }
            ];
        }

        const [forms, groupedStats] = await Promise.all([
            prisma.candidateConsentForm.findMany({
                where,
                orderBy: { createdAt: 'desc' }
            }),
            prisma.candidateConsentForm.groupBy({
                by: ['status'],
                _count: { _all: true }
            })
        ]);

        let totalCount = 0, pendingCount = 0, approvedCount = 0, conditionalCount = 0;
        for (const g of groupedStats) {
            totalCount += g._count._all;
            if (g.status === 'Pending') pendingCount += g._count._all;
            else if (g.status === 'Approved') approvedCount += g._count._all;
            else if (g.status === 'Conditional (Training Req.)') conditionalCount += g._count._all;
        }

        return NextResponse.json({
            forms,
            stats: {
                total: totalCount,
                pending: pendingCount,
                approved: approvedCount,
                conditional: conditionalCount
            }
        });
    } catch (error) {
        console.error('Error fetching consent forms:', error);
        return NextResponse.json({ error: 'Failed to fetch consent forms' }, { status: 500 });
    }
}
