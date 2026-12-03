import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useUIContext } from "../contexts/UIContext";
import { MediaGrid } from "../components/media/MediaGrid";
import { MediaGridSkeleton } from "../components/common/MediaCardSkeleton";
import { getWatchlistIds, useWatchlistStore } from "../store/useWatchlistStore";
import { useFavoritesStore } from "../store/useFavoritesStore";

export const FavoritesPage: React.FC = () => {
  const favorites = useFavoritesStore((state) => state.favorites);
  const isLoading = useFavoritesStore((state) => state.isLoading);
  const loadError = useFavoritesStore((state) => state.loadError);
  const loadFavorites = useFavoritesStore((state) => state.loadFavorites);
  const watchlist = useWatchlistStore((state) => state.watchlist);
  const watchlistIds = useMemo(() => getWatchlistIds(watchlist), [watchlist]);
  const { handleSelectMedia, selectedMediaId } = useUIContext();

  return (
    <section>
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-brand-text-light">Favorites</h2>
        <p className="mt-1 text-brand-text-dim">
          Your favorite movies and shows
          {!isLoading && !loadError && ` · ${favorites.length}`}
        </p>
      </div>

      {isLoading ? (
        <MediaGridSkeleton count={12} />
      ) : loadError ? (
        <div className="rounded-lg bg-brand-surface/50 px-6 py-10 text-center">
          <p className="mb-4 text-brand-text-dim">Could not load your favorites.</p>
          <button
            onClick={() => void loadFavorites()}
            className="rounded-xl bg-brand-primary px-4 py-2 font-semibold text-brand-bg hover:bg-brand-secondary"
          >
            Try again
          </button>
        </div>
      ) : favorites.length > 0 ? (
        <MediaGrid
          mediaItems={favorites}
          onCardClick={handleSelectMedia}
          watchlistIds={watchlistIds}
          selectedMediaId={selectedMediaId}
        />
      ) : (
        <div className="rounded-lg bg-brand-surface/50 px-6 py-10 text-center">
          <p className="mb-4 text-brand-text-dim">
            You haven&apos;t favorited any movies or shows yet.
          </p>
          <Link
            to="/"
            className="inline-flex rounded-xl bg-brand-primary px-4 py-2 font-semibold text-brand-bg hover:bg-brand-secondary"
          >
            Explore movies and shows
          </Link>
        </div>
      )}
    </section>
  );
};
