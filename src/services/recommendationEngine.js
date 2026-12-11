
import {
  getTopAnime,
  searchAnime,
  getAnimeByGenre,
  getPopularManga,
  searchManga,
  getPopularManhwa,
  searchManhwa,
} from "./api.js";

// Convert Anime, Manga and Manhwa into one common format.
const normalizeContent = (item, category) => {
  if (!item) return null;

  const title =
    typeof item.title === "string"
      ? item.title
      : item.title?.english ||
        item.title?.romaji ||
        item.title?.native ||
        "Unknown Title";

  const genres = (item.genres || [])
    .map((genre) =>
      typeof genre === "string" ? genre : genre?.name
    )
    .filter(Boolean);

  const image =
    item.images?.jpg?.large_image_url ||
    item.images?.jpg?.image_url ||
    item.coverImage?.extraLarge ||
    item.coverImage?.large ||
    "";

  const score =
    item.score ??
    (item.averageScore ? item.averageScore / 10 : null);

  return {
    id: item.mal_id || item.id,
    title,
    category,
    image,
    score,
    genres,
    description: item.synopsis || item.description || "",
    format: item.type || item.format || category,
    status: item.status || null,
    year: item.year || item.startDate?.year || null,
    popularity: item.popularity || 0,
  };
};

// Find the title mentioned by the user.
const findSeed = async (category, title) => {
  if (!title) return null;

  let results = [];

  switch (category) {
    case "anime":
      results = await searchAnime(title);
      break;

    case "manga":
      results = await searchManga(title);
      break;

    case "manhwa":
      results = await searchManhwa(title);
      break;

    default:
      return null;
  }

  return results?.[0]
    ? normalizeContent(results[0], category)
    : null;
};

// Fetch recommendations from the relevant catalogue.
const fetchContent = async (category, seed, page) => {
  switch (category) {
    case "anime": {
      const firstGenre = seed?.genres?.[0];

      if (!firstGenre) {
        return getTopAnime(page);
      }

      return getAnimeByGenre(firstGenre, page);
    }

    case "manga":
      return getPopularManga(page);

    case "manhwa":
      return getPopularManhwa(page);

    default:
      throw new Error("Unsupported content category.");
  }
};

// Compare the genres and rating of two titles.
const calculateSimilarity = (seed, candidate) => {
  const seedGenres = seed.genres.map((genre) =>
    genre.toLowerCase()
  );

  const candidateGenres = candidate.genres.map((genre) =>
    genre.toLowerCase()
  );

  const matchingGenres = candidateGenres.filter((genre) =>
    seedGenres.includes(genre)
  );

  const genreScore =
    seedGenres.length > 0
      ? matchingGenres.length / seedGenres.length
      : 0;

  const ratingScore = candidate.score
    ? candidate.score / 10
    : 0;

  return {
    score: genreScore * 80 + ratingScore * 20,
    matchingGenres,
  };
};

// Main recommendation function.
export const getRecommendations = async ({
  category = "anime",
  title = "",
  page = 1,
  limit = 20,
  excludeIds = [],
} = {}) => {
  const normalizedCategory = category.toLowerCase();

  if (!["anime", "manga", "manhwa"].includes(normalizedCategory)) {
    throw new Error("Choose anime, manga, or manhwa.");
  }

  const currentPage = Math.max(1, Number(page) || 1);
  const resultLimit = Math.min(
    50,
    Math.max(1, Number(limit) || 20)
  );

  const searchTitle = title.trim();

  // Find the title used as the recommendation reference.
  const seed = await findSeed(normalizedCategory, searchTitle);

  // Get titles from the relevant catalogue page.
  const candidates = await fetchContent(
    normalizedCategory,
    seed,
    currentPage
  );

  const normalizedCandidates = candidates
    .map((item) => normalizeContent(item, normalizedCategory))
    .filter(
      (item) =>
        item &&
        item.id &&
        item.title !== "Unknown Title"
    );

  const excludedIds = new Set(
    excludeIds.map((id) => String(id))
  );

  // Remove the reference title and previously shown titles.
  const uniqueCandidates = normalizedCandidates.filter((item) => {
    const itemId = String(item.id);

    if (excludedIds.has(itemId)) return false;

    if (seed && itemId === String(seed.id)) return false;

    excludedIds.add(itemId);
    return true;
  });

  // Rank titles by similarity or rating.
  const ranked = uniqueCandidates
    .map((item) => {
      const result = seed
        ? calculateSimilarity(seed, item)
        : {
            score: (item.score || 0) * 10,
            matchingGenres: [],
          };

      return {
        ...item,
        matchScore: Math.round(result.score),
        matchingGenres: result.matchingGenres,
        reason: result.matchingGenres.length
          ? `Shares ${result.matchingGenres.join(", ")} with ${seed.title}.`
          : seed
            ? "Recommended based on its rating and catalogue ranking."
            : "Recommended based on its catalogue rating.",
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);

  return ranked.slice(0, resultLimit);
};
