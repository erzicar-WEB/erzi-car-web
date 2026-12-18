import type { CampaignSettings, Color, Heel, MatType, Pattern, PricingSettings } from "./pricing";

export type Category = {
  id: string;
  parent_id: string | null;
  slug: string;
  name: string;
  description: string | null;
  image_url: string | null;
  sort: number;
  is_active: boolean;
  product_count?: number;
};

export type ProductImage = { id?: string; url: string; alt: string | null; width?: number | null; height?: number | null; sort?: number; kind?: "paspas" | "arac"; color?: Color | null; mat_type?: MatType | null };

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  price: number;
  compare_at_price: number | null;
  stock: number | null;
  is_bestseller: boolean;
  created_at: string;
  image: ProductImage | null;
  custom_price: number | null;
  mat_types: MatType[];
};

export type Variant = {
  id: string;
  name: string;
  color_hex: string | null;
  price: number | null;
  stock: number | null;
  sort: number;
  is_active: boolean;
};

export type Fitment = {
  id: string;
  year_from: number | null;
  year_to: number | null;
  model: { id: string; name: string; slug: string; brand: { id: string; name: string; slug: string } };
};

export type Product = ProductCardData & {
  short_description: string | null;
  description: string | null;
  sku: string | null;
  video_url: string | null;
  specs: { label: string; value: string }[];
  seo_title: string | null;
  seo_description: string | null;
  updated_at: string;
  category: Pick<Category, "id" | "slug" | "name" | "parent_id"> | null;
  images: ProductImage[];
  variants: Variant[];
  fitments: Fitment[];
  pattern: Pattern | null;
  colors: Color[];
  heels: Heel[];
  /** Aynı araç ve yıl için diğer desenler */
  siblings: { slug: string; pattern: Pattern }[];
};

export type Banner = {
  id: string;
  placement: "hero" | "promo";
  eyebrow: string | null;
  title: string;
  subtitle: string | null;
  image_url: string | null;
  cta_label: string | null;
  cta_url: string | null;
  theme: "light" | "dark";
  sort: number;
  is_active: boolean;
};

export type Review = {
  id: string;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
  product?: { slug: string; name: string } | null;
  verified_purchase?: boolean;
  photo_url?: string | null;
};
export type ReviewStats = { count: number; average: number; dist: Record<"1" | "2" | "3" | "4" | "5", number> };

export type VehicleBrand = { id: string; slug: string; name: string; models: { id: string; slug: string; name: string; years: number[] }[] };

export type HomeVideo = { url: string; title?: string };

export type Settings = {
  cached_at?: number;
  announcement: { enabled: boolean; text: string; url?: string };
  contact: { whatsapp: string; phone: string; email: string; address: string; hours: string; maps_url?: string };
  social: { instagram?: string; tiktok?: string; youtube?: string };
  advantages: { icon: string; title: string; text: string }[];
  videos: HomeVideo[];
  pricing: PricingSettings;
  campaign: CampaignSettings;
};

export type CatalogQuery = {
  q?: string;
  kategori?: string;
  marka?: string;
  model?: string;
  yil?: string;
  min?: string;
  max?: string;
  indirim?: string;
  stok?: string;
  sirala?: string;
  sayfa?: string;
  desen?: string;
  renk?: string;
  topuk?: string;
  tip?: string;
};
