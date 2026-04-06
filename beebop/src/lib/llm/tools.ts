import type OpenAI from "openai";

/**
 * OpenAI function-calling tool definitions for BeeBop.
 * The LLM decides which tools to invoke based on the buyer's message.
 */
export const TOOLS: OpenAI.Chat.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "search_products",
      description:
        "Search the product catalog by name or description. Call this whenever a buyer mentions a food item, asks what's in stock, or requests recommendations. Returns a list of matching products with pricing and availability.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description:
              "Natural language search query, e.g. 'tomatoes', 'leafy vegetables', 'protein'",
          },
          category: {
            type: "string",
            description:
              "Optional category filter. One of: vegetables, leafy greens, grains, tubers, protein, oils, condiments, dry goods, fruits",
          },
          max_results: {
            type: "number",
            description: "Maximum number of products to return. Default is 5.",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "check_availability",
      description:
        "Check whether a specific product has enough stock for the quantity the buyer wants. Always call this before add_to_cart.",
      parameters: {
        type: "object",
        properties: {
          product_id: {
            type: "string",
            description: "The UUID of the product to check.",
          },
          quantity: {
            type: "number",
            description: "The quantity the buyer wants to order.",
          },
        },
        required: ["product_id", "quantity"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_to_cart",
      description:
        "Add a product to the buyer's cart. Only call this after confirming the product exists and availability has been checked. If the product is already in the cart, this updates the quantity.",
      parameters: {
        type: "object",
        properties: {
          product_id: {
            type: "string",
            description: "The UUID of the product to add.",
          },
          quantity: {
            type: "number",
            description: "Quantity to add (must meet minimum order quantity).",
          },
        },
        required: ["product_id", "quantity"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_cart_summary",
      description:
        "Return the current contents of the buyer's cart with a full itemised breakdown and total. Call this when the buyer asks to see their cart, or before asking them to confirm an order.",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "place_order",
      description:
        "Place the order from the buyer's cart. Call this only after the buyer has explicitly confirmed they want to proceed. Requires a delivery address. Clears the cart on success.",
      parameters: {
        type: "object",
        properties: {
          delivery_address: {
            type: "string",
            description: "Full delivery address including city and state.",
          },
          delivery_date: {
            type: "string",
            description:
              "Requested delivery date in ISO format (YYYY-MM-DD). Optional.",
          },
          notes: {
            type: "string",
            description:
              "Any special instructions for sourcing or delivery. Optional.",
          },
          customer_email: {
            type: "string",
            description:
              "Buyer's email address for the payment receipt. Ask for it if not already provided.",
          },
          customer_phone: {
            type: "string",
            description:
              "Buyer's Nigerian mobile number (e.g. 08012345678) for SMS and WhatsApp delivery updates. Ask for it before placing the order.",
          },
        },
        required: ["delivery_address"],
      },
    },
  },
];
