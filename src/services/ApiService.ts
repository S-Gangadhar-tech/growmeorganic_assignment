import axios from 'axios';

// 1. Define and export the Artwork interface here
// This can now be the single source of truth for this type
export interface Artwork {
  id: number;
  title: string;
  artist_display: string;
  date_start: string | null;
  date_end: string | null;
  place_of_origin: string | null;
  isSelected: boolean; 
}

// Define a type for what the API actually returns (without isSelected)
type ApiArtwork = Omit<Artwork, 'isSelected'>;

// 2. Define and export the API fetching function
export const fetchArtworks = async (pageIndex : number): Promise<Artwork[]> => {
  try {
    const response = await axios.get<{ data: ApiArtwork[] }>(`https://api.artic.edu/api/v1/artworks?page=${pageIndex}`);

    if (response.data && response.data.data) {
      // 3. Add isSelected: false to each artwork
      const artworksWithSelection: Artwork[] = response.data.data.map(art => ({
        ...art,
        isSelected: false, 
      }));
      return artworksWithSelection;
    }
    
    return []; // Return empty array if data is not in the expected format

  } catch (err) {
    console.error("Error in ApiService.fetchArtworks:", err);
    // 4. Re-throw the error so the component can handle it
    if (err instanceof Error) {
      throw new Error(`Failed to fetch artworks: ${err.message}`);
    }
    throw new Error('An unknown error occurred during data fetching.');
  }
};