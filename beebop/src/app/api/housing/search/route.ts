import OpenAI from "openai";
import { HOUSING_SEARCH_TOOLS } from "@/lib/housing/llm/search-tools";
import { buildSearchSystemPrompt } from "@/lib/housing/llm/search-prompt";
import {
  handleSearchProperties,
  handleGetPropertyDetails,
} from "@/lib/housing/llm/search-handlers";
import {
  ensureConversation,
  extractLeadHints,
  getOrCreateAnonSessionId,
  mergeLeadHints,
  recordMessage,
} from "@/lib/housing/conversations";
import type { HousingChatMessage, HousingProperty } from "@/types/housing";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const MAX_ITERATIONS = 6;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      messages,
      conversation_id,
    }: { messages: HousingChatMessage[]; conversation_id?: string } = body;

    const anonSessionId = await getOrCreateAnonSessionId();
    const conversation = await ensureConversation({
      anon_session_id: anonSessionId,
      mode: "search",
      conversation_id: conversation_id ?? null,
    });

    const latestUser = [...messages].reverse().find((m) => m.role === "user");
    if (latestUser) {
      await recordMessage({
        conversation_id: conversation.id,
        role: "user",
        content: latestUser.content,
      });
      await mergeLeadHints(conversation.id, extractLeadHints(latestUser.content));
    }

    const history: OpenAI.Chat.ChatCompletionMessageParam[] = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const openaiMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: "system", content: buildSearchSystemPrompt() },
      ...history,
    ];

    let currentMessages = openaiMessages;
    let iterations = 0;
    let latestProperties: HousingProperty[] | undefined;

    while (iterations < MAX_ITERATIONS) {
      iterations++;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: currentMessages,
        tools: HOUSING_SEARCH_TOOLS,
        tool_choice: "auto",
        temperature: 0.4,
      });

      const choice = response.choices[0];
      const assistantMessage = choice.message;

      if (
        choice.finish_reason === "stop" ||
        !assistantMessage.tool_calls ||
        assistantMessage.tool_calls.length === 0
      ) {
        const reply = assistantMessage.content ?? "";
        if (reply) {
          await recordMessage({
            conversation_id: conversation.id,
            role: "assistant",
            content: reply,
            metadata: latestProperties
              ? { property_ids: latestProperties.map((p) => p.id) }
              : undefined,
          });
        }
        return Response.json({
          reply,
          properties: latestProperties ?? null,
          conversation_id: conversation.id,
        });
      }

      currentMessages = [...currentMessages, assistantMessage];

      const toolResultMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [];

      for (const toolCall of assistantMessage.tool_calls) {
        const args = JSON.parse(toolCall.function.arguments);
        let result: { data: unknown; properties?: HousingProperty[] };

        switch (toolCall.function.name) {
          case "search_properties":
            result = await handleSearchProperties(args);
            if (result.properties?.length) {
              latestProperties = result.properties;
            }
            break;
          case "get_property_details":
            result = await handleGetPropertyDetails(args);
            if (result.properties?.length) {
              latestProperties = result.properties;
            }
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
      reply: "I'm having trouble processing that right now. Please try again.",
      properties: null,
      conversation_id: conversation.id,
    });
  } catch (err) {
    console.error("[/api/housing/search]", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
