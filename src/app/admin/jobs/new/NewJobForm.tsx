"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import JobImageUploader from "./JobImageUploader";

export type CreateJobState = {
    error?: string;
} | null;

export default function NewJobForm({
    action,
}: {
    action: (prevState: CreateJobState, formData: FormData) => Promise<CreateJobState>;
}) {
    const [state, formAction, isPending] = useActionState(action, null);
    const [selectedCategory, setSelectedCategory] = useState("Front Office");

    return (
        <div style={{ backgroundColor: "white", padding: "2rem", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }}>
            {state?.error && (
                <div
                    style={{
                        backgroundColor: "#fef2f2",
                        border: "1px solid #fecaca",
                        color: "#991b1b",
                        padding: "0.85rem 1rem",
                        borderRadius: "6px",
                        marginBottom: "1.25rem",
                        fontWeight: 600,
                        fontSize: "0.9rem",
                    }}
                >
                    ⚠️ {state.error}
                </div>
            )}

            <form action={formAction} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                    <div style={{ gridColumn: "span 2", padding: "1rem", backgroundColor: "#f0f9ff", borderRadius: "8px", border: "1px solid #bae6fd", marginBottom: "0.5rem" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                            <input name="postAsAdmin" type="checkbox" id="postAsAdmin" defaultChecked style={{ width: "1.25rem", height: "1.25rem", cursor: "pointer" }} />
                            <label htmlFor="postAsAdmin" style={{ fontWeight: 600, cursor: "pointer", color: "#0369a1" }}>
                                Post Directly as Shark Edutech (Super Admin)
                            </label>
                        </div>
                        <p style={{ fontSize: "0.875rem", color: "#0c4a6e", marginTop: "0.25rem", marginLeft: "2rem" }}>
                            If checked, this job will be attributed to the portal directly. No employer login required.
                        </p>
                    </div>

                    <div style={{ gridColumn: "span 2" }}>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 500 }}>Employer User Email (Optional if posting as Admin)</label>
                        <input name="employerEmail" type="email" placeholder="user@company.com" style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #ccc", backgroundColor: "#f8fafc" }} />
                        <p style={{ fontSize: "0.875rem", color: "#64748b", marginTop: "0.25rem" }}>Required only if not posting as Admin.</p>
                    </div>

                    <div style={{ gridColumn: "span 2" }}>
                        <JobImageUploader />
                    </div>

                    <div style={{ gridColumn: "span 2", padding: "1rem", backgroundColor: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                            <input name="isTopOpportunity" type="checkbox" id="isTopOpportunity" defaultChecked style={{ width: "1.25rem", height: "1.25rem", cursor: "pointer" }} />
                            <label htmlFor="isTopOpportunity" style={{ fontWeight: 700, cursor: "pointer", color: "#001736" }}>
                                ⭐ Feature in &quot;Current Openings&quot; Carousel on Homepage
                            </label>
                        </div>
                    </div>

                    <div style={{ gridColumn: "span 2" }}>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 500 }}>Job Title</label>
                        <input name="title" required style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #ccc" }} />
                    </div>
                    <div style={{ gridColumn: "span 2" }}>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 500 }}>Company Name (Optional)</label>
                        <input name="companyName" placeholder="E.g., Marriott International, Radisson Blu, or leave empty if posted as admin" style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #ccc" }} />
                    </div>
                    <div>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 500 }}>Type</label>
                        <input name="type" placeholder="Full-time, Contract, OJT, etc." required style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #ccc" }} />
                    </div>
                    <div>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 500 }}>Location</label>
                        <input name="location" placeholder="Remote, Goa, Delhi, etc." required style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #ccc" }} />
                    </div>
                    <div>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 500 }}>Category</label>
                        <select
                            name="category"
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #ccc", backgroundColor: "white" }}
                        >
                            <optgroup label="Operations">
                                <option value="Front Office">Front Office</option>
                                <option value="Back Office">Back Office</option>
                                <option value="Guest Relations">Guest Relations</option>
                                <option value="Concierge">Concierge</option>
                                <option value="Reservations">Reservations</option>
                            </optgroup>
                            <optgroup label="Food & Beverage">
                                <option value="F&B Service">F&amp;B Service</option>
                                <option value="Food Production">Food Production (Kitchen)</option>
                                <option value="Banquet & Events">Banquet &amp; Events</option>
                                <option value="Bar & Mixology">Bar &amp; Mixology</option>
                                <option value="Pastry & Bakery">Pastry &amp; Bakery</option>
                                <option value="Stewarding">Stewarding</option>
                            </optgroup>
                            <optgroup label="Rooms Division">
                                <option value="Housekeeping">Housekeeping</option>
                                <option value="Laundry">Laundry</option>
                                <option value="Engineering & Maintenance">Engineering &amp; Maintenance</option>
                            </optgroup>
                            <optgroup label="Wellness & Recreation">
                                <option value="Spa & Wellness">Spa &amp; Wellness</option>
                                <option value="Recreation & Activities">Recreation &amp; Activities</option>
                            </optgroup>
                            <optgroup label="Support Functions">
                                <option value="Sales & Marketing">Sales &amp; Marketing</option>
                                <option value="HR & Admin">HR &amp; Admin</option>
                                <option value="Accounts & Finance">Accounts &amp; Finance</option>
                                <option value="Purchasing & Stores">Purchasing &amp; Stores</option>
                                <option value="Security">Security</option>
                                <option value="IT & Systems">IT &amp; Systems</option>
                            </optgroup>
                            <option value="__custom__">✏️ Other (Custom)</option>
                        </select>
                        {selectedCategory === "__custom__" && (
                            <input
                                name="customCategory"
                                required
                                placeholder="Enter your custom category..."
                                style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #ccc", marginTop: "0.5rem" }}
                            />
                        )}
                    </div>
                    <div>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 500 }}>Min Salary (₹)</label>
                        <input name="salaryMin" type="number" style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #ccc" }} />
                    </div>
                    <div>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 500 }}>Max Salary (₹)</label>
                        <input name="salaryMax" type="number" style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #ccc" }} />
                    </div>
                    <div>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 500 }}>Status</label>
                        <select name="status" defaultValue="Active" style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #ccc" }}>
                            <option value="Active">Active</option>
                            <option value="Pending">Pending</option>
                            <option value="Closed">Closed</option>
                        </select>
                    </div>
                    <div style={{ gridColumn: "span 2" }}>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 500 }}>Description</label>
                        <textarea name="description" required rows={5} style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #ccc" }} />
                    </div>
                    <div style={{ gridColumn: "span 2" }}>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 500 }}>Requirements</label>
                        <textarea name="requirements" required rows={5} style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #ccc" }} />
                    </div>
                </div>

                <div style={{ marginTop: "1rem", display: "flex", justifyContent: "flex-end", gap: "1rem" }}>
                    <Link href="/admin/jobs" style={{ padding: "0.6rem 1.2rem", backgroundColor: "transparent", color: "#64748b", borderRadius: "4px", textDecoration: "none", fontWeight: 500 }}>
                        Cancel
                    </Link>
                    <button
                        type="submit"
                        disabled={isPending}
                        style={{
                            padding: "0.6rem 1.4rem",
                            backgroundColor: isPending ? "#93c5fd" : "#2563eb",
                            color: "white",
                            borderRadius: "4px",
                            border: "none",
                            cursor: isPending ? "not-allowed" : "pointer",
                            fontWeight: 600,
                        }}
                    >
                        {isPending ? "Posting Job..." : "Post Job"}
                    </button>
                </div>
            </form>
        </div>
    );
}
