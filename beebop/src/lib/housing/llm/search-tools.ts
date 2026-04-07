import type OpenAI from "openai";

/**
 * OpenAI tool definitions for BeeBop Housing conversational property search.
 */
export const HOUSING_SEARCH_TOOLS: OpenAI.Chat.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "search_properties",
      description:
        "Search BeeBop Housing's verified property database. Call this whenever the user describes what they're looking for — a shortlet, property to buy, or apartment to rent. Extracts location, price, bedrooms, and type from natural language before searching.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description:
              "Natural language search query, e.g. 'shortlet Maitama 3 bedrooms', 'land for sale Katampe'. Use the full cleaned intent.",
          },
          listing_type: {
            type: "string",
            enum: ["shortlet", "sale", "rent"],
            description: "Type of listing. Extract from user's message.",
          },
          area: {
            type: "string",
            description:
              "Neighbourhood or area name, e.g. 'Maitama', 'Wuse 2', 'Jahi', 'Gwarinpa', 'Katampe Extension'.",
          },
          city: {
            type: "string",
            description: "City name. Defaults to 'Abuja' if not mentioned.",
          },
          min_price: {
            type: "number",
            description: "Minimum price in Naira.",
          },
          max_price: {
            type: "number",
            description: "Maximum price in Naira.",
          },
          bedrooms: {
            type: "number",
            description: "Minimum number of bedrooms required.",
          },
          max_results: {
            type: "number",
            description: "Max properties to return. Default 5.",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_property_details",
      description:
        "Fetch the full details and specifications of a specific property by its ID. Call this when the user asks for more information about a property that appeared in search results.",
      parameters: {
        type: "object",
        properties: {
          property_id: {
            type: "string",
            description: "The UUID of the property.",
          },
        },
        required: ["property_id"],
      },
    },
  },
];
