import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_APP_URL || 'https://boletorun.vercel.app';
  const now = new Date();
  return [
    { url: `${base}/jogo`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/sobre`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/privacidade`, lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${base}/contato`, lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
  ];
}
