import { i } from "@instantdb/react";

const _schema = i.schema({
  entities: {
    categories: i.entity({
      name: i.string(),
      slug: i.string().unique().indexed(),
      description: i.string().optional(),
      image: i.string().optional(),
      environment: i.string().optional().indexed(),
      sortOrder: i.number(),
      createdAt: i.date(),
    }),
    products: i.entity({
      name: i.string(),
      slug: i.string().unique().indexed(),
      description: i.string().optional(),
      basePrice: i.number(),
      images: i.json(),
      specs: i.json().optional(),
      wasteFactor: i.number(),
      status: i.string(),
      unit: i.string().optional(),
      piecesPerBox: i.number().optional(),
      dimHeight: i.number().optional(),
      dimWidth: i.number().optional(),
      dimThickness: i.number().optional(),
      dimUnit: i.string().optional(),
      stockQty: i.number(),
      stockStatus: i.string(),
      createdAt: i.date(),
      updatedAt: i.date(),
    }),
    variants: i.entity({
      name: i.string(),
      color: i.string().optional(),
      texture: i.string().optional(),
      finish: i.string().optional(),
      image: i.string().optional(),
      priceModifier: i.number(),
      stockQty: i.number(),
      sku: i.string().unique().indexed(),
    }),
    volumeRules: i.entity({
      minM2: i.number(),
      discountPct: i.number(),
      createdAt: i.date(),
    }),
    simulations: i.entity({
      sessionId: i.string().indexed(),
      uploadedImage: i.string(),
      resultImage: i.string().optional(),
      widthM: i.number(),
      heightM: i.number(),
      areaM2: i.number(),
      quotedPrice: i.number(),
      email: i.string().optional().indexed(),
      convertedToCart: i.boolean(),
      status: i.string(),
      createdAt: i.date(),
    }),
    $users: i.entity({
      email: i.string().unique().indexed(),
    }),
    profiles: i.entity({
      name: i.string().optional(),
      provider: i.string().optional(),
      role: i.string(),
      createdAt: i.date(),
      passwordHash: i.string().optional(),
    }),
    orders: i.entity({
      email: i.string().indexed(),
      customerName: i.string(),
      phone: i.string(),
      shippingAddress: i.json(),
      status: i.string().indexed(),
      trackingNumber: i.string().optional(),
      internalNotes: i.string().optional(),
      subtotal: i.number(),
      tax: i.number(),
      total: i.number(),
      stripePaymentId: i.string().optional(),
      stripeSessionId: i.string().optional(),
      createdAt: i.date(),
      updatedAt: i.date(),
    }),
    orderItems: i.entity({
      areaM2: i.number(),
      pricePerM2: i.number(),
      wasteFactor: i.number(),
      discount: i.number(),
      subtotal: i.number(),
      simulationId: i.string().optional(),
    }),
    cartItems: i.entity({
      areaM2: i.number(),
      simulationId: i.string().optional(),
      createdAt: i.date(),
    }),
    quotes: i.entity({
      email: i.string().indexed(),
      name: i.string(),
      phone: i.string(),
      items: i.json(),
      subtotal: i.number(),
      tax: i.number(),
      total: i.number(),
      pdfUrl: i.string().optional(),
      createdAt: i.date(),
    }),
  },
  links: {
    productCategory: {
      forward: { on: "products", has: "one", label: "category" },
      reverse: { on: "categories", has: "many", label: "products" },
    },
    variantProduct: {
      forward: { on: "variants", has: "one", label: "product" },
      reverse: { on: "products", has: "many", label: "variants" },
    },
    volumeRuleProduct: {
      forward: { on: "volumeRules", has: "one", label: "product" },
      reverse: { on: "products", has: "many", label: "volumeRules" },
    },
    simulationProduct: {
      forward: { on: "simulations", has: "one", label: "product" },
      reverse: { on: "products", has: "many", label: "simulations" },
    },
    simulationVariant: {
      forward: { on: "simulations", has: "one", label: "variant" },
      reverse: { on: "variants", has: "many", label: "simulations" },
    },
    simulationProfile: {
      forward: { on: "simulations", has: "one", label: "user" },
      reverse: { on: "profiles", has: "many", label: "simulations" },
    },
    orderProfile: {
      forward: { on: "orders", has: "one", label: "user" },
      reverse: { on: "profiles", has: "many", label: "orders" },
    },
    orderItemOrder: {
      forward: { on: "orderItems", has: "one", label: "order" },
      reverse: { on: "orders", has: "many", label: "items" },
    },
    orderItemProduct: {
      forward: { on: "orderItems", has: "one", label: "product" },
      reverse: { on: "products", has: "many", label: "orderItems" },
    },
    orderItemVariant: {
      forward: { on: "orderItems", has: "one", label: "variant" },
      reverse: { on: "variants", has: "many", label: "orderItems" },
    },
    cartItemProfile: {
      forward: { on: "cartItems", has: "one", label: "user" },
      reverse: { on: "profiles", has: "many", label: "cartItems" },
    },
    cartItemProduct: {
      forward: { on: "cartItems", has: "one", label: "product" },
      reverse: { on: "products", has: "many", label: "cartItems" },
    },
    cartItemVariant: {
      forward: { on: "cartItems", has: "one", label: "variant" },
      reverse: { on: "variants", has: "many", label: "cartItems" },
    },
    quoteProfile: {
      forward: { on: "quotes", has: "one", label: "user" },
      reverse: { on: "profiles", has: "many", label: "quotes" },
    },
    profileUser: {
      forward: { on: "profiles", has: "one", label: "$user" },
      reverse: { on: "$users", has: "one", label: "profile" },
    },
  },
});

type _AppSchema = typeof _schema;
interface AppSchema extends _AppSchema {}
const schema: AppSchema = _schema;

export type { AppSchema };
export default schema;
