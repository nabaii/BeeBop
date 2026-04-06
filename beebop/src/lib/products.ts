import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/types";

/**
 * Full-text + trigram search over the products table.
 * Used by the LLM's search_products tool.
 */
export async function searchProducts(
  query: string,
  options: { category?: string; maxResults?: number } = {}
): Promise<Product[]> {
  const supabase = await createClient();
  const { category, maxResults = 8 } = options;

  let builder = supabase
    .from("products")
    .select("*")
    .eq("is_available", true)
    .limit(maxResults);

  if (category) {
    builder = builder.eq("category", category);
  }

  if (query.trim()) {
    // Full-text search using the generated search_vector column
    builder = builder.textSearch("search_vector", query, {
      type: "websearch",
      config: "english",
    });
  }

  const { data, error } = await builder.order("stock_level", {
    ascending: false,
  });

  if (error) throw new Error(`Product search failed: ${error.message}`);
  return (data ?? []) as Product[];
}

/**
 * Check stock level for a specific product.
 * Used by the LLM's check_availability tool.
 */
export async function checkAvailability(
  productId: string,
  requestedQuantity: number
): Promise<{ available: boolean; stock_level: number; product: Product | null }> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", productId)
    .single();

  if (error || !data) {
    return { available: false, stock_level: 0, product: null };
  }

  const product = data as Product;
  const available =
    product.is_available &&
    product.stock_level >= requestedQuantity &&
    requestedQuantity >= product.minimum_order_quantity;

  return { available, stock_level: product.stock_level, product };
}

/**
 * Fetch a single product by ID.
 */
export async function getProductById(id: string): Promise<Product | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .single();
  return (data as Product) ?? null;
}
