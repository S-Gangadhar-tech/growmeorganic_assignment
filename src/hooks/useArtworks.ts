import { useState, useEffect } from 'react';
import { fetchArtworks } from '../services/ApiService'; // Your API function

// API type (no isSelected)
export interface ApiArtwork {
  id: number;
  title: string;
  artist_display: string;
  date_start: string | null;
  date_end: string | null;
  place_of_origin: string | null;
}

// UI type extends API type with isSelected for selection state
export interface Artwork extends ApiArtwork {
  isSelected: boolean;
}


export function useArtworks(pageIndex: number) {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchArtworks(pageIndex);
        setArtworks(data);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [pageIndex]);

  return { artworks, loading, error };
}
