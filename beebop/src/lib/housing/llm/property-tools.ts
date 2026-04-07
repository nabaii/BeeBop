import type OpenAI from "openai";

/**
 * OpenAI tool definitions for BeeBop Housing per-property conversation.
 * These power the chat interface on individual property pages.
 */
export const HOUSING_PROPERTY_TOOLS: OpenAI.Chat.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "check_availability",
      description:
        "Check whether a shortlet property is available for specific dates and return the pricing breakdown. Call this when the user asks about dates, availability, or pricing for specific nights.",
      parameters: {
        type: "object",
        properties: {
          property_id: {
            type: "string",
            description: "The UUID of the property to check.",
          },
          check_in: {
            type: "string",
            description: "Check-in date in YYYY-MM-DD format.",
          },
          check_out: {
            type: "string",
            description: "Check-out date in YYYY-MM-DD format.",
          },
        },
        required: ["property_id", "check_in", "check_out"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "initiate_booking",
      description:
        "Create a booking record and return a Paystack payment link. Call this ONLY after: (1) availability has been confirmed, (2) user has explicitly said they want to book, (3) you have their full name, email, and Nigerian phone number.",
      parameters: {
        type: "object",
        properties: {
          property_id: {
            type: "string",
            description: "The UUID of the property to book.",
          },
          check_in: {
            type: "string",
            description: "Check-in date in YYYY-MM-DD format.",
          },
          check_out: {
            type: "string",
            description: "Check-out date in YYYY-MM-DD format.",
          },
          guest_name: {
            type: "string",
            description: "Full name of the primary guest.",
          },
          guest_email: {
            type: "string",
            description: "Guest email address for booking confirmation.",
          },
          guest_phone: {
            type: "string",
            description: "Guest Nigerian phone number (e.g. 08012345678) for SMS notifications.",
          },
          notes: {
            type: "string",
            description: "Any special requests from the guest (optional).",
          },
        },
        required: ["property_id", "check_in", "check_out", "guest_name", "guest_email", "guest_phone"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "request_site_visit",
      description:
        "Schedule a site visit request for a sale or rent property. Call this when the user wants to visit the property, inspect it, or meet an agent. Requires their name and phone number.",
      parameters: {
        type: "object",
        properties: {
          property_id: {
            type: "string",
            description: "The UUID of the property.",
          },
          requester_name: {
            type: "string",
            description: "Full name of the person requesting the visit.",
          },
          requester_phone: {
            type: "string",
            description: "Phone number of the requester.",
          },
          requester_email: {
            type: "string",
            description: "Email of the requester (optional).",
          },
          preferred_date: {
            type: "string",
            description: "Preferred visit date in YYYY-MM-DD format (optional).",
          },
          notes: {
            type: "string",
            description: "Any notes from the requester (optional).",
          },
        },
        required: ["property_id", "requester_name", "requester_phone"],
      },
    },
  },
];
