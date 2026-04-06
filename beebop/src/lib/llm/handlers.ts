import { searchProducts, checkAvailability, getProductById } from "@/lib/products";
import { createAdminClient } from "@/lib/supabase/admin";
import { initializeTransaction } from "@/lib/payments/paystack";
import { suggestOrderSplit } from "@/lib/sourcing";
import type {
  Cart,
  CartItem,
  SearchProductsArgs,
  CheckAvailabilityArgs,
  AddToCartArgs,
  PlaceOrderArgs,
  Product,
} from "@/types";

export interface ToolResult {
  data: unknown;
  cart: Cart;
  paymentUrl?: string;
}

// ─── search_products ──────────────────────────────────────────────────────────

export async function handleSearchProducts(
  args: SearchProductsArgs,
  cart: Cart
): Promise<ToolResult> {
  const products = await searchProducts(args.query, {
    category: args.category,
    maxResults: args.max_results ?? 5,
  });

  if (products.length === 0) {
    return {
      data: { found: false, message: `No products found for "${args.query}".` },
      cart,
    };
  }

  return {
    data: {
      found: true,
      count: products.length,
      products: products.map(formatProduct),
    },
    cart,
  };
}

// ─── check_availability ───────────────────────────────────────────────────────

export async function handleCheckAvailability(
  args: CheckAvailabilityArgs,
  cart: Cart
): Promise<ToolResult> {
  const { available, stock_level, product } = await checkAvailability(
    args.product_id,
    args.quantity
  );

  if (!product) {
    return {
      data: { available: false, message: "Product not found." },
      cart,
    };
  }

  if (!available) {
    const reason =
      args.quantity < product.minimum_order_quantity
        ? `Minimum order is ${product.minimum_order_quantity} ${product.unit}.`
        : stock_level === 0
        ? "Currently out of stock."
        : `Only ${stock_level} ${product.unit} available.`;

    return {
      data: {
        available: false,
        product: formatProduct(product),
        reason,
      },
      cart,
    };
  }

  return {
    data: {
      available: true,
      product: formatProduct(product),
      requested_quantity: args.quantity,
      subtotal: args.quantity * product.price_per_unit,
    },
    cart,
  };
}

// ─── add_to_cart ──────────────────────────────────────────────────────────────

export async function handleAddToCart(
  args: AddToCartArgs,
  cart: Cart
): Promise<ToolResult> {
  const product = await getProductById(args.product_id);
  if (!product) {
    return {
      data: { success: false, message: "Product not found." },
      cart,
    };
  }

  if (args.quantity < product.minimum_order_quantity) {
    return {
      data: {
        success: false,
        message: `Minimum order for ${product.name} is ${product.minimum_order_quantity} ${product.unit}.`,
      },
      cart,
    };
  }

  const updatedCart = addItemToCart(cart, product, args.quantity);

  return {
    data: {
      success: true,
      added: {
        product_name: product.name,
        quantity: args.quantity,
        unit: product.unit,
        subtotal: args.quantity * product.price_per_unit,
      },
      cart_total: updatedCart.total,
      cart_item_count: updatedCart.item_count,
    },
    cart: updatedCart,
  };
}

// ─── get_cart_summary ─────────────────────────────────────────────────────────

export async function handleGetCartSummary(cart: Cart): Promise<ToolResult> {
  if (cart.item_count === 0) {
    return {
      data: { empty: true, message: "The cart is empty." },
      cart,
    };
  }

  return {
    data: {
      empty: false,
      items: cart.items.map((item) => ({
        product_name: item.product_name,
        quantity: item.quantity,
        unit: item.unit,
        price_per_unit: item.price_per_unit,
        subtotal: item.subtotal,
      })),
      total: cart.total,
      item_count: cart.item_count,
    },
    cart,
  };
}

// ─── place_order ──────────────────────────────────────────────────────────────

export async function handlePlaceOrder(
  args: PlaceOrderArgs,
  cart: Cart
): Promise<ToolResult> {
  if (cart.item_count === 0) {
    return {
      data: { success: false, message: "Cannot place an order — the cart is empty." },
      cart,
    };
  }

  const reference = `BBP-${Date.now().toString(36).toUpperCase()}`;
  const orderId = crypto.randomUUID();
  const supabase = createAdminClient();

  // 1. Persist order to Supabase (status: pending_payment)
  const { error: insertError } = await supabase.from("orders").insert({
    id: orderId,
    // user_id is null for guest orders at MVP
    items: cart.items,
    total_amount: cart.total,
    status: "pending_payment",
    delivery_address: args.delivery_address,
    delivery_date: args.delivery_date ?? null,
    payment_reference: reference,
    notes: args.notes ?? null,
    customer_email: args.customer_email ?? null,
    customer_phone: args.customer_phone ?? null,
    status_history: [
      { status: "pending_payment", timestamp: new Date().toISOString(), updated_by: "system", notes: null },
    ],
  });

  if (insertError) {
    console.error("[place_order] DB insert failed:", insertError.message);
    // Fall through — still return payment link so the user isn't blocked
  }

  // 2. Run sourcing split asynchronously (non-blocking)
  suggestOrderSplit(orderId, cart.items).catch((err) =>
    console.error("[place_order] sourcing split failed:", err)
  );

  // 3. Initialize Paystack transaction (if configured)
  let paymentUrl: string | undefined;
  const paystackConfigured = !!process.env.PAYSTACK_SECRET_KEY;

  if (paystackConfigured) {
    try {
      const email = args.customer_email ?? "orders@beebop.ng";
      const callbackUrl = `${process.env.NEXT_PUBLIC_APP_URL}/payments/verify?reference=${reference}`;

      const tx = await initializeTransaction({
        email,
        amountNgn: cart.total,
        reference,
        callbackUrl,
        metadata: {
          order_id: orderId,
          delivery_address: args.delivery_address,
          item_count: cart.item_count,
        },
      });
      paymentUrl = tx.authorization_url;
    } catch (err) {
      console.error("[place_order] Paystack init failed:", err);
      // Proceed without payment URL — ops can chase manually
    }
  }

  // 4. Clear the cart
  const emptyCart: Cart = { items: [], total: 0, item_count: 0 };

  return {
    data: {
      success: true,
      order_reference: reference,
      order_id: orderId,
      total_amount: cart.total,
      item_count: cart.item_count,
      delivery_address: args.delivery_address,
      payment_url: paymentUrl ?? null,
      next_step: paymentUrl
        ? "Payment link is ready. The buyer should click 'Pay Now' to complete the order."
        : "Order recorded. BeeBop team will follow up with a payment link and delivery window.",
    },
    cart: emptyCart,
    paymentUrl,
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatProduct(p: Product) {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    unit: p.unit,
    price_per_unit: p.price_per_unit,
    minimum_order_quantity: p.minimum_order_quantity,
    stock_level: p.stock_level,
    is_available: p.is_available,
    is_seasonal: p.is_seasonal,
    description: p.description,
  };
}

function addItemToCart(cart: Cart, product: Product, quantity: number): Cart {
  const subtotal = quantity * product.price_per_unit;
  const existingIndex = cart.items.findIndex(
    (i) => i.product_id === product.id
  );

  let items: CartItem[];
  if (existingIndex >= 0) {
    // Update existing item quantity
    items = cart.items.map((item, idx) =>
      idx === existingIndex
        ? { ...item, quantity, subtotal }
        : item
    );
  } else {
    const newItem: CartItem = {
      product_id: product.id,
      product_name: product.name,
      quantity,
      unit: product.unit,
      price_per_unit: product.price_per_unit,
      subtotal,
    };
    items = [...cart.items, newItem];
  }

  const total = items.reduce((sum, i) => sum + i.subtotal, 0);
  return { items, total, item_count: items.length };
}
