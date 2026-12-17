import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

// Short-lived in-memory cache so admin permission/role checks don't hit remote DB on every session read
const ADMIN_PERM_TTL_MS = 60_000;
const adminPermCache = new Map<string, { role: string; adminPermissions: string; fetchedAt: number }>();

export function invalidateAdminPermCache(userId?: string) {
    if (userId) {
        adminPermCache.delete(userId);
    } else {
        adminPermCache.clear();
    }
}

export const authOptions = {
    providers: [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                if (!credentials?.email) return null;

                const user = await prisma.user.findUnique({
                    where: { email: credentials.email },
                    select: {
                        id: true,
                        email: true,
                        name: true,
                        password: true,
                        role: true,
                        adminPermissions: true,
                    },
                });

                if (!user) return null;

                // Handle OTP login (passwordless)
                if (credentials.password === "" && user.password === "") {
                    return { 
                        id: user.id, 
                        email: user.email, 
                        name: user.name, 
                        role: user.role,
                        adminPermissions: user.adminPermissions 
                    };
                }

                if (!credentials.password) return null;

                const isValid = await bcrypt.compare(credentials.password, user.password);

                if (!isValid) return null;

                return { 
                    id: user.id, 
                    email: user.email, 
                    name: user.name, 
                    role: user.role,
                    adminPermissions: user.adminPermissions 
                };
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user }: any) {
            if (user) {
                token.role = user.role;
                token.adminPermissions = user.adminPermissions;
                token.permSyncedAt = Date.now();
            } else if (token?.sub && (token.role === 'ADMIN' || token.role === 'SUPER_ADMIN')) {
                const now = Date.now();
                const cached = adminPermCache.get(token.sub);
                if (cached && now - cached.fetchedAt < ADMIN_PERM_TTL_MS) {
                    token.role = cached.role;
                    token.adminPermissions = cached.adminPermissions;
                    token.permSyncedAt = cached.fetchedAt;
                    return token;
                }

                if (token.permSyncedAt && now - token.permSyncedAt < ADMIN_PERM_TTL_MS) {
                    return token;
                }

                // Keep session role and permissions synchronized with database (max once per 60s)
                try {
                    const dbUser = await prisma.user.findUnique({
                        where: { id: token.sub },
                        select: { adminPermissions: true, role: true, email: true }
                    });
                    if (dbUser) {
                        const resolvedRole = dbUser.email === 'admin@shark.com' ? 'SUPER_ADMIN' : dbUser.role;
                        const resolvedPerms = dbUser.email === 'admin@shark.com'
                            ? 'manage_jobs,manage_colleges,manage_admissions,manage_users,manage_videos'
                            : (dbUser.adminPermissions || '');
                        token.role = resolvedRole;
                        token.adminPermissions = resolvedPerms;
                        token.permSyncedAt = now;
                        adminPermCache.set(token.sub, {
                            role: resolvedRole,
                            adminPermissions: resolvedPerms,
                            fetchedAt: now,
                        });
                    }
                } catch (e) {
                    console.error("JWT adminPermissions fetch error:", e);
                }
            }
            return token;
        },
        async session({ session, token }: any) {
            if (session?.user) {
                session.user.role = token.role;
                session.user.adminPermissions = token.adminPermissions;
                session.user.id = token.sub;
            }
            return session;
        },
    },
    pages: {
        signIn: '/auth/signin',
    },
    session: {
        strategy: "jwt" as const,
    },
    secret: process.env.NEXTAUTH_SECRET,
};
