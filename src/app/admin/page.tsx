import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { LiveVideosAdminSection, LiveVideo, LiveVideoStats } from "@/components/admin/LiveVideosAdminSection";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
    const session = await getServerSession(authOptions as any);
    const user = (session as any)?.user;
    const role = user?.role;
    const isSuper = role === "SUPER_ADMIN";
    const userPerms: string[] = typeof user?.adminPermissions === 'string'
        ? user.adminPermissions.split(',')
        : [];

    const hasJobs = isSuper || userPerms.includes('manage_jobs');
    const hasColleges = isSuper || userPerms.includes('manage_colleges');
    const hasAdmissions = isSuper || userPerms.includes('manage_admissions');
    const hasUsers = isSuper || userPerms.includes('manage_users');
    const hasVideos = isSuper || userPerms.includes('manage_videos');

    let userCount = 0, jobCount = 0, applicationCount = 0, collegeCount = 0, courseCount = 0, admissionCount = 0, inquiryCount = 0, consentCount = 0;
    let initialVideos: LiveVideo[] = [];
    let initialVideoStats: LiveVideoStats = { total: 0, liveNow: 0, upcoming: 0, recorded: 0 };

    try {
        const [
            uC, jC, aC, csC, colC, inqC, crsC, admC, rawVideos
        ] = await Promise.all([
            hasUsers ? prisma.user.count() : Promise.resolve(0),
            hasJobs ? prisma.job.count() : Promise.resolve(0),
            hasJobs ? prisma.application.count() : Promise.resolve(0),
            hasJobs ? prisma.candidateConsentForm.count() : Promise.resolve(0),
            hasColleges ? prisma.college.count() : Promise.resolve(0),
            hasColleges ? prisma.collegePartnerInquiry.count() : Promise.resolve(0),
            hasAdmissions ? prisma.course.count() : Promise.resolve(0),
            hasAdmissions ? prisma.admissionApplication.count() : Promise.resolve(0),
            hasVideos
                ? prisma.liveVideo.findMany({
                    orderBy: [
                        { isLiveNow: 'desc' },
                        { order: 'asc' },
                        { createdAt: 'desc' }
                    ]
                })
                : Promise.resolve([])
        ]);
        userCount = uC;
        jobCount = jC;
        applicationCount = aC;
        consentCount = csC;
        collegeCount = colC;
        inquiryCount = inqC;
        courseCount = crsC;
        admissionCount = admC;

        if (hasVideos && Array.isArray(rawVideos)) {
            let liveNow = 0, upcoming = 0, recorded = 0;
            initialVideos = rawVideos.map((v) => {
                if (v.isLiveNow) liveNow++;
                if (v.status === 'UPCOMING') upcoming++;
                else if (v.status === 'RECORDED') recorded++;
                return {
                    id: v.id,
                    title: v.title,
                    description: v.description,
                    category: v.category || 'Live Session',
                    videoType: v.videoType,
                    youtubeUrl: v.youtubeUrl,
                    youtubeId: v.youtubeId,
                    videoUrl: v.videoUrl,
                    thumbnailUrl: v.thumbnailUrl,
                    status: v.status,
                    isLiveNow: v.isLiveNow,
                    isFeatured: v.isFeatured,
                    duration: v.duration,
                    speakerName: v.speakerName,
                    speakerTitle: v.speakerTitle,
                    scheduledAt: v.scheduledAt ? v.scheduledAt.toISOString() : null,
                    viewsCount: v.viewsCount,
                    createdAt: v.createdAt.toISOString(),
                };
            });
            initialVideoStats = {
                total: rawVideos.length,
                liveNow,
                upcoming,
                recorded,
            };
        }
    } catch (e) {
        console.error('[AdminDashboard] DB error:', e);
    }

    const liveVideoCount = initialVideoStats.total;
    const liveNowCount = initialVideoStats.liveNow;

    return (
        <div>
            <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <div>
                    <h1 style={{ fontSize: '1.875rem', fontWeight: 700, color: 'var(--primary)' }}>Admin Dashboard</h1>
                    <p style={{ color: 'var(--muted-foreground)' }}>
                        {isSuper ? 'Super Admin System Overview and Analytics' : 'Assigned Sub-Admin Dashboard & Analytics'}
                    </p>
                </div>
                {hasJobs && (
                    <Link href="/admin/approvals">
                        <Button>Manage Approvals</Button>
                    </Link>
                )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                {hasUsers && (
                    <Card style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '1rem' }}>
                        <CardHeader>
                            <CardTitle style={{ fontSize: '1.1rem', color: '#475569' }}>Total Registered Users</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--primary)' }}>{userCount}</div>
                        </CardContent>
                    </Card>
                )}

                {hasJobs && (
                    <>
                        <Card style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '1rem' }}>
                            <CardHeader>
                                <CardTitle style={{ fontSize: '1.1rem', color: '#475569' }}>Total Active Jobs</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#f59e0b' }}>{jobCount}</div>
                            </CardContent>
                        </Card>

                        <Card style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '1rem' }}>
                            <CardHeader>
                                <CardTitle style={{ fontSize: '1.1rem', color: '#475569' }}>Job Applications</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#10b981' }}>{applicationCount}</div>
                            </CardContent>
                        </Card>

                        <Link href="/admin/consent-forms" style={{ textDecoration: 'none' }}>
                            <Card style={{ background: '#ffffff', border: '1px solid #bfdbfe', borderTop: '4px solid #002147', borderRadius: '1rem', cursor: 'pointer', transition: 'transform 0.2s ease' }}>
                                <CardHeader>
                                    <CardTitle style={{ fontSize: '1.1rem', color: '#002147', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <span>Candidate Consent Forms</span>
                                        <span style={{ fontSize: '0.8rem', background: '#e0f2fe', color: '#0369a1', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>View all &rarr;</span>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#002147' }}>{consentCount}</div>
                                </CardContent>
                            </Card>
                        </Link>
                    </>
                )}

                {hasVideos && (
                    <Link href="/admin/live-videos" style={{ textDecoration: 'none' }}>
                        <Card style={{
                            background: liveNowCount > 0 ? 'linear-gradient(135deg, #ffffff 0%, #fef2f2 100%)' : '#ffffff',
                            border: liveNowCount > 0 ? '1px solid #fca5a5' : '1px solid #e2e8f0',
                            borderTop: liveNowCount > 0 ? '4px solid #ef4444' : '4px solid #002147',
                            borderRadius: '1rem',
                            cursor: 'pointer',
                            transition: 'transform 0.2s ease'
                        }}>
                            <CardHeader>
                                <CardTitle style={{ fontSize: '1.1rem', color: liveNowCount > 0 ? '#991b1b' : '#002147', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <span>📺 Live Streams & Videos</span>
                                    <span style={{
                                        fontSize: '0.8rem',
                                        background: liveNowCount > 0 ? '#fee2e2' : '#f1f5f9',
                                        color: liveNowCount > 0 ? '#b91c1c' : '#475569',
                                        padding: '0.2rem 0.5rem',
                                        borderRadius: '4px',
                                        fontWeight: 700
                                    }}>
                                        {liveNowCount > 0 ? '🔴 LIVE NOW' : 'Manage →'}
                                    </span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div style={{ fontSize: '2.25rem', fontWeight: 800, color: liveNowCount > 0 ? '#dc2626' : '#002147' }}>
                                    {liveVideoCount}
                                </div>
                            </CardContent>
                        </Card>
                    </Link>
                )}

                {hasColleges && (
                    <>
                        <Card style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '1rem' }}>
                            <CardHeader>
                                <CardTitle style={{ fontSize: '1.1rem', color: '#475569' }}>Partner Colleges</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#6366f1' }}>{collegeCount}</div>
                            </CardContent>
                        </Card>

                        <Card style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '1rem' }}>
                            <CardHeader>
                                <CardTitle style={{ fontSize: '1.1rem', color: '#475569' }}>College Inquiries</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#ec4899' }}>{inquiryCount}</div>
                            </CardContent>
                        </Card>
                    </>
                )}

                {hasAdmissions && (
                    <>
                        <Card style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '1rem' }}>
                            <CardHeader>
                                <CardTitle style={{ fontSize: '1.1rem', color: '#475569' }}>Offered Courses</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#8b5cf6' }}>{courseCount}</div>
                            </CardContent>
                        </Card>

                        <Card style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '1rem' }}>
                            <CardHeader>
                                <CardTitle style={{ fontSize: '1.1rem', color: '#475569' }}>Student Admissions</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#3b82f6' }}>{admissionCount}</div>
                            </CardContent>
                        </Card>
                    </>
                )}
            </div>

            {/* Embedded Live Streaming & Video Manager in Main Admin Panel */}
            {hasVideos && (
                <div style={{ marginTop: '2.5rem', paddingTop: '2rem', borderTop: '2px solid #e2e8f0' }}>
                    <LiveVideosAdminSection initialVideos={initialVideos} initialStats={initialVideoStats} />
                </div>
            )}
        </div>
    );
}
