"use client";

import { useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from './JobCarousel.module.css';
import { formatJobDate } from '@/lib/dateUtils';

export function JobCarousel({ jobs = [] }: { jobs?: any[] }) {
    const router = useRouter();
    const carouselRef = useRef<HTMLDivElement>(null);
    const isPausedRef = useRef(false);

    // Filter to ensure ONLY poster opportunity jobs are displayed
    const posterJobs = jobs.filter(j => j && j.posterUrl);
    const bannerJobs = posterJobs.length > 1 ? [...posterJobs, ...posterJobs] : posterJobs;

    useEffect(() => {
        const container = carouselRef.current;
        if (!container || posterJobs.length <= 1) return;

        let animId: number | null = null;
        let halfWidth = container.scrollWidth / 2;
        let isVisible = true;
        const speed = 0.75; // smooth continuous banner speed (px per frame)

        const updateWidth = () => {
            halfWidth = container.scrollWidth / 2;
        };

        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateWidth) : null;
        ro?.observe(container);

        const io = typeof IntersectionObserver !== 'undefined'
            ? new IntersectionObserver(([entry]) => {
                isVisible = entry.isIntersecting;
            }, { threshold: 0.05 })
            : null;
        io?.observe(container);

        const tick = () => {
            if (isVisible && !document.hidden && !isPausedRef.current && container) {
                container.scrollLeft += speed;
                if (halfWidth > 0 && container.scrollLeft >= halfWidth) {
                    container.scrollLeft -= halfWidth;
                }
            }
            animId = requestAnimationFrame(tick);
        };

        animId = requestAnimationFrame(tick);
        return () => {
            if (animId !== null) cancelAnimationFrame(animId);
            ro?.disconnect();
            io?.disconnect();
        };
    }, [posterJobs.length]);

    const scrollLeft = () => {
        if (carouselRef.current) {
            carouselRef.current.scrollBy({ left: -420, behavior: 'smooth' });
        }
    };

    const scrollRight = () => {
        if (carouselRef.current) {
            carouselRef.current.scrollBy({ left: 420, behavior: 'smooth' });
        }
    };

    return (
        <section className={styles.carouselSection} id="current-openings">
            <div className={styles.container}>
                <div className={styles.headerRow}>
                    <h2 className={styles.title}>Current Openings</h2>
                    <div className={styles.navControls}>
                        <button onClick={scrollLeft} className={styles.navBtn} aria-label="Previous Openings">←</button>
                        <button onClick={scrollRight} className={styles.navBtn} aria-label="Next Openings">→</button>
                    </div>
                </div>

                <div
                    className={styles.carousel}
                    ref={carouselRef}
                    onMouseEnter={() => { isPausedRef.current = true; }}
                    onMouseLeave={() => { isPausedRef.current = false; }}
                    onTouchStart={() => { isPausedRef.current = true; }}
                    onTouchEnd={() => { isPausedRef.current = false; }}
                >
                    {bannerJobs.map((job, idx) => {
                        const dateFormatted = formatJobDate(job.createdAt);
                        return (
                            <div
                                key={`${job.id}-${idx}`}
                                className={styles.opportunityCard}
                                onClick={() => router.push(`/jobs/${job.id}`)}
                            >
                                <div className={styles.imageContainer}>
                                    <img
                                        src={encodeURI(job.posterUrl)}
                                        alt={job.title}
                                        className={styles.posterImage}
                                        loading="lazy"
                                        decoding="async"
                                    />

                                    <div className={styles.gradientOverlay}></div>

                                    <div className={styles.badgeTop}>
                                        <span className={styles.locationTag}>📍 {job.location}</span>
                                        <div className={styles.topRightTags}>
                                            {dateFormatted && (
                                                <span className={styles.dateTag}>
                                                    📅 {dateFormatted}
                                                </span>
                                            )}
                                            <span className={styles.typeTag}>{job.type}</span>
                                        </div>
                                    </div>

                                    <div className={styles.cardContent}>
                                        <h3 className={styles.cardTitle}>{job.title}</h3>
                                        <div className={styles.cardMetaRow}>
                                            <p className={styles.companySubtitle}>{job.companyName || 'Luxury Hospitality Partner'}</p>
                                        </div>
                                        <p className={styles.cardSnippet}>
                                            {job.description ? (job.description.length > 80 ? job.description.substring(0, 80) + '...' : job.description) : 'Click to view full job requirements and apply.'}
                                        </p>
                                        <div className={styles.cardAction}>
                                            <span className={styles.applyLink}>View Details →</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
