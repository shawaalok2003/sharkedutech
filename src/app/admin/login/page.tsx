"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn, signOut } from "next-auth/react";
import { AuthLayout } from "@/components/layout/AuthLayout";

function AdminLoginContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const verified = searchParams.get("verified") === "true";
    const rawCallback = searchParams.get("callbackUrl") || "/admin";
    const safeCallback =
        rawCallback.startsWith("/admin") && rawCallback !== "/admin/login"
            ? rawCallback
            : "/admin";

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleAdminLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const result = await signIn("credentials", {
                email,
                password,
                redirect: false,
            });

            if (result?.error) {
                setError("Invalid admin email or password");
                setLoading(false);
                return;
            }

            const response = await fetch("/api/auth/session");
            const session = await response.json();
            const userRole = session?.user?.role;

            if (userRole === "ADMIN" || userRole === "SUPER_ADMIN") {
                router.push(safeCallback);
                router.refresh();
                return;
            }

            // Reject non-admin accounts on /admin/login
            await signOut({ redirect: false });
            setError("Access denied. This login route is restricted to Administrators only.");
            setLoading(false);
        } catch (err) {
            setError("Login failed. Please try again.");
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Admin Portal Login"
            subtitle="Sign in with your administrator credentials to manage the platform"
        >
            {verified && (
                <div
                    style={{
                        padding: "0.85rem 1rem",
                        borderRadius: "0.75rem",
                        backgroundColor: "#F0FDF4",
                        border: "1px solid #86EFAC",
                        color: "#166534",
                        fontSize: "0.88rem",
                        fontWeight: 600,
                        marginBottom: "1.5rem",
                    }}
                >
                    Admin account verified! Sign in below to access the Admin Dashboard.
                </div>
            )}

            {error && (
                <div
                    style={{
                        padding: "0.85rem 1rem",
                        borderRadius: "0.75rem",
                        backgroundColor: "#FEF2F2",
                        border: "1px solid #FCA5A5",
                        color: "#DC2626",
                        fontSize: "0.88rem",
                        fontWeight: 500,
                        marginBottom: "1.5rem",
                    }}
                >
                    {error}
                </div>
            )}

            <form
                onSubmit={handleAdminLogin}
                style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}
            >
                <div>
                    <label
                        style={{
                            display: "block",
                            marginBottom: "0.5rem",
                            fontWeight: 600,
                            fontSize: "0.9rem",
                            color: "#0f172a",
                        }}
                    >
                        Admin Email Address
                    </label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={loading}
                        placeholder="admin@sharkedutech.com"
                        required
                        style={{
                            width: "100%",
                            padding: "0.85rem 1rem",
                            borderRadius: "0.75rem",
                            border: "1px solid #cbd5e1",
                            fontSize: "0.95rem",
                            color: "#0f172a",
                            outline: "none",
                            boxSizing: "border-box",
                        }}
                    />
                </div>

                <div>
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: "0.5rem",
                        }}
                    >
                        <label
                            style={{
                                fontWeight: 600,
                                fontSize: "0.9rem",
                                color: "#0f172a",
                            }}
                        >
                            Password
                        </label>
                        <Link
                            href="/auth/forgot-password"
                            style={{
                                fontSize: "0.85rem",
                                color: "#2563eb",
                                fontWeight: 600,
                                textDecoration: "none",
                            }}
                        >
                            Forgot Password?
                        </Link>
                    </div>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={loading}
                        placeholder="••••••••"
                        required
                        style={{
                            width: "100%",
                            padding: "0.85rem 1rem",
                            borderRadius: "0.75rem",
                            border: "1px solid #cbd5e1",
                            fontSize: "0.95rem",
                            color: "#0f172a",
                            outline: "none",
                            boxSizing: "border-box",
                        }}
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading || !email || !password}
                    style={{
                        width: "100%",
                        padding: "0.9rem",
                        borderRadius: "0.75rem",
                        background: "#001736",
                        color: "#ffffff",
                        fontWeight: 700,
                        fontSize: "1rem",
                        border: "none",
                        cursor: loading || !email || !password ? "not-allowed" : "pointer",
                        marginTop: "0.5rem",
                        boxShadow: "0 10px 20px rgba(0, 23, 54, 0.15)",
                    }}
                >
                    {loading ? "Signing in..." : "Sign In to Admin Dashboard"}
                </button>
            </form>

            <div
                style={{
                    marginTop: "2rem",
                    paddingTop: "1.5rem",
                    borderTop: "1px solid #f1f5f9",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.75rem",
                    fontSize: "0.88rem",
                    color: "#64748b",
                }}
            >
                <p>
                    Invited as an Administrator?{" "}
                    <Link
                        href="/auth/signup?role=admin"
                        style={{
                            color: "#2563eb",
                            fontWeight: 700,
                            textDecoration: "none",
                        }}
                    >
                        Activate Admin Account
                    </Link>
                </p>
            </div>
        </AuthLayout>
    );
}

export default function AdminLoginPage() {
    return (
        <Suspense
            fallback={
                <div
                    style={{
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        minHeight: "100vh",
                    }}
                >
                    Loading...
                </div>
            }
        >
            <AdminLoginContent />
        </Suspense>
    );
}
