import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from "next-auth";
import { authOptions, invalidateAdminPermCache } from "@/lib/auth";
import { sendAdminInviteEmail } from "@/lib/email";
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

export async function GET(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session || !(session as any).user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as any).role;
    if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    try {
        const subAdmins = await prisma.user.findMany({
            where: {
                role: { in: ['ADMIN', 'SUPER_ADMIN'] }
            },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                adminPermissions: true,
                isInviteAccepted: true,
                inviteToken: true,
                createdAt: true
            },
            orderBy: { createdAt: 'desc' }
        });

        return NextResponse.json(subAdmins);
    } catch (error) {
        console.error("Sub-admins fetch error:", error);
        return NextResponse.json({ error: 'Failed to fetch sub-admins' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session || !(session as any).user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as any).role;
    if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') {
        return NextResponse.json({ error: 'Only Super Admin can assign sub-admin access' }, { status: 403 });
    }

    try {
        const body = await request.json();
        const { email, name, permissions } = body;

        if (!email || !Array.isArray(permissions) || permissions.length === 0) {
            return NextResponse.json({ error: 'Email and at least one permission are required' }, { status: 400 });
        }

        const permString = permissions.join(',');
        const inviteToken = crypto.randomBytes(32).toString('hex');
        const tokenExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

        // Check if user already exists
        let user = await prisma.user.findUnique({ where: { email } });

        if (user) {
            // If user already has an active account with password, preserve their active status
            const hasExistingAccount = Boolean(user.password && user.isInviteAccepted);
            user = await prisma.user.update({
                where: { email },
                data: {
                    role: 'ADMIN',
                    adminPermissions: permString,
                    inviteToken,
                    inviteTokenExpires: tokenExpires,
                    isInviteAccepted: hasExistingAccount,
                    name: name || user.name
                }
            });
        } else {
            // Create new pending admin user
            const tempPassword = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10);
            user = await prisma.user.create({
                data: {
                    email,
                    name: name || email.split('@')[0],
                    password: tempPassword,
                    role: 'ADMIN',
                    adminPermissions: permString,
                    inviteToken,
                    inviteTokenExpires: tokenExpires,
                    isInviteAccepted: false
                }
            });
        }

        // Send Verification & Access Email
        invalidateAdminPermCache(user.id);
        const inviterName = session.user.name || session.user.email || 'Super Admin';
        const emailSent = await sendAdminInviteEmail(email, permissions, inviteToken, inviterName);

        const baseUrl = process.env.NEXTAUTH_URL || 'https://www.sharkedutech.com';
        const verifyLink = `${baseUrl}/auth/verify-admin?token=${inviteToken}&email=${encodeURIComponent(email)}`;

        return NextResponse.json({
            message: emailSent 
                ? `Admin access granted to ${email}. Verification email sent.` 
                : `Admin access granted to ${email}. Email dispatch failed — use direct verification link below.`,
            emailSent,
            verifyLink,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                permissions: user.adminPermissions,
                isInviteAccepted: user.isInviteAccepted,
                inviteToken: user.inviteToken
            }
        });
    } catch (error) {
        console.error("Grant admin access error:", error);
        return NextResponse.json({ error: 'Failed to grant admin access' }, { status: 500 });
    }
}

// Resend Email Endpoint
export async function PUT(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session || !(session as any).user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await request.json();
        const { email } = body;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || user.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Admin account not found' }, { status: 404 });
        }

        let inviteToken = user.inviteToken;
        if (!inviteToken) {
            inviteToken = crypto.randomBytes(32).toString('hex');
            await prisma.user.update({
                where: { email },
                data: {
                    inviteToken,
                    inviteTokenExpires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                }
            });
        }

        const permissions = user.adminPermissions ? user.adminPermissions.split(',') : ['manage_jobs'];
        const inviterName = session.user.name || session.user.email || 'Super Admin';
        const emailSent = await sendAdminInviteEmail(email, permissions, inviteToken, inviterName);

        const baseUrl = process.env.NEXTAUTH_URL || 'https://www.sharkedutech.com';
        const verifyLink = `${baseUrl}/auth/verify-admin?token=${inviteToken}&email=${encodeURIComponent(email)}`;

        return NextResponse.json({
            success: true,
            emailSent,
            message: emailSent 
                ? `Verification email resent successfully to ${email}` 
                : `Failed to resend email. Use the direct verification link.`,
            verifyLink
        });
    } catch (error) {
        console.error("Resend invite error:", error);
        return NextResponse.json({ error: 'Failed to resend verification email' }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session || !(session as any).user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as any).role;
    if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Sub-admin ID required' }, { status: 400 });
        }

        // Revoke admin permissions
        await prisma.user.update({
            where: { id },
            data: {
                role: 'CANDIDATE',
                adminPermissions: null,
                inviteToken: null
            }
        });
        invalidateAdminPermCache(id);

        return NextResponse.json({ message: 'Admin access revoked successfully' });
    } catch (error) {
        console.error("Revoke admin access error:", error);
        return NextResponse.json({ error: 'Failed to revoke admin access' }, { status: 500 });
    }
}
