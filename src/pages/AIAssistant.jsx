
import { useState } from "react";
import { getRecommendations } from "../services/recommendationEngine";
import "./AIAssistant.css";

function AIAssistant() {
  const [category, setCategory] = useState("anime");
  const [title, setTitle] = useState("");
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRecommend = async (event) => {
    event.preventDefault();

    setLoading(true);
    setError("");
    setRecommendations([]);

    try {
      const results = await getRecommendations({
        category,
        title,
        page: 1,
        limit: 20,
      });

      setRecommendations(results);

      if (results.length === 0) {
        setError(
          "No recommendations found. Try another title or category."
        );
      }
    } catch (err) {
      console.error("Recommendation error:", err);
      setError(
        "Unable to load recommendations right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ai-page">
      <section className="ai-hero">
        <span className="ai-tag">OTAKUHUB INTELLIGENCE</span>

        <h1>
          Your Personal <span>Anime Guide</span>
        </h1>

        <p>
          Tell us what you enjoy. Discover your next favourite
          Anime, Manga or Manhwa.
        </p>
      </section>

      <section className="ai-search-card">
        <form onSubmit={handleRecommend}>
          <label htmlFor="ai-category">
            Choose your category
          </label>

          <div className="ai-category-options">
            {["anime", "manga", "manhwa"].map((item) => (
              <button
                key={item}
                type="button"
                className={
                  category === item ? "ai-category active" : "ai-category"
                }
                onClick={() => setCategory(item)}
              >
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>

          <label htmlFor="ai-title">
            Which title do you like? (Optional)
          </label>

          <input
            id="ai-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Example: Naruto, Solo Leveling, Berserk..."
          />

          <button
            type="submit"
            className="ai-submit"
            disabled={loading}
          >
            {loading ? "Finding recommendations..." : "✨ Find My Next Favourite"}
          </button>
        </form>
      </section>

      {error && <p className="ai-error">{error}</p>}

      {recommendations.length > 0 && (
        <section className="ai-results">
          <h2>Recommended For You</h2>

          <div className="ai-results-grid">
            {recommendations.map((item) => (
              <article className="ai-result-card" key={`${item.category}-${item.id}`}>
                {item.image ? (
                  <img src={item.image} alt={item.title} />
                ) : (
                  <div className="ai-no-image">No image available</div>
                )}

                <div className="ai-result-info">
                  <span className="ai-result-category">
                    {item.category}
                  </span>

                  <h3>{item.title}</h3>

                  {item.score && (
                    <p>⭐ {item.score.toFixed(1)} / 10</p>
                  )}

                  <p className="ai-reason">{item.reason}</p>

                  {item.genres.length > 0 && (
                    <div className="ai-genres">
                      {item.genres.slice(0, 3).map((genre) => (
                        <span key={genre}>{genre}</span>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default AIAssistant;
