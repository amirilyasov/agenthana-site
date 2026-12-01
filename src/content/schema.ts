export type ImageCategory = 'people' | 'places' | 'things' | 'upgrades';
export type ImageAspect = '3:2' | '4:5' | '2:3' | '16:9';

export interface ImageEntry {
  id: string;
  title: string;
  category: ImageCategory;
  file: string;
  alt: string;
  aspect: ImageAspect;
  featured: boolean;
  before: string | null;
  notes?: string;
}

export interface ResponsiveVariantSet {
  width: number;
  height: number;
  widths: number[];
  avifSrcset: string;
  webpSrcset: string;
  fallbackSrc: string;
  lightboxAvif: string;
  lightboxWebp: string;
  lqip: string;
}

export interface PreparedImage extends ImageEntry {
  media: ResponsiveVariantSet;
  beforeMedia: ResponsiveVariantSet | null;
}

export interface VideoEntry {
  id: string;
  title: string;
  file: string;
  poster: string;
  aspect: '9:16' | '16:9' | '4:5' | '1:1';
  loop?: boolean;
}

export interface PreparedMediaManifest {
  generatedAt: string;
  ogImage: string;
  ogWidth: number;
  ogHeight: number;
  images: PreparedImage[];
}
