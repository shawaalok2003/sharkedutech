/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  compress: true,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
  async headers() {
    const assetCache = [
      {
        key: 'Cache-Control',
        value: 'public, max-age=2592000, stale-while-revalidate=86400',
      },
    ];
    return [
      { source: '/hero/:path*', headers: assetCache },
      { source: '/jobs/:path*', headers: assetCache },
      { source: '/opportunites/:path*', headers: assetCache },
      { source: '/images/:path*', headers: assetCache },
      { source: '/HOTEL LOGOS-20260501T173926Z-3-001/:path*', headers: assetCache },
      { source: '/Goa/:path*', headers: assetCache },
      { source: '/Ahmedabad/:path*', headers: assetCache },
      { source: '/Indore/:path*', headers: assetCache },
      { source: '/Bangalore/:path*', headers: assetCache },
      { source: '/delhi/:path*', headers: assetCache },
      { source: '/Chennai/:path*', headers: assetCache },
      { source: '/Kochi/:path*', headers: assetCache },
    ];
  },
  async redirects() {
    return [
      {
        source: '/auth/register',
        destination: '/auth/signup',
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
