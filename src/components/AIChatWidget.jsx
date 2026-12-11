
import { useState } from "react";
import { getRecommendations } from "../services/recommendationEngine";
import "./AIChatWidget.css";

const suggestions = [
  { label: "Discover Anime", prompt: "Recommend popular anime for me", icon: "🎬" },
  { label: "Find Manga", prompt: "Recommend some manga to read", icon: "📚" },
  { label: "Explore Manhwa", prompt: "Recommend popular manhwa for me", icon: "✨" },
  { label: "Surprise Me", prompt: "Surprise me with something interesting", icon: "🎁" },
];

function AIChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hey! I'm Hikari ✨ Your personal Anime, Manga and Manhwa companion. What are you in the mood for today?",
      showSuggestions: true,
    },
  ]);

  const getHikariRecommendations = async (userMessage) => {
    const categories = ["anime", "manga", "manhwa"];

    const responses = await Promise.allSettled(
      categories.map((category) =>
        getRecommendations({
          category,
          title: userMessage,
          page: 1,
          limit: 6,
        })
      )
    );

    return responses.flatMap((response) =>
      response.status === "fulfilled" ? response.value : []
    );
  };

  const sendMessage = async (text) => {
    const userMessage = text.trim();

    if (!userMessage || loading) return;

    setMessages((previous) => [
      ...previous,
      { role: "user", text: userMessage },
    ]);

    setMessage("");
    setLoading(true);

    try {
      const results = await getHikariRecommendations(userMessage);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: results.length
            ? `I found ${results.length} recommendations across Anime, Manga and Manhwa for you! ✨`
            : "I couldn't find matching titles this time. Try entering a specific title, such as Naruto or Solo Leveling.",
          recommendations: results,
        },
      ]);
    } catch (error) {
      console.error("Hikari recommendation error:", error);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: "Oops! I couldn't load recommendations right now. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = (event) => {
    event.preventDefault();
    sendMessage(message);
  };

  const handleSuggestion = (prompt) => {
    sendMessage(prompt);
  };

  return (
    <div className="ai-chat-widget">
      {isOpen && (
        <div
          className="hikari-overlay"
          onClick={() => setIsOpen(false)}
        >
          <section
            className="hikari-modal"
            onClick={(event) => event.stopPropagation()}
          >
            {/* HEADER */}
            <header className="hikari-modal-header">
              <div className="hikari-brand">
                <div className="hikari-avatar">✨</div>
                <div>
                  <h2>Hikari</h2>
                  <span>
                    <i className="hikari-status-dot"></i>
                    Your OtakuHub Companion
                  </span>
                </div>
              </div>

              <button
                className="hikari-close"
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Hikari"
              >
                ×
              </button>
            </header>

            {/* CONVERSATION */}
            <div className="hikari-conversation">
              {messages.map((item, index) => (
                <div
                  key={index}
                  className={`hikari-message-row ${item.role}`}
                >
                  {item.role === "assistant" && (
                    <div className="hikari-message-avatar">✨</div>
                  )}

                  <div className="hikari-message-content">
                    <div className="hikari-message-bubble">
                      <p>{item.text}</p>
                    </div>

                    {item.showSuggestions && (
                      <div className="hikari-suggestions">
                        {suggestions.map((suggestion) => (
                          <button
                            type="button"
                            key={suggestion.label}
                            disabled={loading}
                            onClick={() =>
                              handleSuggestion(suggestion.prompt)
                            }
                          >
                            <span>{suggestion.icon}</span>
                            {suggestion.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {item.recommendations?.length > 0 && (
                      <div className="hikari-recommendations">
                        {item.recommendations.map((result) => (
                          <article
                            className="hikari-result-card"
                            key={`${result.category}-${result.id}`}
                          >
                            {result.image ? (
                              <img
                                src={result.image}
                                alt={result.title}
                              />
                            ) : (
                              <div className="hikari-no-image">
                                No image
                              </div>
                            )}

                            <div className="hikari-result-info">
                              <span className="hikari-result-category">
                                {result.category?.toUpperCase()}
                              </span>

                              <h3>{result.title}</h3>

                              <span className="hikari-rating">
                                {result.score
                                  ? `⭐ ${result.score.toFixed(1)} / 10`
                                  : "Rating unavailable"}
                              </span>

                              {result.reason && (
                                <p>{result.reason}</p>
                              )}
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="hikari-thinking">
                  <span>✨</span>
                  Hikari is exploring your next adventure...
                </div>
              )}
            </div>

            {/* MESSAGE INPUT */}
            <footer className="hikari-composer-area">
              <form
                className="hikari-composer"
                onSubmit={handleSend}
              >
                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Or just say it in your own words..."
                  rows={2}
                  disabled={loading}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey
                    ) {
                      event.preventDefault();
                      handleSend(event);
                    }
                  }}
                />

                <button
                  type="submit"
                  disabled={loading || !message.trim()}
                  aria-label="Send message"
                >
                  ↑
                </button>
              </form>

              <p className="hikari-footer-note">
                Hikari is your Anime, Manga and Manhwa discovery companion.
              </p>
            </footer>
          </section>
        </div>
      )}

      {/* FLOATING BUTTON */}
      <button
        type="button"
        className="ai-chat-toggle"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label={isOpen ? "Close Hikari" : "Chat with Hikari"}
      >
        {isOpen ? "×" : "✨"}
      </button>
    </div>
  );
}

export default AIChatWidget;
