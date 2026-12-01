export interface SiteConfig {
  name: string;
  wordmark: string;
  byline: string;
  tagline: string;
  description: string;
  domain: string;
  location: string;
  email: string;
  instagram: {
    handle: string;
    url: string;
  };
  analytics: {
    provider: 'cloudflare' | 'plausible';
    enabled: boolean;
    /** For Cloudflare Web Analytics: beacon token. Can also be supplied via PUBLIC_CF_ANALYTICS_TOKEN. */
    cloudflareToken: string;
    /** For Plausible: domain name (e.g. "agenthana.com"). */
    plausibleDomain: string;
  };
}

export const siteConfig: SiteConfig = {
  name: 'Agent Hana',
  wordmark: 'AGENT HANA',
  byline: 'Photoreal imagery by Amir Ilyasov',
  tagline: 'Real light. Real texture. Made with AI.',
  description:
    'Photoreal, consistent AI-assisted imagery of people, places, and things for Queens local businesses and editorial projects. By Amir Ilyasov.',
  domain: 'https://agenthana.com',
  location: 'Queens, NY',
  email: 'info@agenthana.com',
  // Update handle/url once your Instagram profile is finalized
  instagram: {
    handle: '@agenthana',
    url: 'https://instagram.com/agenthana',
  },
  analytics: {
    provider: 'cloudflare',
    enabled: false,
    cloudflareToken: import.meta.env.PUBLIC_CF_ANALYTICS_TOKEN ?? '',
    plausibleDomain: 'agenthana.com',
  },
};
