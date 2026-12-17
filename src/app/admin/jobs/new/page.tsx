import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import NewJobForm, { CreateJobState } from "./NewJobForm";
import { serverCache } from "@/lib/serverCache";

async function createJob(_prevState: CreateJobState, formData: FormData): Promise<CreateJobState> {
    "use server";
    const postAsAdmin = formData.get("postAsAdmin") === "on";
    const employerEmail = (formData.get("employerEmail") as string)?.trim() || "";

    let employerId: string;

    if (postAsAdmin) {
        const session = await getServerSession(authOptions as any);
        const sessionUserId = ((session as any)?.user as any)?.id as string | undefined;

        if (sessionUserId) {
            employerId = sessionUserId;
        } else {
            let adminUser = await prisma.user.findFirst({
                where: { role: { in: ["SUPER_ADMIN", "ADMIN"] } },
            });
            if (!adminUser) {
                adminUser = await prisma.user.create({
                    data: {
                        email: "admin@sharkedutech.com",
                        password: "hashedpassword123",
                        name: "Shark Admin",
                        role: "ADMIN",
                        companyName: "Sharkedutech Placement Cell",
                    },
                });
            }
            employerId = adminUser.id;
        }
    } else {
        if (!employerEmail) {
            return { error: "Please enter an Employer User Email or check 'Post Directly as Shark Edutech'." };
        }
        const employer = await prisma.user.findUnique({ where: { email: employerEmail } });
        if (!employer) {
            return { error: `No employer account found for "${employerEmail}".` };
        }
        employerId = employer.id;
    }

    const title = (formData.get("title") as string)?.trim();
    const companyName = (formData.get("companyName") as string)?.trim() || "Shark Edutech Placement Cell";
    const type = (formData.get("type") as string)?.trim();
    const categorySelect = (formData.get("category") as string)?.trim() || "Hotel Operations";
    const customCategory = (formData.get("customCategory") as string)?.trim();
    const category =
        categorySelect === "__custom__"
            ? (customCategory || "Hotel Operations")
            : categorySelect;
    const location = (formData.get("location") as string)?.trim();
    const rawMin = formData.get("salaryMin") as string;
    const rawMax = formData.get("salaryMax") as string;
    const salaryMin = rawMin ? Number(rawMin) || null : null;
    const salaryMax = rawMax ? Number(rawMax) || null : null;
    const description = (formData.get("description") as string)?.trim();
    const requirements = (formData.get("requirements") as string)?.trim();
    const status = (formData.get("status") as string)?.trim() || "Active";
    const posterUrl = (formData.get("posterUrl") as string)?.trim() || null;
    const isTopOpportunity = formData.get("isTopOpportunity") === "on";

    if (!title || !type || !location || !description || !requirements) {
        return { error: "Please fill in all required job fields (Title, Type, Location, Description, Requirements)." };
    }

    try {
        await prisma.job.create({
            data: {
                title,
                companyName,
                type,
                category,
                location,
                salaryMin,
                salaryMax,
                description,
                requirements,
                status,
                posterUrl,
                isTopOpportunity,
                employerId,
            },
        });
    } catch (err: any) {
        console.error("[createJob] DB error:", err);
        return { error: err?.message || "Failed to save job posting. Please try again." };
    }

    serverCache.invalidate("jobs:");
    revalidatePath("/admin/jobs");
    revalidatePath("/");
    revalidatePath("/jobs");
    redirect("/admin/jobs");
}

export default function NewJobPage() {
    return (
        <div>
            <style>{`
                .custom-cat-input { display: none; }
                .cat-wrapper:has(select option[value="__custom__"]:checked) .custom-cat-input { display: block; }
            `}</style>
            <div style={{ marginBottom: "2rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                    <h1 style={{ fontSize: "1.875rem", fontWeight: 700, color: "var(--primary)" }}>Create Job Posting</h1>
                    <p style={{ color: "var(--muted-foreground)" }}>Manually define a new job on behalf of an employer with poster image.</p>
                </div>
                <Link href="/admin/jobs" style={{ padding: "0.5rem 1rem", backgroundColor: "#e2e8f0", color: "#0f172a", borderRadius: "6px", textDecoration: "none", fontWeight: 500 }}>
                    Back to Jobs
                </Link>
            </div>

            <NewJobForm action={createJob} />
        </div>
    );
}
