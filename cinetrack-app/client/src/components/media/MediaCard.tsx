import React, { memo } from "react";
import { FiImage, FiCheck, FiPlay, FiShare2 } from "react-icons/fi";
import { TMDB_IMAGE_BASE_URL, TMDB_IMAGE_BASE_URL_MOBILE } from "../../constants/constants";
import type { Media, MovieWatchlistItem } from "../../types/types";
import { useUIStore } from "../../store/useUIStore";
import { useLongPress } from "../../hooks/useLongPress";
import { useWatchlistStore } from "../../store/useWatchlistStore";
import { shareMovie } from "../../utils/shareMovie";

interface MediaCardProps {
  media: Media;
  onClick: (media: Media, rect: DOMRect) => void;
  isInWatchlist: boolean;
  progress?: number;
  isDimmed: boolean;
}

const MediaPlaceholder: React.FC = () => (
  <div className="w-full h-full bg-brand-surface flex items-center justify-center">
    <FiImage className="w-10 h-10 text-brand-text-dim" />
  </div>
);

const MediaCardComponent: React.FC<MediaCardProps> = ({
  media,
  onClick,
  isInWatchlist,
  progress,
  isDimmed,
}) => {
  const title = media.media_type === "movie" ? media.title : media.name;
  const isCurrentlyWatching = progress !== undefined && progress > 0;
  const openMenu = useUIStore((state) => state.openMenu);
  const savedMovie = useWatchlistStore((state) =>
    media.media_type === "movie"
      ? state.watchlist.find(
          (item): item is MovieWatchlistItem =>
            item.media_type === "movie" && item.id === media.id
        )
      : undefined
  );
  const imdbId =
    media.media_type === "movie" && "imdb_id" in media
      ? media.imdb_id || savedMovie?.imdb_id
      : savedMovie?.imdb_id;

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    openMenu(
      e,
      {
        id: media.id,
        title: title || "Unknown",
        poster_path: media.poster_path,
        media_type: media.media_type || "movie",
      },
      "desktop"
    );
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    onClick(media, rect);
  };

  const longPressProps = useLongPress(
    (e) => {
      openMenu(
        e,
        {
          id: media.id,
          title: title || "Unknown",
          poster_path: media.poster_path,
          media_type: media.media_type || "movie",
        },
        "mobile"
      );
    },
    () => {}
  );

  return (
    <div
      className="group relative transform transition-transform duration-300 hover:scale-105"
      onContextMenu={handleContextMenu}
      {...longPressProps}
      style={{ opacity: isDimmed ? 0 : 1, transition: "opacity 0.3s" }}
    >
      <div
        className="relative cursor-pointer rounded-lg overflow-hidden shadow-lg bg-brand-surface aspect-2/3 ring-1 ring-white/5 group-hover:ring-brand-primary/30 transition-all"
        onClick={handleClick}
        role="button"
        tabIndex={0}
        aria-label={`View details for ${title}`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            const rect = e.currentTarget.getBoundingClientRect();
            onClick(media, rect);
          }
        }}
      >
        {media.poster_path ? (
          <img
            src={`${TMDB_IMAGE_BASE_URL}${media.poster_path}`}
            srcSet={`
              ${TMDB_IMAGE_BASE_URL_MOBILE}${media.poster_path} 342w,
              ${TMDB_IMAGE_BASE_URL}${media.poster_path} 500w
            `}
            sizes="(max-width: 768px) 342px, 500px"
            alt={`Poster for ${title}`}
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <MediaPlaceholder />
        )}

        {isCurrentlyWatching && (
          <div
            className="absolute bottom-0 left-0 w-full h-1.5 bg-white/20"
            title={`Progress: ${Math.floor(progress)}%`}
          >
            <div
              className="h-full bg-brand-primary transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        )}
      </div>

      {isInWatchlist && (
        <div className="absolute top-2 right-2 bg-brand-primary/90 backdrop-blur-sm text-brand-bg rounded-full p-1.5 shadow-md pointer-events-none">
          <FiCheck className="h-4 w-4" />
        </div>
      )}

      {isCurrentlyWatching && (
        <div
          className="absolute top-2 left-2 bg-brand-surface/90 backdrop-blur-sm text-brand-primary rounded-full p-1.5 shadow-md pointer-events-none"
          title="Update progress"
        >
          <FiPlay className="h-4 w-4" />
        </div>
      )}

      {media.media_type === "movie" && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void shareMovie({ id: media.id, title: title || "Unknown", imdb_id: imdbId });
          }}
          aria-label={`Share ${title} on IMDb`}
          title="Share IMDb link"
          className="absolute bottom-3 right-2 z-10 rounded-full bg-black/70 p-2 text-white shadow-md transition-colors hover:bg-brand-primary hover:text-brand-bg focus:outline-none focus:ring-2 focus:ring-brand-primary"
        >
          <FiShare2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

export const MediaCard = memo(MediaCardComponent, (prevProps, nextProps) => {
  return (
    prevProps.media.id === nextProps.media.id &&
    prevProps.media.media_type === nextProps.media.media_type &&
    ("imdb_id" in prevProps.media ? prevProps.media.imdb_id : undefined) ===
      ("imdb_id" in nextProps.media ? nextProps.media.imdb_id : undefined) &&
    prevProps.isInWatchlist === nextProps.isInWatchlist &&
    prevProps.progress === nextProps.progress &&
    prevProps.isDimmed === nextProps.isDimmed
  );
});
