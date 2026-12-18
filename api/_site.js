// Single source of truth for site-wide facts. Used by the static build and by the blog functions.

const site = {
  name: 'heviman',
  legalName: 'heviman Systems',
  tagline: 'Building technology that opens doors.',
  mission:
    'heviman builds practical software that gives people access to opportunities, income, tools, and better habits, starting with Africa and open to everyone.',
  email: 'matutechrisan@gmail.com',
  phoneDisplay: '+237 688 303 433',
  phoneE164: '+237688303433',
  whatsapp: 'https://wa.me/237688303433',
  city: 'Limbe',
  region: 'Southwest Region',
  country: 'Cameroon',
  countryCode: 'CM',
  founder: {
    name: 'Agwe Chrisan Matute',
    title: 'Founder',
    bio: [
      'Agwe founded heviman to build software that opens doors for people, starting from Limbe, Cameroon.',
      'He takes products from idea to launch across several areas at once, from rewards and jobs to creative tools and fitness. Each one is aimed at a real everyday problem and designed to be simple enough to use on a phone and useful enough to come back to.',
      'heviman is his way of building technology that gives more people a way in.',
    ],
  },
  socials: {
    YouTube: 'https://www.youtube.com/@Neah_Platforms',
    TikTok: 'https://www.tiktok.com/@neah_platforms',
    X: 'https://x.com/neah_platforms',
  },
};

// Change `url` here when a product moves to its final domain
// (Bear Money -> https://bearmoney.site, Lyrica -> https://getlyrica.site), then redeploy.
const products = [
  {
    slug: 'bear-money',
    name: 'Bear Money',
    category: 'Rewards platform',
    short: 'Earn real rewards for simple online tasks and offers.',
    url: 'https://bearmoney.manus.space',
    long: [
      'Bear Money is a rewards platform where people earn money by completing simple tasks and offers online. It pulls tasks from several task providers into one place, so there is always something to do, and it keeps track of what you have earned.',
      'It is built for people who want an honest way to make extra cash from a phone, with a clear dashboard and straightforward payouts.',
    ],
    points: ['Tasks and offers from multiple providers in one feed', 'Earnings tracked in a single dashboard', 'Built to work well on mobile'],
  },
  {
    slug: 'lyrica',
    name: 'Lyrica',
    category: 'AI songwriting',
    short: 'Turn an idea into complete, singable song lyrics.',
    url: 'https://lyrica.manus.space',
    long: [
      'Lyrica is an AI songwriting platform focused on lyrics. You describe an idea, a feeling or a story, and Lyrica writes full lyrics with verses, choruses and a bridge, written to be sung rather than just read.',
      'It is made for newcomers who want a good song from an AI music tool, and for independent artists who want inspiration or words to build on. You can rewrite lyrics, continue a short draft to a target song length, and copy clean lyrics ready to paste into your music tool.',
    ],
    points: ['Idea to finished lyrics in one step', 'Rewrite lyrics or continue a short draft', 'Clean copy for AI music tools and real recordings'],
  },
  {
    slug: 'nicky-ai',
    name: 'Nicky AI',
    category: 'YouTube research agent',
    short: 'An AI agent that studies your niche and shows how to improve your channel.',
    url: null,
    long: [
      'Nicky AI is a content research and development agent for YouTube. It pulls, tracks and analyzes other channels in your niche and their videos, then gives you feedback you can learn from to improve your videos and your channel as a whole.',
      'It also scores competitors in your niche on their video and channel performance and compares that with yours, so you can see where you stand and what to change next.',
    ],
    points: ['Tracks competitor channels and videos in your niche', 'Feedback on what to learn and improve', 'Performance scores for them and for you'],
  },
  {
    slug: 'cindy-ai',
    name: 'Cindy AI',
    category: 'WhatsApp sales assistant',
    short: 'An AI assistant that answers your customers on WhatsApp while you are away.',
    url: null,
    long: [
      'Cindy AI is an AI sales assistant for WhatsApp. When you are busy or away, Cindy takes over customer chats and handles the basics: answering common questions and helping customers move toward a sale.',
      'It is designed first for WhatsApp, both business and personal accounts, with Telegram support also planned. Small sellers get faster replies without having to be online all day.',
    ],
    points: ['Takes over chats when you are away', 'Answers common questions and handles basic sales', 'Made for WhatsApp, with Telegram next'],
  },
  {
    slug: 'rizen-core',
    name: 'Rizen Core',
    category: 'Desktop video editor',
    short: 'A video editor that writes motion graphics for you and renders the final video.',
    url: null,
    long: [
      'Rizen Core is desktop video-editing software built around AI-written motion graphics. Describe the animation you want, and Rizen Core generates the code for it on demand and renders it into a finished video in any quality you choose.',
      'It is for creators who want polished motion graphics without learning a complicated animation tool.',
    ],
    points: ['Motion graphics generated from a description', 'Renders final video in any quality', 'Runs as desktop software'],
  },
  {
    slug: 'june',
    name: 'June',
    category: 'Jobs app',
    short: 'A simple job app made for Cameroonians.',
    url: null,
    long: [
      'June is a simple jobs app built specifically for Cameroonians. It aims to make finding work, and being found for work, easier and clearer, without the clutter of global job boards that were not made for Cameroon.',
    ],
    points: ['Made for the Cameroonian job market', 'Simple and quick to use'],
  },
  {
    slug: 'jupiter',
    name: 'Jupiter',
    category: 'Workout accountability',
    short: 'Stake a little money on your workouts and habits so you actually show up.',
    url: null,
    long: [
      'Jupiter uses your own money to keep you consistent. Join a challenge such as a 30-minute daily workout, put in a stake above the minimum, and do the work. If you miss a day or show up late, you lose your stake, and it is shared among the people who stay on track.',
      'You can also set up your own challenge or task and stake money on it, so you do not forget. Jupiter is built mainly as a workout app, and challenges can cover other habits that improve your health.',
    ],
    points: ['Group challenges with a stake from every member', 'Personal challenges you set for yourself', 'Built mainly around workouts and health habits'],
  },
];

module.exports = { site, products };
