import type { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://gymx.live';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/vi', '/en', '/contact', '/vi/contact', '/en/contact'],
        disallow: [
          '/admin',
          '/vi/admin',
          '/en/admin',
          '/receptionist',
          '/vi/receptionist',
          '/en/receptionist',
          '/trainer',
          '/vi/trainer',
          '/en/trainer',
          '/member',
          '/vi/member',
          '/en/member',
          '/login',
          '/vi/login',
          '/en/login',
          '/register',
          '/vi/register',
          '/en/register',
          '/forgot-password',
          '/reset-password',
          '/verify-email',
          '/api/',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
