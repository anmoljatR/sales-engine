'use strict';

const {z} = require('zod');

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'must be a 6-digit hex colour like #1d1d1f');
const httpUrl = z.url({protocol: /^https?$/}).max(2048);
const anyUrl = z.string().min(1).max(2048); // http(s) URLs or, when allowed, local paths; checked in assets.js
const id = z.string().min(1).max(64).regex(/^[A-Za-z0-9._:-]+$/, 'may contain letters, digits, . _ : -');

const VariantSchema = z.object({
  id: id,
  label: z.string().min(1).max(60),
  sku: z.string().max(64).optional(),
  available: z.boolean().default(true),
  price: z.number().nonnegative().optional(),
});

const MediaItemSchema = z.object({
  url: anyUrl,
  role: z.enum(['hero', 'detail', 'look', 'texture']).optional(),
});

const ProductSchema = z.object({
  productId: id,
  name: z.string().min(1).max(120),
  description: z.string().max(600).default(''),
  features: z.array(z.string().min(1).max(120)).max(6).default([]),
  price: z.number().nonnegative(),
  // true when the storefront shows 'From <price>' (variants are priced differently)
  priceIsFrom: z.boolean().default(false),
  compareAtPrice: z.number().nonnegative().optional(),
  currency: z.string().regex(/^[A-Z]{3}$/).default('INR'),
  checkoutUrl: httpUrl,
  // Art-directed editorial assets: a transparent cutout of the hero photo that a
  // person has checked, and optional detail crops in 1023x1537 photo coordinates.
  editorial: z.object({
    cutoutUrl: anyUrl,
    palette: z.object({deep: hexColor.optional(), accent: hexColor.optional(), gold: hexColor.optional(), goldLight: hexColor.optional(), ivory: hexColor.optional(), ink: hexColor.optional()}).optional(),
    points: z.array(z.tuple([z.number(), z.number()])).max(4).optional(),
    framing: z.object({
      extra: z.object({x: z.number().min(0), y: z.number().min(0), scale: z.number().min(0.2).max(3)}).optional(),
      detail: z.object({x: z.number().min(0), y: z.number().min(0), scale: z.number().min(0.2).max(3)}).optional(),
      inset: z.object({x: z.number().min(0), y: z.number().min(0), scale: z.number().min(0.2).max(3)}).optional(),
      opening: z.object({x: z.number().min(0), y: z.number().min(0), scale: z.number().min(0.2).max(3)}).optional(),
      print: z.object({x: z.number().min(0), y: z.number().min(0), scale: z.number().min(0.2).max(3)}).optional(),
      finish: z.object({x: z.number().min(0), y: z.number().min(0), scale: z.number().min(0.2).max(3)}).optional(),
      finishInset: z.object({x: z.number().min(0), y: z.number().min(0), scale: z.number().min(0.2).max(3)}).optional(),
    }).optional(),
  }).optional(),
  variants: z.array(VariantSchema).max(20).default([]),
  relatedProducts: z.array(z.object({productId:id,name:z.string().min(1).max(120),imageUrl:anyUrl,checkoutUrl:httpUrl,price:z.number().nonnegative(),priceIsFrom:z.boolean().default(false),currency:z.string().regex(/^[A-Z]{3}$/).default('INR')})).max(6).default([]),
  // Verified storefront facts (sizes, dispatch, shipping). Only these may appear in campaign copy.
  facts: z.record(z.string(), z.string()).default({}),
  images: z.array(MediaItemSchema).min(1).max(8),
  videos: z.array(MediaItemSchema).max(3).default([]),
});

const CreateVideoSchema = z.object({
  merchantId: id,
  businessName: z.string().min(1).max(80),
  brand: z.object({
    logoUrl: anyUrl.optional(),
    colors: z.object({
      primary: hexColor,
      secondary: hexColor.optional(),
      accent: hexColor.optional(),
      text: hexColor.optional(),
    }),
  }),
  productId: id,
  product: ProductSchema.optional(),
  templateId: id,
  durationSeconds: z.union([z.literal(10), z.literal(15), z.literal(20), z.literal(30)]).default(15),
  objective: z.enum(['awareness', 'conversion', 'launch', 'sale']).default('conversion'),
  language: z.enum(['en', 'hi']).default('en'),
  copy: z
    .object({
      headline: z.string().max(60).optional(),
      subheadline: z.string().max(120).optional(),
      cta: z.string().max(30).optional(),
    })
    .optional(),
  voiceOver: z.object({url: anyUrl}).optional(),
  music: z
    .object({
      url: anyUrl,
      licenseId: z.string().min(3).max(120),
    })
    .optional(),
  previewId: z.string().max(64).optional(),
  callbackUrl: httpUrl.optional(),
});

const CreatePreviewSchema = CreateVideoSchema.omit({previewId: true, callbackUrl: true, durationSeconds: true}).extend({
  format: z.enum(['still', 'video', 'marketing']).default('still'),
  durationSeconds: z.union([z.literal(10), z.literal(15), z.literal(20), z.literal(30)]).default(15),
});

const UpsertProductSchema = ProductSchema.omit({productId: true});

const ConversionSchema = z.object({
  contentId: z.string().min(1).max(64),
  orderId: z.string().min(1).max(128),
  amount: z.number().nonnegative(),
  currency: z.string().regex(/^[A-Z]{3}$/).default('INR'),
});

const CreateMerchantSchema = z.object({
  id: id,
  name: z.string().min(1).max(120),
});

module.exports = {
  CreateVideoSchema,
  CreatePreviewSchema,
  UpsertProductSchema,
  ProductSchema,
  ConversionSchema,
  CreateMerchantSchema,
};
