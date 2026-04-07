import type { HousingChatMessage } from "@/types/housing";
import { PropertyCardInline } from "./PropertyCard";

interface Props {
  message: HousingChatMessage;
}

export default function HousingMessageBubble({ message }: Props) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} mb-4`}>
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-housing-500 flex items-center justify-center mr-2 mt-0.5">
          <span className="text-xs font-bold text-white">B</span>
        </div>
      )}

      <div className="max-w-[80%] flex flex-col gap-2">
        {/* Text bubble */}
        <div
          className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
            isUser
              ? "bg-housing-500 text-white rounded-br-sm"
              : "bg-ivory-dark text-charcoal rounded-bl-sm"
          }`}
        >
          {message.content.split("\n").map((line, i, arr) => (
            <span key={i}>
              {line}
              {i < arr.length - 1 && <br />}
            </span>
          ))}
        </div>

        {/* Property cards below assistant messages */}
        {!isUser && message.search_results && message.search_results.length > 0 && (
          <div className="flex flex-col gap-2 ml-0">
            {message.search_results.map((p) => (
              <PropertyCardInline key={p.id} property={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function HousingTypingIndicator() {
  return (
    <div className="flex justify-start mb-4">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-housing-500 flex items-center justify-center mr-2">
        <span className="text-xs font-bold text-white">B</span>
      </div>
      <div className="bg-ivory-dark px-4 py-3 rounded-2xl rounded-bl-sm">
        <div className="flex gap-1 items-center h-4">
          <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
          <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
          <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
        </div>
      </div>
    </div>
  );
}
