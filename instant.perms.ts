import type { InstantRules } from "@instantdb/react";

const rules = {
  categories: {
    allow: {
      view: "true",
      create: "'admin' in auth.ref('$user.profile.role')",
      update: "'admin' in auth.ref('$user.profile.role')",
      delete: "'admin' in auth.ref('$user.profile.role')",
    },
  },
  products: {
    allow: {
      view: "true",
      create: "'admin' in auth.ref('$user.profile.role')",
      update: "'admin' in auth.ref('$user.profile.role')",
      delete: "'admin' in auth.ref('$user.profile.role')",
    },
  },
  variants: {
    allow: {
      view: "true",
      create: "'admin' in auth.ref('$user.profile.role')",
      update: "'admin' in auth.ref('$user.profile.role')",
      delete: "'admin' in auth.ref('$user.profile.role')",
    },
  },
  volumeRules: {
    allow: {
      view: "true",
      create: "'admin' in auth.ref('$user.profile.role')",
      update: "'admin' in auth.ref('$user.profile.role')",
      delete: "'admin' in auth.ref('$user.profile.role')",
    },
  },
  simulations: {
    allow: {
      view: "'admin' in auth.ref('$user.profile.role') || data.user.id == auth.id",
      create: "true",
      update: "'admin' in auth.ref('$user.profile.role')",
      delete: "false",
    },
  },
  orders: {
    allow: {
      view: "'admin' in auth.ref('$user.profile.role') || data.user.id == auth.id",
      create: "true",
      update: "'admin' in auth.ref('$user.profile.role')",
      delete: "false",
    },
  },
  orderItems: {
    allow: {
      view: "'admin' in auth.ref('$user.profile.role') || data.order.user.id == auth.id",
      create: "true",
      update: "'admin' in auth.ref('$user.profile.role')",
      delete: "false",
    },
  },
  cartItems: {
    allow: {
      view: "auth.id == data.ref('user.$user.id')",
      create: "auth.id != null",
      update: "auth.id == data.ref('user.$user.id')",
      delete: "auth.id == data.ref('user.$user.id')",
    },
  },
  quotes: {
    allow: {
      view: "'admin' in auth.ref('$user.profile.role') || data.user.id == auth.id",
      create: "true",
      update: "false",
      delete: "false",
    },
  },
  profiles: {
    allow: {
      view: "'admin' in auth.ref('$user.profile.role') || auth.id in data.ref('$user.id')",
      // Solo puede crear un profile que esté vinculado a sí mismo (su propio perfil al registrarse)
      create: "auth.id in data.ref('$user.id')",
      update: "auth.id in data.ref('$user.id')",
      delete: "false",
    },
    fields: {
      passwordHash: "false",
    },
  },
} satisfies InstantRules;

export default rules;
