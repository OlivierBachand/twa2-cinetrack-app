import { toast } from "sonner";
import { getMovieDetails } from "../services/tmdbService";

interface ShareableMovie {
  id: number;
  title: string;
  imdb_id?: string;
}

export const shareMovie = async ({ id, title, imdb_id }: ShareableMovie): Promise<void> => {
  try {
    const resolvedImdbId = imdb_id || (await getMovieDetails(id)).imdb_id;
    if (!resolvedImdbId) {
      toast.error("IMDb link is unavailable for this movie.");
      return;
    }

    const url = `https://www.imdb.com/title/${resolvedImdbId}/`;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    await navigator.clipboard.writeText(url);
    toast.success("IMDb link copied");
  } catch (error) {
    console.error("Failed to share movie", error);
    toast.error("Could not share this movie. Please try again.");
  }
};
