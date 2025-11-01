import React from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';

import type { Artwork } from '../hooks/useArtworks';

export type ArtworkWithSelection = Artwork & {
    isSelected: boolean;
};

interface ArtworksTableProps {
    artworks: ArtworkWithSelection[];
    loading: boolean;
    onSelectionChange: (selected: ArtworkWithSelection[]) => void;
    selectedArtworks: ArtworkWithSelection[];
    openSelectDialog: () => void;
}

const SelectionHeader: React.FC<{ onOpenDialog: () => void }> = ({ onOpenDialog }) => (
    <div className="flex items-center gap-2 cursor-default select-none">
        <span style={{ flex: 'none', width: '1.6em' }} /> {/* space for default checkbox */}
        <button
            className="text-blue-600 underline text-xs"
            type="button"
            onClick={onOpenDialog}
            title="Select N Rows across all pages"
        >
            Select All
        </button>
    </div>
);

export const ArtworksTable: React.FC<ArtworksTableProps> = ({
    artworks,
    loading,
    onSelectionChange,
    selectedArtworks,
    openSelectDialog,
}) => {
    const rowClassName = (data: Artwork) =>
        selectedArtworks.some(sel => sel.id === data.id) ? 'bg-blue-50' : 'hover:bg-gray-50';

    const cellTemplate = (rowData: Artwork, field: keyof Artwork) => {
        const value = rowData[field];
        return (
            <div
                className="px-4 py-3 text-sm text-gray-700 truncate"
                style={{ maxWidth: field === 'title' ? 300 : 200 }}
                title={value != null ? String(value) : undefined}
            >
                {value || 'N/A'}
            </div>
        );
    };

    return (
        <div className="rounded-lg border border-gray-200 shadow-md overflow-x-auto">
            <DataTable
                value={artworks}
                loading={loading}
                selection={selectedArtworks}
                onSelectionChange={e => onSelectionChange(e.value)}
                dataKey="id"
                selectionMode="checkbox"
                rowClassName={rowClassName}
                paginator={false}
                className="min-w-full"
                emptyMessage="No artworks found."
            >
                <Column
                    selectionMode="multiple"
                    style={{ width: '8em' }}
                    header={<SelectionHeader onOpenDialog={openSelectDialog} />}
                />
                <Column field="id" header="ID" body={row => <div className="px-4 py-3 text-sm text-gray-700">{row.id}</div>} />
                <Column field="title" header="Title" body={row => cellTemplate(row, 'title')} />
                <Column field="artist_display" header="Artist" body={row => cellTemplate(row, 'artist_display')} />
                <Column field="date_start" header="Start Date" body={row => <div className="px-4 py-3 text-sm text-gray-700">{row.date_start || 'N/A'}</div>} />
                <Column field="date_end" header="End Date" body={row => <div className="px-4 py-3 text-sm text-gray-700">{row.date_end || 'N/A'}</div>} />
                <Column field="place_of_origin" header="Origin" body={row => cellTemplate(row, 'place_of_origin')} />
            </DataTable>
        </div>
    );
};
