import { NextResponse } from 'next/server';
import { getServerSession } from "next-auth";
import { prisma } from '@/lib/prisma';
import { authOptions } from "@/lib/auth"; // Re-use connection/config

export const dynamic = 'force-dynamic';

export async function GET() {
    // 1. Get authenticated user
    const session = await getServerSession(authOptions);

    // Check if user is authenticated
    if (!session || !(session as any).user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: userId, role } = (session as any).user;

    // Allow both EMPLOYER and ADMIN / SUPER_ADMIN
    if (role !== 'EMPLOYER' && role !== 'ADMIN' && role !== 'SUPER_ADMIN') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    try {
        let activeJobsCount = 0, totalApplicants = 0, recentJobs: any[] = [];

        if (role === 'ADMIN' || role === 'SUPER_ADMIN') {
            // Admin sees GLOBAL stats
            [activeJobsCount, totalApplicants, recentJobs] = await Promise.all([
                prisma.job.count({ where: { status: 'Active' } }),
                prisma.application.count(),
                prisma.job.findMany({
                    orderBy: { createdAt: 'desc' },
                    take: 5,
                    include: {
                        _count: { select: { applications: true } },
                        employer: { select: { name: true } }
                    }
                })
            ]);
        } else {
            // Employer sees OWN stats
            [activeJobsCount, totalApplicants, recentJobs] = await Promise.all([
                prisma.job.count({ where: { employerId: userId, status: 'Active' } }),
                prisma.application.count({ where: { job: { employerId: userId } } }),
                prisma.job.findMany({
                    where: { employerId: userId },
                    orderBy: { createdAt: 'desc' },
                    take: 3,
                    include: { _count: { select: { applications: true } } }
                })
            ]);
        }

        return NextResponse.json({
            stats: {
                activeJobs: activeJobsCount,
                totalApplicants,
                shortlisted: 0
            },
            recentJobs
        });
    } catch (error) {
        return NextResponse.json({ error: 'Data fetch failed', details: String(error) }, { status: 500 });
    }
}
