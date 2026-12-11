import { Link } from "react-router-dom";
import { useEffect, useState } from "react";

import {
  searchManga,
  getPopularManga,
} from "../services/api";

import { syncFavorites } from "../services/favoriteService";

import {
  getFavorites,
  isFavorite,
  toggleFavorite as toggleSharedFavorite,
} from "../services/favorites";


function Manga() {

  // =====================================================
  // STATE
  // =====================================================

  const [query, setQuery] =
    useState("");

  const [manga, setManga] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [searching, setSearching] =
    useState(false);

  const [error, setError] =
    useState("");

  const [currentPage, setCurrentPage] =
    useState(1);

  const [loadingMore, setLoadingMore] =
    useState(false);

  const [hasMore, setHasMore] =
    useState(true);

  const [
    favoriteMangaIds,
    setFavoriteMangaIds,
  ] = useState([]);


  // =====================================================
  // LOAD FAVORITES
  // =====================================================

  useEffect(() => {

    const loadFavorites = () => {

      try {

        const favorites =
          getFavorites();


        const mangaIds =
          favorites
            .filter(
              (item) =>
                (
                  item.category ||
                  ""
                ) === "Manga" &&
                item.id
            )
            .map(
              (item) =>
                String(item.id)
            );


        setFavoriteMangaIds(
          mangaIds
        );

      } catch (error) {

        console.error(
          "Error loading manga favorites:",
          error
        );

        setFavoriteMangaIds([]);

      }

    };


    // Load immediately
    loadFavorites();


    // Same-tab changes
    window.addEventListener(
      "favoritesChanged",
      loadFavorites
    );


    // Other-tab changes
    window.addEventListener(
      "storage",
      loadFavorites
    );


    return () => {

      window.removeEventListener(
        "favoritesChanged",
        loadFavorites
      );

      window.removeEventListener(
        "storage",
        loadFavorites
      );

    };

  }, []);


  // =====================================================
  // TOGGLE MANGA FAVORITE
  // =====================================================

  const toggleFavorite = async (
    event,
    item
  ) => {

    // Don't open Manga Details
    event.preventDefault();
    event.stopPropagation();


    if (!item?.id) {
      return;
    }


    try {

      // Use shared favorites service
      toggleSharedFavorite(
        item,
        "Manga"
      );


      // Get latest favorites
      const favorites =
        getFavorites();


      const mangaFavoriteIds =
        favorites
          .filter(
            (favorite) =>
              (
                favorite.category ||
                ""
              ) === "Manga" &&
              favorite.id
          )
          .map(
            (favorite) =>
              String(
                favorite.id
              )
          );


      // Update UI immediately
      setFavoriteMangaIds(
        mangaFavoriteIds
      );


      // =================================================
      // SYNC WITH MONGODB
      // =================================================

      const token =
        localStorage.getItem(
          "otakuhubToken"
        );


      if (!token) {

        console.log(
          "User not logged in. Manga favorite saved locally."
        );

        return;
      }


      try {

        await syncFavorites({
          mangaFavorites:
            mangaFavoriteIds,
        });


        console.log(
          "Manga favorites synced:",
          mangaFavoriteIds
        );

      } catch (error) {

        console.error(
          "Manga favorite sync error:",
          error
        );

      }

    } catch (error) {

      console.error(
        "Manga favorite update error:",
        error
      );

    }

  };


  // =====================================================
  // LOAD POPULAR MANGA
  // =====================================================

  const loadPopularManga = async (
    page = 1,
    append = false
  ) => {
    try {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      setError("");

      const results = await getPopularManga(page);
      const newManga = Array.isArray(results) ? results : [];

      if (append) {
        setManga((previous) => {
          const existingIds = new Set(
            previous.map((item) => String(item.id))
          );

          const uniqueNewManga = newManga.filter(
            (item) => !existingIds.has(String(item.id))
          );

          return [...previous, ...uniqueNewManga];
        });
      } else {
        setManga(newManga);
      }

      setCurrentPage(page);

      // AniList returns up to 20 items per page.
      setHasMore(newManga.length === 20);

    } catch (error) {
      console.error(
        "Popular manga loading error:",
        error
      );

      setError(
        "Unable to load manga. Please try again."
      );

    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };


  // =====================================================
  // INITIAL LOAD
  // =====================================================

  useEffect(() => {

    loadPopularManga(1);

  }, []);


  // =====================================================
  // SEARCH
  // =====================================================

  const handleSearch = async () => {

    if (!query.trim()) {
      return;
    }


    setSearching(true);

    setError("");


    try {

      const results =
        await searchManga(
          query.trim()
        );


      setManga(
        results || []
      );

      setCurrentPage(1);
      setHasMore(false);

    } catch (error) {

      console.error(
        "Manga search error:",
        error
      );


      setError(
        "Unable to search manga. Please try again."
      );

    } finally {

      setSearching(false);

    }

  };


  // =====================================================
  // CLEAR SEARCH
  // =====================================================

  const handleClearSearch = () => {

    setQuery("");

    setError("");

    setCurrentPage(1);
    setHasMore(true);
    loadPopularManga(1);

  };


  // =====================================================
  // LOAD MORE
  // =====================================================

  const handleLoadMore = () => {
    if (loading || loadingMore || !hasMore || query.trim()) {
      return;
    }

    loadPopularManga(currentPage + 1, true);
  };


  // =====================================================
  // PAGE
  // =====================================================

  return (

    <div className="details-page">

      {/* ================= BACK ================= */}

      <Link
        to="/"
        className="back-btn"
      >
        ← Back to Home
      </Link>


      {/* ================= HEADER ================= */}

      <h1>
        📚 Manga
      </h1>


      <p
        style={{
          color: "#aaa",
          marginBottom: "25px",
        }}
      >
        Discover and explore manga.
      </p>


      {/* ================= SEARCH ================= */}

      <div className="anime-search">

        <input
          type="text"
          placeholder="Search manga..."
          value={query}
          onChange={(e) =>
            setQuery(
              e.target.value
            )
          }
          onKeyDown={(e) => {

            if (
              e.key === "Enter"
            ) {

              handleSearch();

            }

          }}
        />


        <button
          onClick={
            handleSearch
          }
          disabled={
            searching
          }
        >
          {searching
            ? "🔄 Searching..."
            : "🔍 Search"}
        </button>

      </div>


      {/* ================= CLEAR SEARCH ================= */}

      {query.trim() && (

        <button
          onClick={
            handleClearSearch
          }
          style={{
            marginTop: "12px",
            padding: "8px 14px",
            borderRadius: "8px",
            border:
              "1px solid rgba(150, 80, 255, 0.35)",
            background:
              "rgba(140, 70, 240, 0.08)",
            color: "#c69cff",
            cursor: "pointer",
          }}
        >
          ← Show Popular Manga
        </button>

      )}


      {/* ================= GENRES ================= */}

      <div className="genre-filters">

        <button className="genre-active">
          All
        </button>

        <button>
          Action
        </button>

        <button>
          Adventure
        </button>

        <button>
          Comedy
        </button>

        <button>
          Romance
        </button>

        <button>
          Fantasy
        </button>

      </div>


      {/* ================= CONTENT ================= */}

      {loading ||
      searching ? (

        <div className="coming-soon">

          {searching
            ? "🔄 Searching manga..."
            : "🔄 Loading popular manga..."}

        </div>

      ) : error ? (

        <div className="coming-soon">
          ❌ {error}
        </div>

      ) : manga.length > 0 ? (

        <>

          {/* ================= SECTION HEADER ================= */}

          <div
            className="section-header"
            style={{
              marginTop: "35px",
              marginBottom: "20px",
            }}
          >

            <h2>
              🔥{" "}

              {query.trim()
                ? "Search Results"
                : "Popular Manga"}

            </h2>


            <span
              style={{
                color: "#aaa",
                fontSize: "14px",
              }}
            >

              {query.trim()
                ? `${manga.length} results`
                : `${manga.length} titles loaded`}

            </span>

          </div>


          {/* ================= CARDS ================= */}

          <div className="cards">

            {manga.map(
              (item) => {

                const favorite =
                  isFavorite(
                    item.id,
                    "Manga"
                  );


                return (

                  <Link
                    to={`/manga/${item.id}`}
                    className="card"
                    key={
                      item.id
                    }
                  >

                    {/* ================= POSTER ================= */}

                    <div className="anime-card-poster">

                      {item.coverImage?.large ? (

                        <img
                          src={
                            item.coverImage
                              .large
                          }
                          alt={
                            item.title
                              ?.romaji ||
                            "Manga"
                          }
                        />

                      ) : (

                        <div
                          className="continue-icon"
                          style={{
                            height: "320px",
                          }}
                        >
                          📚
                        </div>

                      )}


                      {/* ================= FAVORITE ================= */}

                      <button
                        type="button"
                        className={
                          favorite
                            ? "anime-card-favorite favorite-active"
                            : "anime-card-favorite"
                        }
                        onClick={(
                          event
                        ) =>
                          toggleFavorite(
                            event,
                            item
                          )
                        }
                        aria-label={
                          favorite
                            ? "Remove from favorites"
                            : "Add to favorites"
                        }
                        title={
                          favorite
                            ? "Remove from favorites"
                            : "Add to favorites"
                        }
                      >

                        {favorite
                          ? "❤️"
                          : "♡"}

                      </button>

                    </div>


                    {/* ================= CARD INFO ================= */}

                    <div className="card-info">

                      <h3>

                        {item.title
                          ?.english ||

                          item.title
                            ?.romaji ||

                          item.title
                            ?.native ||

                          "Unknown Manga"}

                      </h3>


                      <div className="card-meta">

                        <span>

                          ⭐{" "}

                          {item.averageScore
                            ? (
                                item.averageScore /
                                10
                              ).toFixed(1)
                            : "N/A"}

                        </span>


                        <span>

                          {item.format ||
                            "MANGA"}

                        </span>

                      </div>


                      <p
                        style={{
                          marginTop: "8px",
                          fontSize: "13px",
                          color: "#777",
                        }}
                      >

                        {item.chapters
                          ? `${item.chapters} Chapters`
                          : "Chapters N/A"}

                      </p>

                    </div>

                  </Link>

                );

              }
            )}

          </div>


          {/* ================= LOAD MORE ================= */}

          {!query.trim() && manga.length > 0 && (
            <div className="pagination">
              {hasMore ? (
                <button
                  className="pagination-btn"
                  onClick={handleLoadMore}
                  disabled={loadingMore || loading}
                >
                  {loadingMore ? "Loading..." : "Load More"}
                </button>
              ) : (
                <p>You've reached the end of the manga catalogue!</p>
              )}
            </div>
          )}

        </>

      ) : (

        <div className="coming-soon">
          No manga found.
        </div>

      )}

    </div>

  );

}


export default Manga;