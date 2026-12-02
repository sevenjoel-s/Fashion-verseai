import type { PlanTier } from '../types/fashion';

export const FASHION_CATEGORIES = [
  'Luxury Fashion',
  'Streetwear',
  'Casual Wear',
  'Formal Wear',
  'Business Wear',
  'Sportswear',
  'Activewear',
  'Fitness Clothing',
  'Swimwear',
  "Children's Clothing",
  'Baby Clothing',
  'Teen Fashion',
  "Women's Fashion",
  "Men's Fashion",
  'Plus-Size Fashion',
  'Sustainable Fashion',
  'High Fashion',
  'Wedding Dresses',
  'Evening Gowns',
  'Traditional Clothing',
  'Uniforms',
  'Medical Clothing',
  'Workwear',
  'Costume Design',
  'Cultural Fashion',
  'Digital Fashion',
] as const;

export const GARMENT_TYPES = [
  'Shirts',
  'Hoodies',
  'Jackets',
  'Dresses',
  'Pants',
  'Shorts',
  'Skirts',
  'Suits',
  'Sweaters',
  'T-shirts',
  'Shoes',
  'Hats',
  'Bags',
  'Watches',
  'Belts',
  'Glasses',
  'Scarves',
  'Socks',
  'Sportswear',
  'Custom Garment',
] as const;

export const SILHOUETTES = [
  'Tailored Structured',
  'Oversized Architectural',
  'A-Line Flowing',
  'Boxy Cropped',
  'Fitted Sculpted',
  'Relaxed Drape',
  'Asymmetric Avant-Garde',
] as const;

export const NECKLINES = [
  'Crew Neck',
  'Mandarin Collar',
  'Notched Lapel',
  'Sweetheart',
  'V-Neck',
  'Mock Turtleneck',
  'Asymmetric One-Shoulder',
  'Hooded',
] as const;

export const SLEEVE_STYLES = [
  'Set-In Tailored',
  'Dropped Shoulder',
  'Raglan',
  'Bishop Volume',
  'Sleeveless',
  'Bell Flare',
  'Short Cap',
] as const;

export interface FabricEngineeringProfile {
  name: string;
  category: string;
  description: string;
  comfort: number; // 1-10 estimate
  durability: number; // 1-10 estimate
  breathability: number; // 1-10 estimate
  stretch: string;
  weightGsm: string;
  careRequirements: string;
  sustainabilityNotes: string;
  estimatedCostPerMeterUsd: string;
  recommendedApplications: string[];
  estimationNote: string;
}

export const FABRIC_PROFILES: FabricEngineeringProfile[] = [
  {
    name: 'Organic Combed Cotton Twill',
    category: 'Cotton',
    description: 'Tightly woven diagonal-rib cotton fabric offering structured drape and crisp tailoring edges.',
    comfort: 9,
    durability: 8,
    breathability: 8,
    stretch: 'Minimal mechanical give (0–2%)',
    weightGsm: '240–290 GSM',
    careRequirements: 'Machine wash cold gentle; line dry; medium steam iron.',
    sustainabilityNotes: 'Lower pesticide impact when sourced under verified organic standards; requires certification check per supplier.',
    estimatedCostPerMeterUsd: '$6.50 – $12.00 / m (Estimated wholesale range)',
    recommendedApplications: ['Cargo Pants', 'Trench Coats', 'Workwear Jackets', 'Structured Skirts'],
    estimationNote: 'Reference industry estimate; confirm exact mill MOQ and certifications with supplier.',
  },
  {
    name: 'Belgian Flax Linen',
    category: 'Linen',
    description: 'High-tenacity bast fiber weave with natural slub texture and superior moisture wicking.',
    comfort: 8,
    durability: 9,
    breathability: 10,
    stretch: 'None (rigid weave)',
    weightGsm: '165–210 GSM',
    careRequirements: 'Cold wash gentle or dry clean; steam while damp.',
    sustainabilityNotes: 'Flax typically requires lower irrigation than conventional cotton; verify dyeing chemistry separately.',
    estimatedCostPerMeterUsd: '$11.00 – $22.00 / m (Estimated wholesale range)',
    recommendedApplications: ['Resort Shirts', 'Summer Suiting', 'Wide-Leg Trousers', 'Dresses'],
    estimationNote: 'Reference industry estimate; unverified until mill quotation is uploaded.',
  },
  {
    name: 'Selvedge Raw Denim (13 oz)',
    category: 'Denim',
    description: 'Shuttle-loom warp-faced twill with clean self-finished edges and structural longevity.',
    comfort: 7,
    durability: 10,
    breathability: 6,
    stretch: 'Rigid 100% cotton or 1–2% elastane option',
    weightGsm: '420–450 GSM',
    careRequirements: 'Spot clean or cold soak inside-out; avoid tumble drying.',
    sustainabilityNotes: 'Conventional indigo dyeing can be water-intensive; look for closed-loop indigo or recycled cotton warp.',
    estimatedCostPerMeterUsd: '$9.50 – $18.50 / m (Estimated wholesale range)',
    recommendedApplications: ['Jackets', 'Jeans', 'Utility Overshirts', 'Bags'],
    estimationNote: 'Reference industry estimate; confirm shrinkage % after wash testing.',
  },
  {
    name: 'Mulberry Silk Charmeuse',
    category: 'Silk',
    description: 'Lustrous satin-weave filament silk with fluid bias drape and matte crepe reverse.',
    comfort: 10,
    durability: 5,
    breathability: 9,
    stretch: 'Natural bias give when cut at 45°',
    weightGsm: '70–95 GSM (16–22 momme)',
    careRequirements: 'Dry clean recommended or cold hand wash pH-neutral.',
    sustainabilityNotes: 'Biodegradable protein fiber; assess peace-silk or water stewardship per mill.',
    estimatedCostPerMeterUsd: '$22.00 – $48.00 / m (Estimated wholesale range)',
    recommendedApplications: ['Evening Gowns', 'Slip Dresses', 'Scarves', 'Luxury Shirts'],
    estimationNote: 'Reference industry estimate; pricing fluctuates strongly with momme weight.',
  },
  {
    name: 'Super 120s Merino Worsted Wool',
    category: 'Wool',
    description: 'Fine combed worsted suiting wool with natural crease recovery and clean lapel roll.',
    comfort: 9,
    durability: 8,
    breathability: 8,
    stretch: 'Natural 3–4% elasticity',
    weightGsm: '250–280 GSM',
    careRequirements: 'Dry clean; air on cedar hanger between wears; press with damp cloth.',
    sustainabilityNotes: 'Durable multi-decade wear life; request traceable non-mulesed wool documentation from vendor.',
    estimatedCostPerMeterUsd: '$24.00 – $55.00 / m (Estimated wholesale range)',
    recommendedApplications: ['Tailored Suits', 'Overcoats', 'Pleated Trousers', 'Blazers'],
    estimationNote: 'Reference industry estimate; confirm finish and width (150 cm standard).',
  },
  {
    name: 'Recycled Technical Ripstop Nylon',
    category: 'Recycled Materials',
    description: 'Grid-reinforced lightweight filament woven from post-industrial nylon yarn with tear resistance.',
    comfort: 7,
    durability: 9,
    breathability: 6,
    stretch: 'Low (2-way mechanical options available)',
    weightGsm: '85–130 GSM',
    careRequirements: 'Cold gentle wash; reproof DWR finish if coated.',
    sustainabilityNotes: 'Reduces virgin fossil feedstock; shedding of microfibers remains a consideration during laundering.',
    estimatedCostPerMeterUsd: '$7.50 – $15.00 / m (Estimated wholesale range)',
    recommendedApplications: ['Technical Outerwear', 'Streetwear Cargo', 'Sportswear Shells', 'Bags'],
    estimationNote: 'Reference industry estimate; verify recycled content chain-of-custody.',
  },
  {
    name: 'Tencel Lyocell & Bamboo Blend Jersey',
    category: 'Bamboo / Regenerated Cellulose',
    description: 'Silky knit drape combining closed-loop lyocell strength with soft viscose hand-feel.',
    comfort: 10,
    durability: 7,
    breathability: 9,
    stretch: '4-way knit recovery with 5% elastane',
    weightGsm: '190–230 GSM',
    careRequirements: 'Machine wash cold inside mesh bag; dry flat.',
    sustainabilityNotes: 'Closed-loop lyocell recovers over 95% of solvents; chemical processing varies for bamboo viscose.',
    estimatedCostPerMeterUsd: '$6.00 – $11.50 / m (Estimated wholesale range)',
    recommendedApplications: ['Activewear', 'Draped Tops', 'Loungewear', 'Baby Clothing'],
    estimationNote: 'Reference industry estimate; test pilling resistance prior to bulk order.',
  },
  {
    name: 'Vegetable-Tanned Full-Grain Leather',
    category: 'Leather',
    description: 'Tannin-cured bovine hide developing rich patina without chromium salts.',
    comfort: 7,
    durability: 10,
    breathability: 5,
    stretch: 'Molds gradually over wear',
    weightGsm: '1.2 – 1.6 mm thickness',
    careRequirements: 'Wipe dry; condition periodically with natural balm.',
    sustainabilityNotes: 'Avoids hexavalent chromium concerns; evaluate tannery effluent treatment and hide origin.',
    estimatedCostPerMeterUsd: '$45.00 – $95.00 / sq.m equivalent (Estimated range)',
    recommendedApplications: ['Structured Bags', 'Belts', 'Moto Jackets', 'Footwear'],
    estimationNote: 'Reference estimate priced per square foot/meter; yield varies by hide grade.',
  },
];

export interface SubscriptionPlanDef {
  tier: PlanTier;
  name: string;
  audience: string;
  monthlyUsd: number;
  annualMonthlyUsd: number;
  monthlyCredits: number;
  maxSavedProjects: string;
  exportRes: string;
  teamSeats: string;
  highlights: string[];
}

export const SUBSCRIPTION_PLANS: SubscriptionPlanDef[] = [
  {
    tier: 'free',
    name: 'Free',
    audience: 'For exploring AI fashion concepts',
    monthlyUsd: 0,
    annualMonthlyUsd: 0,
    monthlyCredits: 25,
    maxSavedProjects: '5 saved projects',
    exportRes: 'Standard PNG / SVG',
    teamSeats: '1 creator seat',
    highlights: [
      '25 AI credits on signup',
      'Basic clothing & collection generator',
      'Color studio & textile preview',
      'Community gallery access',
    ],
  },
  {
    tier: 'starter',
    name: 'Starter',
    audience: 'For emerging independent designers',
    monthlyUsd: 24,
    annualMonthlyUsd: 19,
    monthlyCredits: 200,
    maxSavedProjects: '40 saved projects',
    exportRes: 'High-res SVG / PNG / PDF',
    teamSeats: '1 creator seat',
    highlights: [
      '200 monthly AI credits',
      'Full clothing & sketch studio',
      'Seamless repeat textile exporter',
      'Commercial marketplace listing rights',
    ],
  },
  {
    tier: 'professional',
    name: 'Professional',
    audience: 'For working fashion designers & labels',
    monthlyUsd: 69,
    annualMonthlyUsd: 55,
    monthlyCredits: 800,
    maxSavedProjects: 'Unlimited saved projects',
    exportRes: 'Print-ready PDF Tech Packs & Lookbooks',
    teamSeats: 'Up to 3 seats',
    highlights: [
      '800 monthly AI credits',
      'Calibrated sewing patterns & BOM tech packs',
      'Lookbook PDF & Brand Kit builder',
      'Production & sustainability cost planner',
    ],
  },
  {
    tier: 'fashion_studio',
    name: 'Fashion Studio',
    audience: 'For scaling houses & collaborative teams',
    monthlyUsd: 169,
    annualMonthlyUsd: 135,
    monthlyCredits: 2500,
    maxSavedProjects: 'Unlimited projects & shared libraries',
    exportRes: '4K / Print PDF / Multi-format ZIP',
    teamSeats: 'Up to 12 RBAC team seats',
    highlights: [
      '2,500 monthly AI credits',
      'Virtual Model & Try-On campaign studio',
      'Team approvals, roles & audit trail',
      'Trend analyzer & e-commerce drafts',
    ],
  },
  {
    tier: 'enterprise',
    name: 'Enterprise',
    audience: 'For global fashion groups & OEM ateliers',
    monthlyUsd: 490,
    annualMonthlyUsd: 390,
    monthlyCredits: 10000,
    maxSavedProjects: 'Dedicated tenant & custom quotas',
    exportRes: 'Custom ERP / Shopify / CLO-ready specs',
    teamSeats: 'Unlimited seats & SSO options',
    highlights: [
      '10,000+ custom monthly AI credits',
      'Dedicated provider & rate limits',
      'White-label lookbook templates',
      'Priority engineering & onboarding support',
    ],
  },
];

export const SIZE_CHART_CM: Record<
  'XXS' | 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL',
  { chest: number; waist: number; hips: number; shoulder: number; sleeve: number; length: number; inseam: number }
> = {
  XXS: { chest: 80, waist: 62, hips: 86, shoulder: 38, sleeve: 58, length: 63, inseam: 74 },
  XS: { chest: 84, waist: 66, hips: 90, shoulder: 40, sleeve: 59, length: 65, inseam: 75 },
  S: { chest: 90, waist: 72, hips: 96, shoulder: 42, sleeve: 61, length: 67, inseam: 76 },
  M: { chest: 96, waist: 78, hips: 102, shoulder: 44, sleeve: 63, length: 70, inseam: 78 },
  L: { chest: 104, waist: 86, hips: 110, shoulder: 46, sleeve: 64.5, length: 72, inseam: 79 },
  XL: { chest: 112, waist: 94, hips: 118, shoulder: 48.5, sleeve: 66, length: 74, inseam: 80 },
  XXL: { chest: 120, waist: 104, hips: 126, shoulder: 51, sleeve: 67, length: 76, inseam: 81 },
};
