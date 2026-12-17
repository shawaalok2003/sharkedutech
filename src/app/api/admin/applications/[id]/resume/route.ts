import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(
    request: Request,
    context: { params: Promise<{ id: string }> }
) {
    const session = await getServerSession(authOptions as any);
    const role = ((session as any)?.user as any)?.role;
    if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const app = await prisma.application.findUnique({
        where: { id },
        select: { name: true, resumeUrl: true },
    });

    if (!app || !app.resumeUrl) {
        return NextResponse.json({ error: 'Resume not found' }, { status: 404 });
    }

    if (!app.resumeUrl.startsWith('data:')) {
        return NextResponse.redirect(new URL(app.resumeUrl, request.url));
    }

    const match = app.resumeUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
        return NextResponse.json({ error: 'Invalid resume data' }, { status: 400 });
    }

    const mime = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    const ext =
        mime === 'application/pdf' ? 'pdf'
            : mime === 'image/jpeg' ? 'jpg'
                : mime === 'image/png' ? 'png'
                    : mime.split('/')[1] || 'pdf';
    const safeName = (app.name || 'candidate').replace(/[^a-zA-Z0-9_-]/g, '-');

    return new NextResponse(buffer, {
        headers: {
            'Content-Type': mime,
            'Content-Disposition': `attachment; filename="resume-${safeName}.${ext}"`,
            'Cache-Control': 'private, max-age=3600',
        },
    });
}
