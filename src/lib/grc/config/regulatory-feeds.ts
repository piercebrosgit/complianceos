/**
 * Known regulatory RSS/Atom feeds for seeding the feed sources table.
 */

export interface FeedSeedEntry {
  name: string
  url: string
  feed_type: 'rss' | 'atom'
  regulatory_body: string
  jurisdiction: string
  topics: string[]
}

export const REGULATORY_FEEDS: FeedSeedEntry[] = [
  // US Federal
  {
    name: 'NIST Cybersecurity News',
    url: 'https://www.nist.gov/blogs/cybersecurity-insights/rss.xml',
    feed_type: 'rss',
    regulatory_body: 'NIST',
    jurisdiction: 'US-Federal',
    topics: ['cybersecurity', 'standards', 'frameworks'],
  },
  {
    name: 'HHS HIPAA News',
    url: 'https://www.hhs.gov/hipaa/newsroom/rss.xml',
    feed_type: 'rss',
    regulatory_body: 'HHS',
    jurisdiction: 'US-Federal',
    topics: ['health', 'privacy', 'hipaa'],
  },
  {
    name: 'FTC Privacy & Data Security',
    url: 'https://www.ftc.gov/feeds/press-releases-consumer-protection.xml',
    feed_type: 'rss',
    regulatory_body: 'FTC',
    jurisdiction: 'US-Federal',
    topics: ['privacy', 'consumer_protection', 'data_security'],
  },
  {
    name: 'SEC Regulatory Actions',
    url: 'https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&type=&dateb=&owner=include&count=40&search_text=&action=getcompany&RSS',
    feed_type: 'rss',
    regulatory_body: 'SEC',
    jurisdiction: 'US-Federal',
    topics: ['financial', 'sox', 'reporting'],
  },

  // EU
  {
    name: 'EDPB News',
    url: 'https://www.edpb.europa.eu/rss_en',
    feed_type: 'rss',
    regulatory_body: 'EDPB',
    jurisdiction: 'EU',
    topics: ['gdpr', 'privacy', 'data_protection'],
  },
  {
    name: 'ENISA News',
    url: 'https://www.enisa.europa.eu/rss.xml',
    feed_type: 'rss',
    regulatory_body: 'ENISA',
    jurisdiction: 'EU',
    topics: ['cybersecurity', 'nis2', 'incident_management'],
  },

  // UK
  {
    name: 'ICO News',
    url: 'https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/rss/',
    feed_type: 'rss',
    regulatory_body: 'ICO',
    jurisdiction: 'UK',
    topics: ['privacy', 'data_protection', 'uk_dpa'],
  },

  // Canada
  {
    name: 'OPC News',
    url: 'https://www.priv.gc.ca/en/opc-news/rss/',
    feed_type: 'rss',
    regulatory_body: 'OPC',
    jurisdiction: 'Canada',
    topics: ['pipeda', 'privacy', 'data_protection'],
  },

  // International Standards
  {
    name: 'ISO News',
    url: 'https://www.iso.org/cms/render/live/en/sites/isoorg/home/news.rss',
    feed_type: 'rss',
    regulatory_body: 'ISO',
    jurisdiction: 'International',
    topics: ['standards', 'iso27001', 'management_systems'],
  },

  // PCI
  {
    name: 'PCI SSC News',
    url: 'https://blog.pcisecuritystandards.org/rss.xml',
    feed_type: 'rss',
    regulatory_body: 'PCI SSC',
    jurisdiction: 'International',
    topics: ['pci_dss', 'payment_security', 'compliance'],
  },
]
