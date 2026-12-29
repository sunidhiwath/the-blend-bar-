'use strict';

const env = require('../config/env');
const { escapeAttr, stripTags } = require('../utils/format');

function absoluteUrl(pathOrUrl) {
  if (!pathOrUrl) return env.siteUrl;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${env.siteUrl}${normalized}`;
}

function buildHeadMeta(seo = {}) {
  const title = seo.title || `${env.brand.name} — Artisan Milkshakes, Smoothies & Ice Creams`;
  const description = seo.description || 'Order handcrafted milkshakes, fresh fruit smoothies, artisan ice creams and signature blended drinks online from The Blend Bar. Blend. Sip. Repeat.';
  const keywords = seo.keywords || 'milkshakes, smoothies, ice creams, signature blends, dessert shop, beverage delivery, The Blend Bar';
  const canonical = absoluteUrl(seo.canonicalPath || '/');
  const ogImage = absoluteUrl(seo.image || '/images/hero-banner.jpg');
  const ogType = seo.ogType || 'website';
  const robots = seo.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large';

  const jsonLdScripts = (seo.jsonLd || [])
    .filter(Boolean)
    .map((schema) => `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`)
    .join('\n  ');

  return `
  <title>${escapeAttr(title)}</title>
  <meta name="description" content="${escapeAttr(stripTags(description))}" />
  <meta name="keywords" content="${escapeAttr(keywords)}" />
  <meta name="robots" content="${robots}" />
  <meta name="author" content="${escapeAttr(env.brand.name)}" />
  <meta name="theme-color" content="#FDFBF7" />
  <link rel="canonical" href="${escapeAttr(canonical)}" />

  <!-- Open Graph / Social Sharing -->
  <meta property="og:site_name" content="${escapeAttr(env.brand.name)}" />
  <meta property="og:type" content="${escapeAttr(ogType)}" />
  <meta property="og:title" content="${escapeAttr(title)}" />
  <meta property="og:description" content="${escapeAttr(stripTags(description))}" />
  <meta property="og:url" content="${escapeAttr(canonical)}" />
  <meta property="og:image" content="${escapeAttr(ogImage)}" />
  <meta property="og:locale" content="en_IN" />

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeAttr(title)}" />
  <meta name="twitter:description" content="${escapeAttr(stripTags(description))}" />
  <meta name="twitter:image" content="${escapeAttr(ogImage)}" />

  <!-- Favicons -->
  <link rel="icon" type="image/svg+xml" href="/images/logo-mark.svg" />
  <link rel="apple-touch-icon" href="/images/logo-mark.svg" />

  <!-- Structured Data (JSON-LD) -->
  ${jsonLdScripts}`.trim();
}

function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: env.brand.name,
    url: env.siteUrl,
    logo: absoluteUrl('/images/logo.svg'),
    description: env.brand.description,
    slogan: env.brand.tagline,
    email: env.brand.email,
    telephone: env.brand.phone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: '42 Courtyard Lane, Bandra West',
      addressLocality: 'Mumbai',
      addressRegion: 'Maharashtra',
      postalCode: '400050',
      addressCountry: 'IN',
    },
    sameAs: [
      'https://instagram.com/theblendbar',
      'https://facebook.com/theblendbar',
      'https://pinterest.com/theblendbar',
    ],
  };
}

function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: env.brand.name,
    url: env.siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${env.siteUrl}/shop?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

function breadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.url),
    })),
  };
}

function productSchema(product) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: stripTags(product.description),
    image: [absoluteUrl(product.image_url)],
    sku: `TBB-${product.id}`,
    brand: {
      '@type': 'Brand',
      name: env.brand.name,
    },
    category: product.category_name || 'Beverages & Desserts',
    offers: {
      '@type': 'Offer',
      url: absoluteUrl(`/product/${product.slug}`),
      priceCurrency: 'INR',
      price: Number(product.price).toFixed(2),
      availability: product.is_available
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: env.brand.name,
      },
    },
  };
}

function articleSchema(post) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: stripTags(post.meta_description || post.excerpt),
    image: [absoluteUrl(post.featured_image)],
    author: {
      '@type': 'Person',
      name: post.author || 'The Blend Bar Editorial',
    },
    publisher: {
      '@type': 'Organization',
      name: env.brand.name,
      logo: {
        '@type': 'ImageObject',
        url: absoluteUrl('/images/logo.svg'),
      },
    },
    datePublished: new Date(post.published_at || Date.now()).toISOString(),
    dateModified: new Date(post.updated_at || post.published_at || Date.now()).toISOString(),
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': absoluteUrl(`/blog/${post.slug}`),
    },
    keywords: post.keywords || '',
  };
}

function faqSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: stripTags(f.a),
      },
    })),
  };
}

module.exports = {
  absoluteUrl,
  buildHeadMeta,
  organizationSchema,
  websiteSchema,
  breadcrumbSchema,
  productSchema,
  articleSchema,
  faqSchema,
};
