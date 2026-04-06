import OpenAI from "openai";
import { TOOLS } from "@/lib/llm/tools";
import { buildSystemPrompt } from "@/lib/llm/system-prompt";
import {
  handleSearchProducts,
  handleCheckAvailability,
  handleAddToCart,
  handleGetCartSummary,
  handlePlaceOrder,
} from "@/lib/llm/handlers";
import type { Cart, ChatMessage } from "@/types";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Max tool-call iterations per request to prevent runaway loops
const MAX_ITERATIONS = 8;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      messages,
      cart,
    }: { messages: ChatMessage[]; cart: Cart } = body;

    // Convert BeeBop ChatMessage[] → OpenAI message format
    const history: OpenAI.Chat.ChatCompletionMessageParam[] = messages.map(
      (m) => ({ role: m.role as "user" | "assistant", content: m.content })
    );

    const openaiMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: "system", content: buildSystemPrompt(cart) },
      ...history,
    ];

    let currentMessages = openaiMessages;
    let currentCart = cart;
    let iterations = 0;
    let paymentUrl: string | undefined;

    // ── Agentic tool-call loop ────────────────────────────────────────────────
    while (iterations < MAX_ITERATIONS) {
      iterations++;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: currentMessages,
        tools: TOOLS,
        tool_choice: "auto",
        temperature: 0.4,
      });

      const choice = response.choices[0];
      const assistantMessage = choice.message;

      // No tool calls — return the final text reply
      if (
        choice.finish_reason === "stop" ||
        !assistantMessage.tool_calls ||
        assistantMessage.tool_calls.length === 0
      ) {
        return Response.json({
          reply: assistantMessage.content ?? "",
          cart: currentCart,
          payment_url: paymentUrl ?? null,
        });
      }

      // Append the assistant's tool-call message
      currentMessages = [...currentMessages, assistantMessage];

      // Execute each tool call and collect results
      const toolResultMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [];

      for (const toolCall of assistantMessage.tool_calls) {
        const args = JSON.parse(toolCall.function.arguments);
        let result;

        switch (toolCall.function.name) {
          case "search_products":
            result = await handleSearchProducts(args, currentCart);
            break;
          case "check_availability":
            result = await handleCheckAvailability(args, currentCart);
            break;
          case "add_to_cart":
            result = await handleAddToCart(args, currentCart);
            currentCart = result.cart;
            break;
          case "get_cart_summary":
            result = await handleGetCartSummary(currentCart);
            break;
          case "place_order":
            result = await handlePlaceOrder(args, currentCart);
            currentCart = result.cart;
            if (result.paymentUrl) paymentUrl = result.paymentUrl;
            break;
          default:
            result = {
              data: { error: `Unknown tool: ${toolCall.function.name}` },
              cart: currentCart,
            };
        }

        toolResultMessages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify(result.data),
        });
      }

      currentMessages = [...currentMessages, ...toolResultMessages];
    }

    // Fallback if we hit MAX_ITERATIONS (shouldn't happen in normal use)
    return Response.json({
      reply: "I'm having trouble processing that right now. Please try again.",
      cart: currentCart,
      payment_url: paymentUrl ?? null,
    });
  } catch (err) {
    console.error("[/api/chat]", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
