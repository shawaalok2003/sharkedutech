import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Dynamic import to prevent build-time evaluation issues
    const { prisma } = await import("@/lib/prisma");

    const { searchParams } = new URL(request.url);
    let collegeId = searchParams.get("collegeId") || undefined;
    const role = (session.user as any).role;
    if (!collegeId && (role === "EMPLOYER" || role === "COLLEGE")) {
        const college = await prisma.college.findFirst({
            where: { adminId: ((session as any).user as any).id },
            select: { id: true }
        });

        if (!college) {
            return NextResponse.json({
                totalApplications: 0,
                pending: 0,
                shortlisted: 0,
                accepted: 0
            });
        }
        collegeId = college.id;
    }

    const grouped = await prisma.admissionApplication.groupBy({
        by: ["status"],
        where: collegeId ? { collegeId } : undefined,
        _count: { _all: true },
    });

    let totalApplications = 0, pending = 0, shortlisted = 0, accepted = 0;
    for (const row of grouped) {
        totalApplications += row._count._all;
        if (row.status === "Pending") pending += row._count._all;
        else if (row.status === "Shortlisted") shortlisted += row._count._all;
        else if (row.status === "Accepted") accepted += row._count._all;
    }

    return NextResponse.json({
        totalApplications,
        pending,
        shortlisted,
        accepted
    });
}
