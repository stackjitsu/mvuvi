/** Standalone, synthetic, per-mount demo. Never import report or server reward data here. */
export const variants = [
  {
    id: "shirt-s",
    product: "shirt",
    option: "shirtSmall",
    price: 40,
    initialStock: 2,
  },
  {
    id: "shirt-m",
    product: "shirt",
    option: "shirtMedium",
    price: 40,
    initialStock: 1,
  },
  {
    id: "band-blue",
    product: "band",
    option: "bandBlue",
    price: 15,
    initialStock: 3,
  },
  {
    id: "band-green",
    product: "band",
    option: "bandGreen",
    price: 15,
    initialStock: 2,
  },
] as const;

export type VariantId = (typeof variants)[number]["id"];
export type Redemption = {
  id: number;
  variantId: VariantId;
  price: number;
  status: "reserved" | "collected" | "refunded";
};
export type Sandbox = {
  points: number;
  credits: number;
  stock: Record<VariantId, number>;
  redemptions: Redemption[];
  notice:
    | "reserved"
    | "collected"
    | "refunded"
    | "insufficient"
    | "outOfStock"
    | null;
};
export type Action =
  | { type: "redeem"; variantId: VariantId }
  | { type: "collect"; id: number }
  | { type: "cancel"; id: number }
  | { type: "reset" };

export function initialSandbox(): Sandbox {
  return {
    points: 120,
    credits: 85,
    stock: Object.fromEntries(
      variants.map((item) => [item.id, item.initialStock]),
    ) as Record<VariantId, number>,
    redemptions: [],
    notice: null,
  };
}

export function reduceSandbox(state: Sandbox, action: Action): Sandbox {
  if (action.type === "reset") return initialSandbox();
  if (action.type === "redeem") {
    const variant = variants.find((item) => item.id === action.variantId);
    if (!variant) return state;
    if (state.stock[variant.id] < 1) return { ...state, notice: "outOfStock" };
    if (state.credits < variant.price)
      return { ...state, notice: "insufficient" };
    const nextId = (state.redemptions.at(-1)?.id ?? 0) + 1;
    return {
      ...state,
      credits: state.credits - variant.price,
      stock: { ...state.stock, [variant.id]: state.stock[variant.id] - 1 },
      redemptions: [
        ...state.redemptions,
        {
          id: nextId,
          variantId: variant.id,
          price: variant.price,
          status: "reserved",
        },
      ],
      notice: "reserved",
    };
  }
  const redemption = state.redemptions.find((item) => item.id === action.id);
  if (!redemption || redemption.status !== "reserved") return state;
  if (action.type === "collect") {
    return {
      ...state,
      redemptions: state.redemptions.map((item) =>
        item.id === action.id ? { ...item, status: "collected" } : item,
      ),
      notice: "collected",
    };
  }
  return {
    ...state,
    credits: state.credits + redemption.price,
    stock: {
      ...state.stock,
      [redemption.variantId]: state.stock[redemption.variantId] + 1,
    },
    redemptions: state.redemptions.map((item) =>
      item.id === action.id ? { ...item, status: "refunded" } : item,
    ),
    notice: "refunded",
  };
}
