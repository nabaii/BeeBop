import OpenAI from "openai";
import { HOUSING_PROPERTY_TOOLS } from "@/lib/housing/llm/property-tools";
import { buildPropertySystemPrompt } from "@/lib/housing/llm/property-prompt";
import {
  handleCheckAvailability,
  handleInitiateBooking,
  handleRequestSiteVisit,
} from "@/lib/housing/llm/property-handlers";
import { getPropertyById } from "@/lib/housing/properties";
import { buildKnowledgeDocument } from "@/lib/housing/knowledge";
import type { HousingChatMessage } from "@/types/housing";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const MAX_ITERATIONS = 8;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      messages,
      property_id,
    }: { messages: HousingChatMessage[]; property_id: string } = body;

    if (!property_id) {
      return Response.json({ error: "property_id is required" }, { status: 400 });
    }

    // Load property with specs for knowledge injection
    const property = await getPropertyById(property_id, true);
    if (!property) {
      return Response.json({ error: "Property not found" }, { status: 404 });
    }

    // Use the stored knowledge_document if available, otherwise generate on the fly
    const knowledgeDoc = property.knowledge_document
      ? property.knowledge_document
      : buildKnowledgeDocument(property);

    const systemPrompt = buildPropertySystemPrompt(knowledgeDoc, property.listing_type);

    const history: OpenAI.Chat.ChatCompletionMessageParam[] = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    let currentMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...history,
    ];

    let iterations = 0;
    let paymentUrl: string | undefined;
    let bookingReference: string | undefined;
    let bookingTotalAmount: number | undefined;

    while (iterations < MAX_ITERATIONS) {
      iterations++;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: currentMessages,
        tools: HOUSING_PROPERTY_TOOLS,
        tool_choice: "auto",
        temperature: 0.35,
      });

      const choice = response.choices[0];
      const assistantMessage = choice.message;

      if (
        choice.finish_reason === "stop" ||
        !assistantMessage.tool_calls ||
        assistantMessage.tool_calls.length === 0
      ) {
        return Response.json({
          reply: assistantMessage.content ?? "",
          payment_url: paymentUrl ?? null,
          booking_reference: bookingReference ?? null,
          booking_total: bookingTotalAmount ?? null,
        });
      }

      currentMessages = [...currentMessages, assistantMessage];
      const toolResultMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [];

      for (const toolCall of assistantMessage.tool_calls) {
        const args = JSON.parse(toolCall.function.arguments);
        // Always inject the property_id so handlers don't need it in the prompt
        if (!args.property_id) args.property_id = property_id;

        let result;

        switch (toolCall.function.name) {
          case "check_availability":
            result = await handleCheckAvailability(args);
            break;
          case "initiate_booking":
            result = await handleInitiateBooking(args);
            if (result.paymentUrl) paymentUrl = result.paymentUrl;
            if (result.bookingReference) bookingReference = result.bookingReference;
            if (result.bookingTotalAmount) bookingTotalAmount = result.bookingTotalAmount;
            break;
          case "request_site_visit":
            result = await handleRequestSiteVisit(args);
            break;
          default:
            result = { data: { error: `Unknown tool: ${toolCall.function.name}` } };
        }

        toolResultMessages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify(result.data),
        });
      }

      currentMessages = [...currentMessages, ...toolResultMessages];
    }

    return Response.json({
      reply: "I'm having trouble right now. Please try again.",
      payment_url: paymentUrl ?? null,
      booking_reference: bookingReference ?? null,
      booking_total: bookingTotalAmount ?? null,
    });
  } catch (err) {
    console.error("[/api/housing/property-chat]", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
