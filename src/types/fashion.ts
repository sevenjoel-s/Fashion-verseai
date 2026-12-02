export type PlanTier = 'free' | 'starter' | 'professional' | 'fashion_studio' | 'enterprise';
export type CurrencyCode = 'USD' | 'EUR' | 'GBP';
export type MeasurementUnit = 'cm' | 'in';
export type LanguageCode = 'en' | 'fr' | 'it' | 'es';
export type Visibility = 'private' | 'public';
export type TeamRole = 'owner' | 'admin' | 'designer' | 'editor' | 'reviewer' | 'viewer';

export interface UserPublicProfile {
  uid: string;
  displayName: string;
  studioName?: string;
  bio?: string;
  avatarUrl?: string;
  role: 'creator' | 'designer' | 'studio';
  planTier: PlanTier;
  isVerified: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  creditsBalance: number;
  creditsMonthlyAllowance: number;
  subscriptionStatus: 'active' | 'trialing' | 'canceled' | 'past_due' | 'free';
  billingCycle: 'monthly' | 'annual';
  measurementUnit: MeasurementUnit;
  currency: CurrencyCode;
  language: LanguageCode;
  photoConsentAccepted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ColorSwatch {
  hex: string;
  name: string;
  role?: string;
  rgb?: string;
  hsl?: string;
  pantoneRef?: string;
}

export interface CollectionItemSummary {
  name: string;
  type: 'garment' | 'accessory' | 'footwear' | 'jewelry' | 'bag';
  fabric: string;
  description: string;
  keyColor: string;
}

export interface FashionCollection {
  id: string;
  ownerId: string;
  teamId?: string;
  name: string;
  description?: string;
  theme?: string;
  targetAudience?: string;
  category: string;
  genderDirection?: string;
  season: string;
  targetMarket?: string;
  budgetRange?: string;
  visualStyle?: string;
  creativeConcept?: string;
  fashionStory?: string;
  colorPalette?: ColorSwatch[];
  fabricPreferences?: string[];
  itemsSummary?: CollectionItemSummary[];
  visibility: Visibility;
  status: 'draft' | 'active' | 'archived';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FashionDesign {
  id: string;
  ownerId: string;
  collectionId?: string;
  title: string;
  garmentType: string;
  category: string;
  silhouette?: string;
  fit?: string;
  neckline?: string;
  sleeveStyle?: string;
  length?: string;
  fabric?: string;
  texture?: string;
  printStyle?: string;
  embroidery?: string;
  details?: string;
  prompt?: string;
  colors?: string[];
  svgMarkup?: string;
  sketchSvg?: string;
  constructionNotes?: string;
  visibility: Visibility;
  version: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PatternPiece {
  name: string;
  cutCount: string;
  widthCm: number;
  heightCm: number;
  grainline: 'vertical' | 'horizontal' | 'bias';
  notes: string;
}

export interface BomItem {
  item: string;
  specification: string;
  quantity: string;
  estimatedUnitCostUsd?: number;
}

export interface SewingPattern {
  id: string;
  ownerId: string;
  designId?: string;
  title: string;
  garmentType: string;
  baseSize: 'XXS' | 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'CUSTOM';
  seamAllowanceMm: number;
  fabricWidthCm?: number;
  estimatedConsumptionM?: number;
  measurements?: Record<string, number>;
  patternPieces?: PatternPiece[];
  bomItems?: BomItem[];
  stitchingSteps?: string[];
  gradingSummary?: string;
  disclaimerAccepted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TextileDesign {
  id: string;
  ownerId: string;
  title: string;
  patternType: string;
  repeatMode: 'grid' | 'half_drop' | 'brick' | 'mirror';
  scale: number;
  spacing: number;
  colors?: string[];
  tileSvg?: string;
  fabricSummary?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ColorPaletteDoc {
  id: string;
  ownerId: string;
  name: string;
  season?: string;
  harmonyType?: string;
  swatches: ColorSwatch[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VirtualModelDoc {
  id: string;
  ownerId: string;
  name: string;
  ageBracket: 'adult_18_plus';
  presentation: string;
  bodyProportions?: string;
  skinTone?: string;
  hairstyle?: string;
  makeupStyle?: string;
  pose: string;
  lighting?: string;
  avatarSvg?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TryOnSessionDoc {
  id: string;
  ownerId: string;
  title: string;
  modelId?: string;
  designId?: string;
  modelUploadId?: string;
  garmentUploadId?: string;
  background?: string;
  lighting?: string;
  stylingAnalysis?: string;
  previewSvg?: string;
  consentConfirmed: boolean;
  disclaimerAcknowledged: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LookbookPage {
  pageNumber: number;
  layout: 'cover' | 'manifesto' | 'look' | 'materials' | 'linesheet';
  heading: string;
  caption: string;
  accentHex: string;
}

export interface LookbookDoc {
  id: string;
  ownerId: string;
  collectionId?: string;
  title: string;
  subtitle?: string;
  brandName: string;
  coverTemplate: string;
  typography?: string;
  pages: LookbookPage[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BrandKitDoc {
  id: string;
  ownerId: string;
  brandName: string;
  tagline?: string;
  story?: string;
  typography?: string;
  colors?: string[];
  logoSvg?: string;
  packagingNotes?: string;
  trademarkDisclaimerAck: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductionPlanDoc {
  id: string;
  ownerId: string;
  title: string;
  quantity: number;
  unitCostEstimate: number;
  currency: CurrencyCode;
  timelineWeeks?: number;
  bomRows?: BomItem[];
  qcChecklist?: string[];
  sustainabilityNotes?: string;
  carbonAssumptions?: string;
  supplierVerified: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AiJobDoc {
  id: string;
  ownerId: string;
  tool: string;
  model: string;
  provider: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  prompt?: string;
  creditCost: number;
  latencyMs?: number;
  errorMessage?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CreditTransactionDoc {
  id: string;
  ownerId: string;
  type: 'debit' | 'allocation' | 'refund' | 'admin_adjustment';
  amount: number;
  balanceAfter: number;
  description: string;
  jobId?: string;
  createdAt?: unknown;
}

export interface MarketplaceItemDoc {
  id: string;
  sellerId: string;
  sellerName: string;
  title: string;
  description?: string;
  itemType: string;
  category: string;
  priceCents: number;
  currency: CurrencyCode;
  licenseType: 'personal' | 'commercial' | 'extended';
  previewSvg?: string;
  downloadCount: number;
  status: 'active' | 'paused' | 'removed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MarketplacePurchaseDoc {
  id: string;
  buyerId: string;
  itemId: string;
  sellerId: string;
  title?: string;
  priceCents: number;
  status: 'completed' | 'refunded' | 'free_claim';
  createdAt?: unknown;
}

export interface CommunityPostDoc {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  caption?: string;
  category: string;
  previewSvg?: string;
  likesCount: number;
  commentsCount: number;
  visibility: 'public' | 'archived';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SupportTicketDoc {
  id: string;
  ownerId: string;
  subject: string;
  category: 'billing' | 'account' | 'safety' | 'technical' | 'general';
  priority: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'resolved';
  messages: { sender: 'user' | 'admin' | 'ai'; text: string; at: string }[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeamDoc {
  id: string;
  ownerId: string;
  name: string;
  description?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeamMemberDoc {
  uid: string;
  teamId: string;
  displayName: string;
  role: TeamRole;
  status: 'active' | 'invited';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationDoc {
  id: string;
  ownerId: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt?: unknown;
}

export interface ContentReportDoc {
  id: string;
  reporterId: string;
  targetType: 'post' | 'marketplace_item' | 'comment';
  targetId: string;
  reason: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlatformConfigDoc {
  maintenanceMode: boolean;
  commissionRatePct: number;
  flags: Record<string, boolean>;
  updatedBy: string;
  updatedAt?: unknown;
}
