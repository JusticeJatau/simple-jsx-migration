import { createClient } from "@supabase/supabase-js";

function isNewSupabaseApiKey(value) {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function createSupabaseFetch(supabaseKey) {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : void 0
    );
    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }
    if (isNewSupabaseApiKey(supabaseKey) && headers.get("Authorization") === `Bearer ${supabaseKey}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

// MOCKED in-memory fallback used only when VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY
// are not configured. Data resets on page reload.
function createMockSupabaseClient() {
  console.warn(
    "[AI Studio] Supabase env vars not configured — running with in-memory preview data. " +
      "Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to connect a live Supabase project."
  );

  const now = new Date().toISOString();
  const tables = {
    categories: [
      { id: "cat-rice", name: "Rice Specials", active: true, sort_order: 0 },
      { id: "cat-grills", name: "Grills", active: true, sort_order: 1 },
      { id: "cat-soups", name: "Soups & Swallow", active: true, sort_order: 2 },
      { id: "cat-drinks", name: "Drinks", active: true, sort_order: 3 },
    ],
    menu_items: [
      {
        id: "item-jollof",
        category_id: "cat-rice",
        name: "Smoky Party Jollof",
        description: "Firewood-style tomato jollof rice served with sweet fried plantain and coleslaw.",
        price_ngn: 3500,
        image_url: "/menu/jollof.jpg",
        available: true,
        sort_order: 0,
      },
      {
        id: "item-jollof-combo",
        category_id: "cat-rice",
        name: "Jollof & Grilled Chicken Combo",
        description: "Generous plate of party jollof paired with spiced grilled chicken, dodo, and pepper sauce.",
        price_ngn: 6000,
        image_url: "/menu/jollof-combo.jpg",
        available: true,
        sort_order: 1,
      },
      {
        id: "item-fried-rice",
        category_id: "cat-rice",
        name: "Special Fried Rice",
        description: "Aromatic green-herb fried rice tossed with mixed veggies, sweet corn, and diced liver.",
        price_ngn: 3800,
        image_url: "/menu/fried-rice.jpg",
        available: true,
        sort_order: 2,
      },
      {
        id: "item-coconut-rice",
        category_id: "cat-rice",
        name: "Coconut Rice",
        description: "Rich, creamy rice simmered slowly in fresh coconut milk with bell peppers and spices.",
        price_ngn: 4200,
        image_url: "/menu/coconut-rice.jpg",
        available: true,
        sort_order: 3,
      },
      {
        id: "item-suya",
        category_id: "cat-grills",
        name: "Beef Suya",
        description: "Flame-grilled spiced beef skewers dusted with yaji, served with sliced onions and tomatoes.",
        price_ngn: 4500,
        image_url: "/menu/suya.jpg",
        available: true,
        sort_order: 0,
      },
      {
        id: "item-egusi",
        category_id: "cat-soups",
        name: "Egusi Soup & Swallow",
        description: "Melon seed soup cooked with stockfish, assorted meat, and leafy greens. Served with your choice of swallow.",
        price_ngn: 4800,
        image_url: "/menu/egusi.jpg",
        available: true,
        sort_order: 0,
      },
      {
        id: "item-ogbono",
        category_id: "cat-soups",
        name: "Ogbono Soup & Swallow",
        description: "Silky draw soup simmered in palm oil with beef, shaki, and crayfish alongside hot swallow.",
        price_ngn: 4600,
        image_url: "/menu/ogbono.jpg",
        available: true,
        sort_order: 1,
      },
      {
        id: "item-efo-riro",
        category_id: "cat-soups",
        name: "Efo Riro",
        description: "Vibrant spinach stew rich with roasted peppers, locust beans, smoked fish, and assorted meats.",
        price_ngn: 4700,
        image_url: "/menu/efo-riro.jpg",
        available: true,
        sort_order: 2,
      },
      {
        id: "item-amala",
        category_id: "cat-soups",
        name: "Amala, Ewedu & Gbegiri",
        description: "Smooth dark amala paired with traditional ewedu, gbegiri bean soup, and spicy red stew.",
        price_ngn: 4500,
        image_url: "/menu/amala.jpg",
        available: true,
        sort_order: 3,
      },
      {
        id: "item-zobo",
        category_id: "cat-drinks",
        name: "Chilled Zobo",
        description: "Refreshing house-brewed hibiscus infusion spiced with fresh ginger, cloves, and pineapple.",
        price_ngn: 1200,
        image_url: "/menu/zobo.jpg",
        available: true,
        sort_order: 0,
      },
      {
        id: "item-chapman",
        category_id: "cat-drinks",
        name: "House Chapman",
        description: "Classic Nigerian citrus mocktail garnished with cucumber, lemon slices, and ice.",
        price_ngn: 1800,
        image_url: "/menu/chapman.jpg",
        available: true,
        sort_order: 1,
      },
    ],
    // Seeded from supabase/migrations/20260814_delivery_regions.sql
    delivery_regions: [
      { id: "reg-damaturu", name: "Damaturu", state: "Yobe", country: "Nigeria", active: true, custom_delivery_fee_ngn: 2000, sort_order: 0, created_at: now, updated_at: now },
      { id: "reg-abuja", name: "Abuja", state: "FCT", country: "Nigeria", active: false, custom_delivery_fee_ngn: 2500, sort_order: 1, created_at: now, updated_at: now },
      { id: "reg-kano", name: "Kano", state: "Kano", country: "Nigeria", active: false, custom_delivery_fee_ngn: 2500, sort_order: 2, created_at: now, updated_at: now },
      { id: "reg-lagos", name: "Lagos", state: "Lagos", country: "Nigeria", active: false, custom_delivery_fee_ngn: 3000, sort_order: 3, created_at: now, updated_at: now },
    ],
    delivery_locations: [
      { id: "loc-central", region_id: "reg-damaturu", name: "Damaturu Central", delivery_fee_ngn: 1000, active: true, notes: null, sort_order: 0, created_at: now, updated_at: now },
      { id: "loc-ysu", region_id: "reg-damaturu", name: "YSU", delivery_fee_ngn: 800, active: true, notes: null, sort_order: 1, created_at: now, updated_at: now },
      { id: "loc-gra", region_id: "reg-damaturu", name: "GRA", delivery_fee_ngn: 1200, active: true, notes: null, sort_order: 2, created_at: now, updated_at: now },
      { id: "loc-maisandari", region_id: "reg-damaturu", name: "Maisandari", delivery_fee_ngn: 1500, active: true, notes: null, sort_order: 3, created_at: now, updated_at: now },
      { id: "loc-nayi-nawa", region_id: "reg-damaturu", name: "Nayi-Nawa", delivery_fee_ngn: 1300, active: true, notes: null, sort_order: 4, created_at: now, updated_at: now },
      { id: "loc-sabon-gari", region_id: "reg-damaturu", name: "Sabon-Gari", delivery_fee_ngn: 1200, active: true, notes: null, sort_order: 5, created_at: now, updated_at: now },
      { id: "loc-pompomari", region_id: "reg-damaturu", name: "Pompomari", delivery_fee_ngn: 1400, active: true, notes: null, sort_order: 6, created_at: now, updated_at: now },
      { id: "loc-fed-low-cost", region_id: "reg-damaturu", name: "Federal Low Cost", delivery_fee_ngn: 1500, active: true, notes: null, sort_order: 7, created_at: now, updated_at: now },
      { id: "loc-old-maiduguri", region_id: "reg-damaturu", name: "Old Maiduguri Road", delivery_fee_ngn: 1600, active: true, notes: null, sort_order: 8, created_at: now, updated_at: now },
    ],
    orders: [],
    order_items: [],
    user_roles: [],
  };

  function getTable(name) {
    if (!tables[name]) tables[name] = [];
    return tables[name];
  }

  function makeId() {
    return typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function createQueryBuilder(tableName) {
    let op = "select";
    let selectCols = "*";
    let payload = null;
    const filters = [];
    const orders = [];
    let mode = "many";

    const execute = () => {
      const rows = getTable(tableName);
      const matches = (row) => filters.every(([k, v]) => row[k] === v);

      if (op === "select") {
        let result = rows.filter(matches).map((r) => {
          const copy = { ...r };
          if (tableName === "orders" && typeof selectCols === "string" && selectCols.includes("order_items")) {
            copy.order_items = getTable("order_items").filter((it) => it.order_id === r.id);
          }
          return copy;
        });
        for (const [col, opts] of orders) {
          const asc = opts?.ascending !== false;
          result.sort((a, b) => {
            const av = a[col];
            const bv = b[col];
            if (av === bv) return 0;
            if (av == null) return asc ? 1 : -1;
            if (bv == null) return asc ? -1 : 1;
            return av < bv ? (asc ? -1 : 1) : (asc ? 1 : -1);
          });
        }
        if (mode === "maybeSingle") return { data: result[0] ?? null, error: null };
        if (mode === "single") {
          return result[0]
            ? { data: result[0], error: null }
            : { data: null, error: { message: "Row not found" } };
        }
        return { data: result, error: null };
      }

      if (op === "insert") {
        const items = Array.isArray(payload) ? payload : [payload];
        const inserted = items.map((item) => ({
          id: item.id ?? makeId(),
          created_at: item.created_at ?? new Date().toISOString(),
          ...item,
        }));
        rows.push(...inserted);
        if (mode === "single" || mode === "maybeSingle") {
          return { data: inserted[0] ?? null, error: null };
        }
        return { data: inserted, error: null };
      }

      if (op === "update") {
        const updated = [];
        for (let i = 0; i < rows.length; i++) {
          if (matches(rows[i])) {
            rows[i] = { ...rows[i], ...payload };
            updated.push(rows[i]);
          }
        }
        if (mode === "single" || mode === "maybeSingle") {
          return { data: updated[0] ?? null, error: null };
        }
        return { data: updated, error: null };
      }

      if (op === "delete") {
        const remaining = [];
        const removed = [];
        for (const r of rows) {
          if (matches(r)) removed.push(r);
          else remaining.push(r);
        }
        tables[tableName] = remaining;
        return { data: removed, error: null };
      }

      return { data: [], error: null };
    };

    const builder = {
      select(cols = "*") {
        selectCols = cols;
        return builder;
      },
      insert(data) {
        op = "insert";
        payload = data;
        return builder;
      },
      update(data) {
        op = "update";
        payload = data;
        return builder;
      },
      delete() {
        op = "delete";
        return builder;
      },
      eq(col, val) {
        filters.push([col, val]);
        return builder;
      },
      order(col, opts) {
        orders.push([col, opts]);
        return builder;
      },
      maybeSingle() {
        mode = "maybeSingle";
        return Promise.resolve(execute());
      },
      single() {
        mode = "single";
        return Promise.resolve(execute());
      },
      then(onFulfilled, onRejected) {
        return Promise.resolve(execute()).then(onFulfilled, onRejected);
      },
      catch(onRejected) {
        return Promise.resolve(execute()).catch(onRejected);
      },
    };

    return builder;
  }

  const notConfiguredError = (feature) =>
    new Error(
      `${feature} requires a connected backend. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in your environment.`
    );

  return {
    from: (tableName) => createQueryBuilder(tableName),
    auth: {
      async getUser() {
        return { data: { user: null }, error: null };
      },
      onAuthStateChange() {
        return { data: { subscription: { unsubscribe() {} } } };
      },
      async signInWithPassword() {
        return { data: { user: null, session: null }, error: notConfiguredError("Staff sign-in") };
      },
      async signUp() {
        return { data: { user: null, session: null }, error: notConfiguredError("Account creation") };
      },
      async signOut() {
        return { error: null };
      },
    },
    functions: {
      async invoke(name) {
        return {
          data: null,
          error: notConfiguredError(`Payment/edge function "${name}"`),
        };
      },
    },
    storage: {
      from() {
        return {
          async upload(_path, file) {
            const url = typeof URL !== "undefined" && file ? URL.createObjectURL(file) : "";
            return { data: { path: url }, error: null };
          },
          async createSignedUrl(path) {
            return { data: { signedUrl: path }, error: null };
          },
        };
      },
    },
    channel() {
      const ch = {
        on() {
          return ch;
        },
        subscribe() {
          return ch;
        },
      };
      return ch;
    },
    removeChannel() {
      return Promise.resolve("ok");
    },
  };
}

function createSupabaseClient() {
  const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || undefined;
  const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || undefined;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    return createMockSupabaseClient();
  }
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    global: {
      fetch: createSupabaseFetch(SUPABASE_PUBLISHABLE_KEY),
    },
    auth: {
      storage: typeof window !== "undefined" ? localStorage : void 0,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

let _supabase;
const supabase = new Proxy(
  {},
  {
    get(_, prop, receiver) {
      if (!_supabase) _supabase = createSupabaseClient();
      return Reflect.get(_supabase, prop, receiver);
    },
  }
);

export { supabase };
