import { defineConfig } from 'vitepress'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

// A page's description is its first paragraph, cut at a sentence end within 160 characters,
// so each page gets its own search snippet without front matter on every file.
// Page descriptions by link, collected while pages build, for llms.txt.
const pages = new Map<string, { title: string, description: string }>()

function firstParagraph(md: string): string {
  const body = md.replace(/^---[\s\S]*?---\n/, '')
  let fence = false
  let text = ''
  for (const block of body.split(/\n\s*\n/)) {
    const line = block.trim()
    if (line.startsWith('```')) { fence = !fence; continue }
    if (fence || !line || /^(#|\||:::|<|>|[-*+] |\d+\. |!\[)/.test(line)) {
      if (text && line.startsWith('#')) break
      continue
    }
    if (line.endsWith(':')) continue
    text += (text ? ' ' : '') + line
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[*_`]/g, '')
      .replace(/\s+/g, ' ')
    if (text.length >= 100) break
  }
  return text
}

function clip(text: string, max = 160): string {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const end = cut.lastIndexOf('. ')
  if (end > 80) return cut.slice(0, end + 1)
  const words = cut.slice(0, max - 3)
  return words.slice(0, words.lastIndexOf(' ')).replace(/[,;:]$/, '') + '...'
}

export default defineConfig({
  title: 'Contona Docs',
  description: 'Documentation for Joomla extensions by Contona',

  srcExclude: ['CLAUDE.md', 'README.md'],

  sitemap: { hostname: 'https://docs.contona.com' },

  transformPageData(pageData, { siteConfig }) {
    if (!pageData.frontmatter.description) {
      const md = readFileSync(resolve(siteConfig.srcDir, pageData.relativePath), 'utf8')
      const text = clip(firstParagraph(md))
      if (text) pageData.description = text
    }
    const link = '/' + pageData.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
    pages.set(link, {
      title: pageData.title,
      description: pageData.frontmatter.description || pageData.description || ''
    })
  },

  // llms.txt lists every page in sidebar order, with its description, for AI tools.
  buildEnd(siteConfig) {
    const site = 'https://docs.contona.com'
    const theme = siteConfig.site.themeConfig
    const out = [
      '# Contona Docs',
      '',
      '> Documentation for the Joomla extensions sold at https://contona.com: installation, settings, how-to guides and the developer API. Each page below is a plain HTML page.',
      ''
    ]
    for (const ext of theme.extensions) {
      out.push(`## ${ext.text}`, '')
      const walk = (items: any[]) => {
        for (const item of items) {
          if (item.link) {
            const p = pages.get(item.link)
            out.push(`- [${p?.title || item.text}](${site}${item.link})${p?.description ? ': ' + p.description : ''}`)
          }
          if (item.items) walk(item.items)
        }
      }
      walk(theme.sidebar[ext.link] || [])
      out.push('')
    }
    writeFileSync(resolve(siteConfig.outDir, 'llms.txt'), out.join('\n'))
  },

  head: [
    ['link', { rel: 'icon', href: '/favicon.ico' }]
  ],

  themeConfig: {
    logo: '/logo.svg',
    siteTitle: 'Contona Docs',

    extensions: [
      { text: 'LicenseDock', link: '/licensedock/' },
      { text: 'DC Theme', link: '/dctheme/' },
      { text: 'DC Leads', link: '/dcleads/' },
      { text: 'Anything Slider', link: '/anything-slider/' }
    ],

    nav: [
      { text: 'contona.com', link: 'https://contona.com/joomla-extensions' }
    ],

    sidebar: {
      '/licensedock/': [
        {
          text: 'Introduction',
          link: '/licensedock/'
        },
        {
          text: 'Getting Started',
          items: [
            { text: 'Installation', link: '/licensedock/getting-started/installation' },
            { text: 'Configuration', link: '/licensedock/getting-started/configuration' },
            { text: 'Quick Start', link: '/licensedock/getting-started/quick-start' }
          ]
        },
        {
          text: 'Products',
          items: [
            { text: 'Products', link: '/licensedock/products/' },
            { text: 'Plans & Pricing', link: '/licensedock/products/plans' },
            { text: 'Downloads', link: '/licensedock/products/downloads' },
            { text: 'Bundles', link: '/licensedock/products/bundles' },
            { text: 'Tags', link: '/licensedock/products/tags' },
            { text: 'Product Snippets', link: '/licensedock/products/snippets' },
            { text: 'Translations', link: '/licensedock/products/translations' }
          ]
        },
        {
          text: 'Checkout',
          items: [
            { text: 'Checkout Flow', link: '/licensedock/checkout/' },
            { text: 'Coupons', link: '/licensedock/checkout/coupons' },
            { text: 'Guest Checkout', link: '/licensedock/checkout/guest-checkout' },
            { text: 'Tax', link: '/licensedock/checkout/tax' },
            { text: 'Checkout Consent', link: '/licensedock/checkout/consent' },
            { text: 'Abandoned Checkout Recovery', link: '/licensedock/checkout/abandoned-checkout' }
          ]
        },
        {
          text: 'Licenses',
          items: [
            { text: 'Managing Licenses', link: '/licensedock/licenses/' },
            { text: 'Activations', link: '/licensedock/licenses/activations' }
          ]
        },
        {
          text: 'Subscriptions',
          items: [
            { text: 'Lifecycle & Statuses', link: '/licensedock/subscriptions/' },
            { text: 'Plan Changes', link: '/licensedock/subscriptions/plan-changes' },
            { text: 'Dunning', link: '/licensedock/subscriptions/dunning' },
            { text: 'Renewals & Reminders', link: '/licensedock/subscriptions/renewals' }
          ]
        },
        {
          text: 'Payment Gateways',
          items: [
            { text: 'Stripe', link: '/licensedock/gateways/stripe' },
            { text: 'PayPal', link: '/licensedock/gateways/paypal' },
            { text: 'Mollie', link: '/licensedock/gateways/mollie' },
            { text: 'Webhooks', link: '/licensedock/gateways/webhooks' },
            { text: 'Refunds', link: '/licensedock/gateways/refunds' },
            { text: 'Disputes', link: '/licensedock/gateways/disputes' }
          ]
        },
        {
          text: 'Integrations',
          items: [
            { text: 'Overview', link: '/licensedock/integrations/' },
            { text: 'WordPress Plugins', link: '/licensedock/integrations/wordpress' },
            { text: 'WordPress Themes', link: '/licensedock/integrations/wordpress-themes' },
            { text: 'Joomla Extensions', link: '/licensedock/integrations/joomla' },
            { text: 'PHP Client', link: '/licensedock/integrations/php' }
          ]
        },
        {
          text: 'API Reference',
          items: [
            { text: 'Overview', link: '/licensedock/api/' },
            { text: 'Activate License', link: '/licensedock/api/activate' },
            { text: 'Deactivate License', link: '/licensedock/api/deactivate' },
            { text: 'Validate License', link: '/licensedock/api/validate' },
            { text: 'Check Updates', link: '/licensedock/api/updates' },
            { text: 'Downloads', link: '/licensedock/api/downloads' },
            { text: 'Changelog', link: '/licensedock/api/changelog' }
          ]
        },
        {
          text: 'Customer Portal',
          items: [
            { text: 'Overview', link: '/licensedock/portal/' }
          ]
        },
        {
          text: 'Emails & Invoices',
          items: [
            { text: 'Emails', link: '/licensedock/emails/' },
            { text: 'Invoices', link: '/licensedock/invoices/' }
          ]
        },
        {
          text: 'Administration',
          items: [
            { text: 'Dashboard & Store Health', link: '/licensedock/admin/dashboard' },
            { text: 'Logs', link: '/licensedock/admin/logs' },
            { text: 'Scheduled Tasks', link: '/licensedock/admin/scheduled-tasks' },
            { text: 'Imports', link: '/licensedock/admin/imports' },
            { text: 'Privacy & GDPR', link: '/licensedock/admin/privacy' }
          ]
        }
      ],

      '/dctheme/': [
        {
          text: 'Getting Started',
          items: [
            { text: 'Introduction', link: '/dctheme/' },
            { text: 'Installation', link: '/dctheme/getting-started/installation' },
            { text: 'Sample Data', link: '/dctheme/getting-started/sample-data' }
          ]
        },
        {
          text: 'Template',
          items: [
            { text: 'Branding', link: '/dctheme/template/branding' },
            { text: 'Colours', link: '/dctheme/template/colours' },
            { text: 'Typography', link: '/dctheme/template/typography' },
            { text: 'Header', link: '/dctheme/template/header' },
            { text: 'Layout', link: '/dctheme/template/layout' },
            { text: 'Consent & Analytics', link: '/dctheme/template/consent-analytics' },
            { text: 'Extras', link: '/dctheme/template/extras' }
          ]
        },
        {
          text: 'Modules',
          items: [
            { text: 'Hero Banner', link: '/dctheme/modules/hero' },
            { text: 'Section', link: '/dctheme/modules/section' },
            { text: 'Pricing', link: '/dctheme/modules/pricing' },
            { text: 'Menu', link: '/dctheme/modules/menu' },
            { text: 'Testimonials', link: '/dctheme/modules/testimonials' },
            { text: 'Gallery', link: '/dctheme/modules/gallery' },
            { text: 'FAQ', link: '/dctheme/modules/faq' },
            { text: 'Logo Strip', link: '/dctheme/modules/logo-strip' }
          ]
        }
      ],

      '/dcleads/': [
        {
          text: 'Getting Started',
          items: [
            { text: 'Introduction', link: '/dcleads/' },
            { text: 'Installation', link: '/dcleads/getting-started/installation' },
            { text: 'Quick Start', link: '/dcleads/getting-started/quick-start' }
          ]
        },
        {
          text: 'Forms',
          items: [
            { text: 'Building a Form', link: '/dcleads/forms/' },
            { text: 'Placing a Form', link: '/dcleads/forms/placing' }
          ]
        },
        {
          text: 'Leads',
          items: [
            { text: 'Leads', link: '/dcleads/leads/' },
            { text: 'Campaign Tracking', link: '/dcleads/leads/tracking' }
          ]
        },
        {
          text: 'Settings',
          items: [
            { text: 'Email Settings', link: '/dcleads/settings/email' },
            { text: 'Spam Protection', link: '/dcleads/settings/spam' },
            { text: 'General Settings', link: '/dcleads/settings/general' }
          ]
        },
        {
          text: 'Administration',
          items: [
            { text: 'Dashboard', link: '/dcleads/admin/dashboard' },
            { text: 'Troubleshooting', link: '/dcleads/troubleshooting' }
          ]
        }
      ],

      '/anything-slider/': [
        {
          text: 'Introduction',
          link: '/anything-slider/'
        },
        {
          text: 'Getting Started',
          items: [
            { text: 'Installation', link: '/anything-slider/getting-started/installation' },
            { text: 'Configuration', link: '/anything-slider/getting-started/configuration' }
          ]
        }
      ]
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/contona' }
    ],

    search: {
      provider: 'local'
    },

    footer: {
      message: 'Joomla Extensions by Contona',
      copyright: 'Copyright 2026 Contona'
    }
  }
})
