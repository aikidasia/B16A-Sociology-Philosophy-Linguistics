import type { ConceptDefinition, ConceptId, ShiftConfig } from '../types';

export const CONCEPTS: Record<ConceptId, ConceptDefinition> = {
  native_advertorial: {
    id: 'native_advertorial',
    title: 'Native Advertorial',
    badge: 'AD DISGUISE #1',
    plainDefinition:
      'A paid advertisement dressed up to look just like a regular news story or helpful lifestyle article.',
    howToSpot:
      'Scan the top corner and fine print for tiny tags like "Partner Content", "Paid Post", or "Brand Studio".',
    realWorldTip:
      'When an article reads like a friendly tip list but repeatedly praises one specific product, check who paid for the page!',
    unlocksTool: {
      id: 'tag_scanner',
      name: 'Disclosure Tag Scanner',
      description: 'Highlights tiny "Partner Content" and "Sponsored" micro-labels.',
    },
  },
  independent_reporting: {
    id: 'independent_reporting',
    title: 'Independent Journalism',
    badge: 'PROTECT THIS!',
    plainDefinition:
      'Consumer reporting funded by readers or public grants, where reporters buy products themselves and share both pros and cons.',
    howToSpot:
      'Look for clear funding notes ("Bought at retail", "No brand sponsors"), clean URLs, and balanced testing.',
    realWorldTip:
      'Good media literacy is not about doubting everything—it is about spotting trustworthy sources and protecting them!',
  },
  influencer_unboxing: {
    id: 'influencer_unboxing',
    title: 'Influencer Unboxing & Gifted Gear',
    badge: 'AD DISGUISE #2',
    plainDefinition:
      'A social video or post where a creator opens free gear or gets paid by a brand to act excited about a product.',
    howToSpot:
      'Check captions, hashtags (#gifted, #brandpartner), and whether the creator received the item free before launch.',
    realWorldTip:
      'Creators are required to tell viewers clearly when a company pays them or sends free products—not hide it in tiny hashtags.',
  },
  affiliate_link: {
    id: 'affiliate_link',
    title: 'Affiliate Tracking Links',
    badge: 'NEW TOOL UNLOCKED',
    plainDefinition:
      'Special shopping links that pay the website or creator a commission every time a viewer clicks and buys something.',
    howToSpot:
      'Use your new URL Inspector on the browser bar! Watch for codes like ?ref=creator20, ?aff_id=, or ?partner=.',
    realWorldTip:
      'Affiliate links do not automatically mean a product is bad, but readers deserve to know the reviewer earns money if they buy it.',
    unlocksTool: {
      id: 'url_inspector',
      name: 'URL Link Inspector',
      description: 'Decodes hidden ?ref= and ?aff= commission codes in web addresses.',
    },
  },
  funded_whitepaper: {
    id: 'funded_whitepaper',
    title: 'Industry-Funded Research Whitepaper',
    badge: 'NEW TOOL UNLOCKED',
    plainDefinition:
      'A shiny report that looks like neutral science, but was actually paid for by the company or trade group selling the product.',
    howToSpot:
      'Use your Sponsor Registry & Footnote Magnifier! Check who funded the study and whether it was peer-reviewed.',
    realWorldTip:
      'Always ask "Who paid for this study?" Independent university or public-health studies disclose grants and report side effects too.',
    unlocksTool: {
      id: 'sponsor_registry',
      name: 'Sponsor Registry & Footnote Magnifier',
      description: 'Cross-checks footnotes and trade groups against commercial sponsors.',
    },
  },
  podcast_sponsorship: {
    id: 'podcast_sponsorship',
    title: 'Undisclosed Podcast Host-Read Ad',
    badge: 'AD DISGUISE #5',
    plainDefinition:
      'When a podcast host smoothly switches from chatting into praising a sponsor product without clearly saying "This is an ad."',
    howToSpot:
      'Watch for personal promo codes (like "Use code POD25"), sudden product scripts, and sponsor credits buried in show notes.',
    realWorldTip:
      'Because podcast hosts sound like friends, host-read ads feel extra personal. Listen for promo codes and sponsor transitions!',
  },
};

export const SHIFTS: ShiftConfig[] = [
  {
    shift: 1,
    title: 'Shift 1: Lifestyle Blogs & Social Feeds',
    subtitle: 'Spot hidden "Partner Content" tags while protecting real consumer guides.',
    beltDurationSeconds: 26,
    unlockedTools: ['tag_scanner'],
    takeawayTip:
      'Real-World Habit: Always glance above the headline and below the article for tiny "Sponsored" or "Partner Content" labels.',
  },
  {
    shift: 2,
    title: 'Shift 2: Influencer Unboxings & Affiliate Links',
    subtitle: 'URL Inspector unlocked! Catch ?ref= commission codes and gifted unboxings.',
    beltDurationSeconds: 23,
    unlockedTools: ['tag_scanner', 'url_inspector'],
    takeawayTip:
      'Real-World Habit: Hover or peek at shopping links—codes like ?ref= or ?aff= mean the poster earns a cut when you buy.',
  },
  {
    shift: 3,
    title: 'Shift 3: Funded Health Whitepapers & Podcasts',
    subtitle: 'Sponsor Registry unlocked! Unmask industry-funded studies and stealth podcast ads.',
    beltDurationSeconds: 21,
    unlockedTools: ['tag_scanner', 'url_inspector', 'sponsor_registry'],
    takeawayTip:
      'Real-World Habit: Before trusting a "breakthrough study" or podcast plug, check the footnote to see who funded the research.',
  },
];
