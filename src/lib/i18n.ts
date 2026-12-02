import type { CurrencyCode, LanguageCode, MeasurementUnit } from '../types/fashion';

export const TRANSLATIONS: Record<
  LanguageCode,
  {
    navHome: string;
    navExplore: string;
    navStudio: string;
    navMarketplace: string;
    navPricing: string;
    navCommunity: string;
    navSignIn: string;
    navStart: string;
    heroHeadline: string;
    heroSubtitle: string;
    heroCtaPrimary: string;
    heroCtaSecondary: string;
    dashboardTitle: string;
    creditsLabel: string;
  }
> = {
  en: {
    navHome: 'Home',
    navExplore: 'Explore',
    navStudio: 'AI Studio',
    navMarketplace: 'Marketplace',
    navPricing: 'Pricing',
    navCommunity: 'Community',
    navSignIn: 'Sign In',
    navStart: 'Start Designing',
    heroHeadline: 'Design Complete Fashion Collections with AI',
    heroSubtitle:
      'Turn one creative idea into professional clothing designs, fashion collections, patterns, virtual models, lookbooks, and marketing assets.',
    heroCtaPrimary: 'Start Designing',
    heroCtaSecondary: 'Explore Collections',
    dashboardTitle: 'Atelier Workspace',
    creditsLabel: 'AI Credits',
  },
  fr: {
    navHome: 'Accueil',
    navExplore: 'Explorer',
    navStudio: 'Studio IA',
    navMarketplace: 'Marketplace',
    navPricing: 'Tarifs',
    navCommunity: 'Communauté',
    navSignIn: 'Connexion',
    navStart: 'Commencer',
    heroHeadline: 'Créez des Collections de Mode Complètes avec l’IA',
    heroSubtitle:
      'Transformez une idée créative en vêtements, collections, patrons techniques, mannequins virtuels et lookbooks professionnels.',
    heroCtaPrimary: 'Commencer',
    heroCtaSecondary: 'Explorer les Collections',
    dashboardTitle: 'Atelier de Création',
    creditsLabel: 'Crédits IA',
  },
  it: {
    navHome: 'Home',
    navExplore: 'Esplora',
    navStudio: 'Studio AI',
    navMarketplace: 'Marketplace',
    navPricing: 'Prezzi',
    navCommunity: 'Community',
    navSignIn: 'Accedi',
    navStart: 'Inizia a Creare',
    heroHeadline: 'Progetta Intere Collezioni Moda con l’AI',
    heroSubtitle:
      'Trasforma un’idea creativa in capi professionali, collezioni, cartamodelli tecnici, modelle virtuali e lookbook editoriali.',
    heroCtaPrimary: 'Inizia a Creare',
    heroCtaSecondary: 'Esplora Collezioni',
    dashboardTitle: 'Spazio Atelier',
    creditsLabel: 'Crediti AI',
  },
  es: {
    navHome: 'Inicio',
    navExplore: 'Explorar',
    navStudio: 'Estudio IA',
    navMarketplace: 'Mercado',
    navPricing: 'Precios',
    navCommunity: 'Comunidad',
    navSignIn: 'Iniciar Sesión',
    navStart: 'Empezar a Diseñar',
    heroHeadline: 'Diseña Colecciones de Moda Completas con IA',
    heroSubtitle:
      'Convierte una idea creativa en prendas profesionales, colecciones, patrones técnicos, modelos virtuales y lookbooks.',
    heroCtaPrimary: 'Empezar a Diseñar',
    heroCtaSecondary: 'Explorar Colecciones',
    dashboardTitle: 'Estudio Creativo',
    creditsLabel: 'Créditos IA',
  },
};

export function formatCurrency(cents: number, currency: CurrencyCode = 'USD'): string {
  const rates: Record<CurrencyCode, number> = { USD: 1, EUR: 0.92, GBP: 0.79 };
  const amount = (cents / 100) * rates[currency];
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatMeasurement(cmValue: number, unit: MeasurementUnit): string {
  if (unit === 'in') {
    return `${(cmValue / 2.54).toFixed(1)} in`;
  }
  return `${cmValue.toFixed(1)} cm`;
}
