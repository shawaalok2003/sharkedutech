import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { serverCache } from '@/lib/serverCache';

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const limit = Number(searchParams.get('limit')) || 20;

        const cached = serverCache.get<any>(`live-videos:${limit}`, 15000);
        if (cached) {
            return NextResponse.json(cached, {
                headers: {
                    'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=45'
                }
            });
        }

        const videos = await prisma.liveVideo.findMany({
            where: { isFeatured: true },
            orderBy: [
                { isLiveNow: 'desc' },
                { order: 'asc' },
                { createdAt: 'desc' }
            ],
            take: limit
        });

        const hasLiveNow = videos ? videos.some(v => v.isLiveNow) : false;
        const payload = {
            success: true,
            videos: videos || [],
            hasLiveNow
        };
        serverCache.set(`live-videos:${limit}`, payload);

        return NextResponse.json(payload, {
            headers: {
                'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=45'
            }
        });
    } catch (error) {
        console.error('Error fetching live videos:', error);
        return NextResponse.json({
            success: true,
            videos: [],
            hasLiveNow: false
        });
    }
}
