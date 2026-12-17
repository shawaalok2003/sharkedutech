import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
    const { pathname } = req.nextUrl;
    const isApiRoute = pathname.startsWith("/api/admin");
    const isAdminLoginPage = pathname === "/admin/login";

    const token = await getToken({
        req,
        secret: process.env.NEXTAUTH_SECRET,
    });

    const role = token?.role as string | undefined;
    const isAdmin = role === "ADMIN" || role === "SUPER_ADMIN";

    if (isAdminLoginPage) {
        if (isAdmin) {
            return NextResponse.redirect(new URL("/admin", req.url));
        }
        return NextResponse.next();
    }

    if (!token) {
        if (isApiRoute) {
            return new NextResponse("Unauthorized", { status: 401 });
        }
        const loginUrl = new URL("/admin/login", req.url);
        if (pathname && pathname !== "/admin") {
            loginUrl.searchParams.set("callbackUrl", pathname);
        }
        return NextResponse.redirect(loginUrl);
    }

    if (!isAdmin) {
        if (isApiRoute) {
            return new NextResponse("Unauthorized", { status: 401 });
        }
        return NextResponse.redirect(new URL("/", req.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/admin/:path*", "/api/admin/:path*"],
};
