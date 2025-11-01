import React, { useState, useEffect } from 'react';
import { ArtworksTable, type ArtworkWithSelection } from './Components/ArtworksTable';
import { fetchArtworks } from "./services/ApiService";
import { Dialog } from 'primereact/dialog';
import { InputNumber } from 'primereact/inputnumber';
import { Button } from 'primereact/button';

const PAGE_SIZE = 10;
const MAX_TOTAL_COUNT = Number.MAX_SAFE_INTEGER;

const LOCAL_STORAGE_SELECTION_PREFIX = 'artwork-selection-page-';
const LOCAL_STORAGE_DEBT_KEY = 'artwork-selection-global-debt';
const LOCAL_STORAGE_TOTAL_TARGET_KEY = 'artwork-selection-total-target';

const App: React.FC = () => {
  const [artworks, setArtworks] = useState<ArtworkWithSelection[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const [pageIndex, setPageIndex] = useState<number>(1);

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const [debt, setDebt] = useState<number>(() => {
    const debtStored = localStorage.getItem(LOCAL_STORAGE_DEBT_KEY);
    return debtStored ? Number(JSON.parse(debtStored)) : 0;
  });

  const [totalTarget, setTotalTarget] = useState<number>(() => {
    const targetStored = localStorage.getItem(LOCAL_STORAGE_TOTAL_TARGET_KEY);
    return targetStored ? Number(JSON.parse(targetStored)) : 0;
  });

  const [dialogVisible, setDialogVisible] = useState(false);
  const [selectCount, setSelectCount] = useState<number>(0);

  useEffect(() => {
    const loadPage = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchArtworks(pageIndex);

        // Restore saved selected IDs per page
        const stored = localStorage.getItem(LOCAL_STORAGE_SELECTION_PREFIX + pageIndex);
        const savedIdsSet = stored
          ? new Set<number>((JSON.parse(stored) as { ids: number[] }).ids)
          : new Set<number>();

        // Map isSelected from saved IDs
        const updatedData = data.map(artwork => ({
          ...artwork,
          isSelected: savedIdsSet.has(artwork.id),
        }));

        setArtworks(updatedData);
        setSelectedIds(savedIdsSet);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
      } finally {
        setLoading(false);
      }
    };
    loadPage();
  }, [pageIndex]);

  // Load global debt and total target from localStorage on page change
  useEffect(() => {
    const debtStored = localStorage.getItem(LOCAL_STORAGE_DEBT_KEY);
    setDebt(debtStored ? Number(JSON.parse(debtStored)) : 0);

    const targetStored = localStorage.getItem(LOCAL_STORAGE_TOTAL_TARGET_KEY);
    setTotalTarget(targetStored ? Number(JSON.parse(targetStored)) : 0);
  }, [pageIndex]);

  // Persist selected IDs on current page changes
  useEffect(() => {
    localStorage.setItem(
      LOCAL_STORAGE_SELECTION_PREFIX + pageIndex,
      JSON.stringify({ ids: Array.from(selectedIds) })
    );
  }, [selectedIds, pageIndex]);

  // Persist debt & total target on changes
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_DEBT_KEY, JSON.stringify(debt));
  }, [debt]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_TOTAL_TARGET_KEY, JSON.stringify(totalTarget));
  }, [totalTarget]);

  // Auto-select remaining rows to reduce debt on page load/change
  useEffect(() => {
    if (debt > 0) {
      const notSelected = artworks.filter(a => !selectedIds.has(a.id));
      const toSelectCount = Math.min(debt, notSelected.length);

      if (toSelectCount > 0) {
        const toSelectIds = notSelected.slice(0, toSelectCount).map(a => a.id);

        setSelectedIds(prev => {
          const updated = new Set(prev);
          toSelectIds.forEach(id => updated.add(id));
          localStorage.setItem(
            LOCAL_STORAGE_SELECTION_PREFIX + pageIndex,
            JSON.stringify({ ids: Array.from(updated) })
          );
          return updated;
        });

        setDebt(prev => {
          const newDebt = Math.max(0, prev - toSelectCount);
          localStorage.setItem(LOCAL_STORAGE_DEBT_KEY, JSON.stringify(newDebt));
          return newDebt;
        });
      }
    }
  }, [pageIndex, debt, artworks, selectedIds]);

  // Aggregate all selected IDs across pages
  const getAllSelectedIds = (): Set<number> => {
    const allSelected = new Set<number>();
    for (let p = 1; p <= 10836; p++) {
      const stored = localStorage.getItem(LOCAL_STORAGE_SELECTION_PREFIX + p);
      if (stored) {
        const { ids } = JSON.parse(stored);
        ids.forEach((id: number) => allSelected.add(id));
      }
    }
    return allSelected;
  };

  const allSelectedIdsSet = getAllSelectedIds();

  const selectedArtworksArray = artworks.filter(a => allSelectedIdsSet.has(a.id))
    .map(a => ({ ...a, isSelected: true }));

  const artworksWithSelection = artworks.map(a => ({
    ...a,
    isSelected: allSelectedIdsSet.has(a.id),
  }));

  const onSelectionChange = (newSelected: ArtworkWithSelection[]) => {
    const newIdSet = new Set(newSelected.map(a => a.id));
    setSelectedIds(newIdSet);

    // Persist current page selections
    localStorage.setItem(
      LOCAL_STORAGE_SELECTION_PREFIX + pageIndex,
      JSON.stringify({ ids: Array.from(newIdSet) })
    );
  };

  const openSelectDialog = () => setDialogVisible(true);
  const closeSelectDialog = () => setDialogVisible(false);

  const onSelectNumberSubmit = () => {
    const n = Math.min(selectCount, MAX_TOTAL_COUNT);

    const availableRows = artworks.length;
    const selectNow = Math.min(availableRows, n);

    const currentPageIds = artworks.slice(0, selectNow).map(a => a.id);
    const newSelectedIds = new Set(currentPageIds);

    const newDebt = Math.max(0, n - currentPageIds.length);

    setSelectedIds(newSelectedIds);
    setDebt(newDebt);
    setTotalTarget(n);

    localStorage.setItem(
      LOCAL_STORAGE_SELECTION_PREFIX + pageIndex,
      JSON.stringify({ ids: Array.from(newSelectedIds) })
    );
    localStorage.setItem(LOCAL_STORAGE_DEBT_KEY, JSON.stringify(newDebt));
    localStorage.setItem(LOCAL_STORAGE_TOTAL_TARGET_KEY, JSON.stringify(n));

    closeSelectDialog();
  };

  const incrementPage = () => setPageIndex(prev => Math.min(prev + 1, 10836));
  const decrementPage = () => setPageIndex(prev => Math.max(prev - 1, 1));

  if (loading) return <div className="p-4 text-center">Loading artworks...</div>;
  if (error) return <div className="p-4 text-center text-red-500">Failed to load artworks: {error.message}</div>;

  return (
    <div className="p-8 font-sans">
      <h1 className="text-3xl font-bold text-center mb-4">Artworks from AIC (Page {pageIndex})</h1>

      <ArtworksTable
        artworks={artworksWithSelection}
        loading={loading}
        selectedArtworks={selectedArtworksArray}
        onSelectionChange={onSelectionChange}
        openSelectDialog={openSelectDialog}
      />

      <div className="flex justify-center gap-4 mt-4">
        <button onClick={decrementPage} disabled={pageIndex <= 1} className="px-4 py-2 bg-gray-300 rounded disabled:opacity-50">
          Previous
        </button>
        <button onClick={incrementPage} disabled={pageIndex >= 10836} className="px-4 py-2 bg-gray-300 rounded disabled:opacity-50">
          Next
        </button>
      </div>

      <Dialog header="Select rows" visible={dialogVisible} onHide={closeSelectDialog} modal>
        <div className="flex flex-col items-center p-3 gap-2">
          <span>Enter number of rows to select (no max limit):</span>
          <InputNumber
            value={selectCount}
            onValueChange={(e) => setSelectCount(e.value ?? 0)}
            min={1}
            showButtons
          />
          <Button label="Select" onClick={onSelectNumberSubmit} />
        </div>
      </Dialog>
    </div>
  );
};

export default App;
