import { create } from "zustand";
import { toast } from "sonner";
import { useEffect } from "react";
import * as dbService from "../services/dbService";
import type { FavoriteItem, MovieDetail, SearchResult, TVDetail } from "../types/types";

interface FavoritesState {
  favorites: FavoriteItem[];
  isLoading: boolean;
  loadError: boolean;
  pendingItems: Set<string>;
  loadFavorites: () => Promise<void>;
  toggleFavorite: (media: MovieDetail | TVDetail | SearchResult) => Promise<void>;
}

const toFavoriteItem = (media: MovieDetail | TVDetail | SearchResult): FavoriteItem => ({
  id: media.id,
  title: media.media_type === "movie" ? media.title : undefined,
  name: media.media_type === "tv" ? media.name : undefined,
  overview: media.overview,
  poster_path: media.poster_path,
  backdrop_path: media.backdrop_path,
  media_type: media.media_type,
  release_date: "release_date" in media ? media.release_date : undefined,
  first_air_date: "first_air_date" in media ? media.first_air_date : undefined,
});

export const getFavoriteKey = (item: Pick<FavoriteItem, "id" | "media_type">): string =>
  `${item.media_type}:${item.id}`;

export const getFavoriteIds = (favorites: FavoriteItem[]): Set<string> =>
  new Set(favorites.map(getFavoriteKey));

export const useFavoritesStore = create<FavoritesState>((set, get) => ({
  favorites: [],
  isLoading: true,
  loadError: false,
  pendingItems: new Set<string>(),

  loadFavorites: async () => {
    set({ favorites: [], isLoading: true, loadError: false });
    try {
      const favorites = await dbService.getAllFavorites();
      set({ favorites, isLoading: false });
    } catch (error) {
      console.error("Failed to load favorites", error);
      toast.error("Could not load your favorites. Please try again.");
      set({ isLoading: false, loadError: true });
    }
  },

  toggleFavorite: async (media) => {
    const { favorites, pendingItems } = get();
    const key = getFavoriteKey(media);
    if (pendingItems.has(key)) return;

    const isFavorite = favorites.some((item) => getFavoriteKey(item) === key);
    const nextPending = new Set(pendingItems).add(key);
    set({ pendingItems: nextPending });

    try {
      if (isFavorite) {
        await dbService.deleteFavorite(media.media_type, media.id);
        set((state) => ({
          favorites: state.favorites.filter((item) => getFavoriteKey(item) !== key),
        }));
        toast.success("Removed from favorites");
      } else {
        const favorite = toFavoriteItem(media);
        await dbService.putFavorite(favorite);
        set((state) => ({
          favorites: [favorite, ...state.favorites.filter((item) => getFavoriteKey(item) !== key)],
        }));
        toast.success("Added to favorites");
      }
    } catch (error) {
      console.error("Failed to update favorites", error);
      toast.error("Could not update your favorites. Please try again.");
    } finally {
      set((state) => {
        const remaining = new Set(state.pendingItems);
        remaining.delete(key);
        return { pendingItems: remaining };
      });
    }
  },
}));

export const useFavoritesInit = () => {
  const loadFavorites = useFavoritesStore((state) => state.loadFavorites);

  useEffect(() => {
    void loadFavorites();
  }, [loadFavorites]);
};
