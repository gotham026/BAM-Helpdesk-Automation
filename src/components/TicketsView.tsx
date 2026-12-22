import React, { useState, useMemo, useEffect, useRef } from 'react';
import { BamTicket, TicketProcessing, AiDecisionRecord, AuditLogRecord, ProcessingStatus, TicketIntent, TicketPriority } from '../types';
import {
  Search,
  Filter,
  Play,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Eye,
  RefreshCw,
  X,
  ShieldCheck,
  Database,
  Layers,
  ChevronDown,
  ChevronUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  RotateCcw,
  ExternalLink,
  Download,
} from 'lucide-react';
import { TicketDetailModal } from './TicketDetailModal';
import { DecisionPath } from './signatures/DecisionPath';
import { ExecutionTrace } from './signatures/ExecutionTrace';
import { StatusBadge } from './StatusBadge';
import { CopyButton } from './CopyButton';
import { useToast } from '../context/ToastContext';
import { useKeyboardShortcuts } from '../context/KeyboardShortcutContext';

interface TicketsViewProps {
  ticketsData: { ticket: BamTicket; processing: TicketProcessing | null; decision: AiDecisionRecord | null }[];
  auditLogs?: AuditLogRecord[];
  onSelectTicket: (ticketId: number) => void;
  onProcessTicket: (ticketId: number) => void;
  onSelectEntity?: (type: 'TRIP' | 'PART' | 'POLICY' | 'TICKET', id: string | number, data?: any) => void;
  isLoading?: boolean;
  onUpdatePriority?: (ticketIds: number[], priority: TicketPriority) => void;
  onSyncBamTickets?: () => void;
  onLoadDevSeed?: () => void;
}

type SortField = 'id' | 'title' | 'priority' | 'intent' | 'confidence' | 'status' | 'duration';
type SortOrder = 'asc' | 'desc';

interface ColumnConfig {
  key: string;
  label: string;
  visible: boolean;
}

export const TicketsView: React.FC<TicketsViewProps> = ({
  ticketsData,
  auditLogs = [],
  onSelectTicket,
  onProcessTicket,
  onSelectEntity,
  isLoading = false,
  onUpdatePriority,
  onSyncBamTickets,
  onLoadDevSeed,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSavedView, setActiveSavedView] = useState<string>('ALL');
  const [intentFilter, setIntentFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [selectedTicketIds, setSelectedTicketIds] = useState<number[]>([]);
  const [bulkPriorityDropdownOpen, setBulkPriorityDropdownOpen] = useState(false);
  const [density, setDensity] = useState<'compact' | 'comfortable'>('compact');
  const [selectedRowId, setSelectedRowId] = useState<number | null>(ticketsData[0]?.ticket.id || null);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [isExpandedModal, setIsExpandedModal] = useState(false);
  const [sortField, setSortField] = useState<SortField>('id');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [page, setPage] = useState(1);
  const [showColumnPicker, setShowColumnPicker] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);
  const { showToast } = useToast();

  const pageSize = density === 'compact' ? 18 : 12;

  // Customizable column visibility
  const [columns, setColumns] = useState<ColumnConfig[]>([
    { key: 'id', label: 'TICKET ID', visible: true },
    { key: 'title', label: 'REQUEST TITLE', visible: true },
    { key: 'priority', label: 'PRIORITY', visible: true },
    { key: 'intent', label: 'INTENT', visible: true },
    { key: 'confidence', label: 'CONFIDENCE', visible: true },
    { key: 'entities', label: 'ENTITIES', visible: true },
    { key: 'decision', label: 'DECISION', visible: true },
    { key: 'action', label: 'ACTION', visible: true },
    { key: 'status', label: 'STATUS', visible: true },
    { key: 'duration', label: 'DURATION', visible: true },
  ]);

  const toggleColumn = (key: string) => {
    setColumns((prev) =>
      prev.map((c) => (c.key === key ? { ...c, visible: !c.visible } : c))
    );
  };

  const isColVisible = (key: string) => columns.find((c) => c.key === key)?.visible ?? true;

  const savedViews = [
    { id: 'ALL', label: 'ALL TICKETS' },
    { id: 'PROCESSING', label: 'PROCESSING' },
    { id: 'REVIEW', label: 'REVIEW REQUIRED' },
    { id: 'AUTO_APPROVED', label: 'AUTO APPROVED' },
    { id: 'COMPLETED', label: 'COMPLETED' },
    { id: 'FAILED', label: 'FAILED' },
  ];

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const handleSelectAllCurrentPage = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      const pageIds = paginatedData.map((d) => d.ticket.id);
      setSelectedTicketIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    } else {
      const pageIds = new Set(paginatedData.map((d) => d.ticket.id));
      setSelectedTicketIds((prev) => prev.filter((id) => !pageIds.has(id)));
    }
  };

  const handleToggleSelectTicket = (id: number, e: React.MouseEvent | React.ChangeEvent) => {
    e.stopPropagation();
    setSelectedTicketIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkPriorityUpdate = (priority: TicketPriority) => {
    if (selectedTicketIds.length === 0) return;
    onUpdatePriority?.(selectedTicketIds, priority);
    setSelectedTicketIds([]);
    setBulkPriorityDropdownOpen(false);
  };

  const filteredAndSorted = useMemo(() => {
    let list = ticketsData.filter(({ ticket, processing, decision }) => {
      const q = searchTerm.toLowerCase();
      const matchSearch =
        (ticket.title || '').toLowerCase().includes(q) ||
        ticket.id.toString().includes(searchTerm) ||
        (decision?.entities?.tripId ? String(decision.entities.tripId).toLowerCase().includes(q) : false) ||
        (decision?.entities?.partCode ? String(decision.entities.partCode).toLowerCase().includes(q) : false);

      if (!matchSearch) return false;

      if (intentFilter !== 'ALL') {
        const intent = processing?.intent || decision?.intent;
        if (intent !== intentFilter) return false;
      }

      if (priorityFilter !== 'ALL') {
        const priority = ticket.priority || 'Medium';
        if (priority !== priorityFilter) return false;
      }

      if (activeSavedView === 'ALL') return true;
      if (activeSavedView === 'PROCESSING')
        return processing?.status === ProcessingStatus.PROCESSING || processing?.status === ProcessingStatus.CLASSIFYING;
      if (activeSavedView === 'REVIEW') return processing?.status === ProcessingStatus.HUMAN_REVIEW;
      if (activeSavedView === 'AUTO_APPROVED') return processing?.status === ProcessingStatus.AUTO_APPROVED;
      if (activeSavedView === 'COMPLETED') return processing?.status === ProcessingStatus.COMPLETED;
      if (activeSavedView === 'FAILED')
        return processing?.status === ProcessingStatus.FAILED || processing?.status === ProcessingStatus.REJECTED;

      return true;
    });

    list.sort((a, b) => {
      let valA: any = '';
      let valB: any = '';

      if (sortField === 'id') {
        valA = a.ticket.id;
        valB = b.ticket.id;
      } else if (sortField === 'title') {
        valA = a.ticket.title.toLowerCase();
        valB = b.ticket.title.toLowerCase();
      } else if (sortField === 'priority') {
        const priorityRank: Record<string, number> = {
          Critical: 4,
          High: 3,
          Medium: 2,
          Low: 1,
        };
        valA = priorityRank[a.ticket.priority || ''] || 0;
        valB = priorityRank[b.ticket.priority || ''] || 0;
      } else if (sortField === 'intent') {
        valA = (a.processing?.intent || a.decision?.intent || '').toLowerCase();
        valB = (b.processing?.intent || b.decision?.intent || '').toLowerCase();
      } else if (sortField === 'confidence') {
        valA = a.decision?.confidence || 0;
        valB = b.decision?.confidence || 0;
      } else if (sortField === 'status') {
        valA = a.processing?.status || '';
        valB = b.processing?.status || '';
      } else if (sortField === 'duration') {
        valA = a.processing?.durationMs ?? -1;
        valB = b.processing?.durationMs ?? -1;
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }, [ticketsData, searchTerm, activeSavedView, intentFilter, priorityFilter, sortField, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const paginatedData = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredAndSorted.slice(start, start + pageSize);
  }, [filteredAndSorted, page, pageSize]);

  // Auto-scroll selected row into view when navigating via arrow keys
  useEffect(() => {
    if (selectedRowId !== null) {
      const el = document.getElementById(`ticket-row-${selectedRowId}`);
      if (el) {
        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [selectedRowId]);

  // Listen directly for arrow key events to update selectedRowId and ensure selection persists
  useEffect(() => {
    const handleArrowKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tagName = (target?.tagName || '').toLowerCase();
      if (tagName === 'input' || tagName === 'textarea' || tagName === 'select' || target?.isContentEditable) {
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (paginatedData.length === 0 || isExpandedModal) return;
        setSelectedRowId((prevId) => {
          const currentIndex = paginatedData.findIndex((d) => d.ticket.id === prevId);
          const nextIndex = currentIndex < paginatedData.length - 1 ? currentIndex + 1 : 0;
          const nextItem = paginatedData[nextIndex];
          if (nextItem && isInspectorOpen) {
            onSelectEntity?.('TICKET', nextItem.ticket.id, nextItem);
          }
          return nextItem ? nextItem.ticket.id : prevId;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (paginatedData.length === 0 || isExpandedModal) return;
        setSelectedRowId((prevId) => {
          const currentIndex = paginatedData.findIndex((d) => d.ticket.id === prevId);
          const prevIndex = currentIndex > 0 ? currentIndex - 1 : paginatedData.length - 1;
          const prevItem = paginatedData[prevIndex];
          if (prevItem && isInspectorOpen) {
            onSelectEntity?.('TICKET', prevItem.ticket.id, prevItem);
          }
          return prevItem ? prevItem.ticket.id : prevId;
        });
      }
    };

    window.addEventListener('keydown', handleArrowKeyDown);
    return () => window.removeEventListener('keydown', handleArrowKeyDown);
  }, [paginatedData, isExpandedModal, isInspectorOpen, onSelectEntity]);

  // Global keyboard shortcuts: J / ArrowDown (next), K / ArrowUp (prev), Enter (open inspector), Escape (close inspector/deselect)
  useKeyboardShortcuts(
    {
      id: 'tickets-view-navigation',
      priority: 10,
      onNext: () => {
        if (paginatedData.length === 0 || isExpandedModal) return;
        const currentIndex = paginatedData.findIndex((d) => d.ticket.id === selectedRowId);
        const nextIndex = currentIndex < paginatedData.length - 1 ? currentIndex + 1 : 0;
        const nextItem = paginatedData[nextIndex];
        if (nextItem) {
          setSelectedRowId(nextItem.ticket.id);
          if (isInspectorOpen) {
            onSelectEntity?.('TICKET', nextItem.ticket.id, nextItem);
          }
        }
      },
      onPrev: () => {
        if (paginatedData.length === 0 || isExpandedModal) return;
        const currentIndex = paginatedData.findIndex((d) => d.ticket.id === selectedRowId);
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : paginatedData.length - 1;
        const prevItem = paginatedData[prevIndex];
        if (prevItem) {
          setSelectedRowId(prevItem.ticket.id);
          if (isInspectorOpen) {
            onSelectEntity?.('TICKET', prevItem.ticket.id, prevItem);
          }
        }
      },
      onSelect: () => {
        if (isExpandedModal) return;
        if (!isInspectorOpen) {
          // Trigger inspector open action!
          setIsInspectorOpen(true);
          const currentItem = paginatedData.find((d) => d.ticket.id === selectedRowId) || paginatedData[0];
          if (currentItem) {
            setSelectedRowId(currentItem.ticket.id);
            onSelectTicket?.(currentItem.ticket.id);
            onSelectEntity?.('TICKET', currentItem.ticket.id, currentItem);
          }
        } else {
          // Inspector is already open -> open full investigation workspace!
          setIsExpandedModal(true);
        }
      },
      onEscape: () => {
        if (isExpandedModal) {
          setIsExpandedModal(false);
          return true;
        }
        if (isInspectorOpen) {
          setIsInspectorOpen(false);
          return true;
        }
        if (selectedRowId !== null) {
          setSelectedRowId(null);
          return true;
        }
        return false;
      },
    },
    [paginatedData, selectedRowId, isInspectorOpen, isExpandedModal, onSelectEntity, onSelectTicket]
  );

  const selectedData = selectedRowId ? ticketsData.find((d) => d.ticket.id === selectedRowId) : null;

  const renderSortIndicator = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-2.5 h-2.5 opacity-40 ml-1 inline" />;
    }
    return sortOrder === 'asc' ? (
      <ChevronUp className="w-3 h-3 text-blue-600 inline ml-0.5" />
    ) : (
      <ChevronDown className="w-3 h-3 text-blue-600 inline ml-0.5" />
    );
  };

  const hasActiveFilters =
    searchTerm !== '' || activeSavedView !== 'ALL' || intentFilter !== 'ALL' || priorityFilter !== 'ALL';

  const clearAllFilters = () => {
    setSearchTerm('');
    setActiveSavedView('ALL');
    setIntentFilter('ALL');
    setPriorityFilter('ALL');
    setPage(1);
    showToast('Filters reset', 'info', 1500);
  };

  const handleExportCsv = () => {
    if (filteredAndSorted.length === 0) {
      showToast('No tickets to export', 'error', 2000);
      return;
    }

    const headers = [
      'Ticket ID',
      'Request Title',
      'Priority',
      'Status',
      'Intent',
      'Confidence (%)',
      'Trip ID',
      'Part Code',
      'Action Code',
      'Decision',
      'Created By',
      'Created At',
      'Error / Flag',
    ];

    const escapeCsv = (val: any): string => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = filteredAndSorted.map(({ ticket, processing, decision }) => {
      const status = processing?.status || ticket.status || 'NEW';
      const tripId =
        decision?.entities?.tripId ||
        (ticket.title.match(/\btrip\s*#?\s*(\d{4,6})\b/i)
          ? ticket.title.match(/\btrip\s*#?\s*(\d{4,6})\b/i)![1]
          : '');
      const partCode =
        decision?.entities?.partNumber ||
        decision?.entities?.partCode ||
        decision?.entities?.partName ||
        (ticket.title.match(/\b([A-Z]{2,4}-\d{3,5})\b/i)
          ? ticket.title.match(/\b([A-Z]{2,4}-\d{3,5})\b/i)![1].toUpperCase()
          : '');
      const conf =
        decision?.confidence !== undefined
          ? (decision.confidence * 100).toFixed(1)
          : '';
      const decisionStatus =
        status === ProcessingStatus.AUTO_APPROVED || status === ProcessingStatus.COMPLETED
          ? 'AUTO_APPROVED'
          : status === ProcessingStatus.HUMAN_REVIEW
          ? 'HUMAN_REVIEW'
          : 'PROCESSING';

      return [
        `HD-${ticket.id}`,
        ticket.title,
        ticket.priority || 'Normal',
        status,
        processing?.intent || decision?.intent || 'Not identified',
        conf,
        tripId,
        partCode,
        decision?.requestedAction || '',
        decisionStatus,
        ticket.createdBy || 'System',
        ticket.createdAt || '',
        processing?.lastError || '',
      ].map(escapeCsv).join(',');
    });

    const csvContent = [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    link.href = url;
    link.setAttribute('download', `bam-tickets-report-${activeSavedView.toLowerCase()}-${timestamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(`Exported ${filteredAndSorted.length} tickets to CSV`, 'success', 2500);
  };

  return (
    <div className="h-full flex flex-col bg-[#f0f2f5] overflow-hidden select-none font-sans text-[11px]">
      
      {/* 1. TOP TOOLBAR & PREDEFINED VIEWS */}
      <div className="bg-[#eef1f6] border-b border-zinc-300 px-3 py-1.5 flex items-center justify-between shrink-0 shadow-2xs">
        {/* SAVED VIEWS TABS */}
        <div className="flex items-center gap-1 overflow-x-auto">
          {savedViews.map((sv) => (
            <button
              key={sv.id}
              onClick={() => {
                setActiveSavedView(sv.id);
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded-[2px] text-[10px] font-semibold tracking-wide uppercase whitespace-nowrap cursor-pointer border transition-colors ${
                activeSavedView === sv.id
                  ? 'bg-[#4D5D94] text-white border-[#4D5D94] shadow-xs'
                  : 'bg-white text-zinc-700 hover:bg-zinc-50 border-zinc-300'
              }`}
            >
              {sv.label}
            </button>
          ))}
        </div>

        {/* CONTROLS: SEARCH, DENSITY, COLUMNS, EXPORT, INSPECTOR */}
        <div className="flex items-center gap-2">
          {/* SEARCH */}
          <div className="flex items-center bg-white border border-zinc-300 px-2 py-1 rounded-[2px] shadow-2xs">
            <Search className="w-3 h-3 text-zinc-400 mr-2" />
            <input
              type="text"
              placeholder="Filter Ticket, Trip, Part..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              className="bg-transparent border-none outline-none text-zinc-800 placeholder:text-zinc-400 text-[10.5px] w-40 font-sans"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="text-zinc-400 hover:text-zinc-600 p-0.5 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* DENSITY TOGGLE */}
          <div className="flex items-center bg-white border border-zinc-300 rounded-[2px] p-0.5 text-[9.5px] font-semibold text-zinc-600">
            <button
              onClick={() => setDensity('compact')}
              className={`px-2 py-0.5 rounded-[2px] transition-colors cursor-pointer ${
                density === 'compact' ? 'bg-[#4D5D94] text-white' : 'hover:text-zinc-900'
              }`}
              title="Compact density"
            >
              COMPACT
            </button>
            <button
              onClick={() => setDensity('comfortable')}
              className={`px-2 py-0.5 rounded-[2px] transition-colors cursor-pointer ${
                density === 'comfortable' ? 'bg-[#4D5D94] text-white' : 'hover:text-zinc-900'
              }`}
              title="Comfortable density"
            >
              COMFORT
            </button>
          </div>

          {/* COLUMN VISIBILITY DROPDOWN */}
          <div className="relative">
            <button
              onClick={() => setShowColumnPicker(!showColumnPicker)}
              className="flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-300 rounded-[2px] text-[10px] font-semibold cursor-pointer shadow-2xs"
              title="Show / Hide Columns"
            >
              <SlidersHorizontal className="w-3 h-3 text-zinc-500" />
              <span>COLUMNS</span>
            </button>

            {showColumnPicker && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 mt-1 w-48 bg-white border border-zinc-300 rounded-[2px] shadow-xl p-2 z-50 text-[10.5px] space-y-1"
              >
                <div className="px-2 py-1 text-[9.5px] font-bold text-zinc-500 uppercase tracking-wider border-b border-zinc-200">
                  Toggle Columns
                </div>
                {columns.map((col) => (
                  <label
                    key={col.key}
                    className="flex items-center justify-between px-2 py-1 hover:bg-zinc-100 rounded-[2px] cursor-pointer text-zinc-700"
                  >
                    <span>{col.label}</span>
                    <input
                      type="checkbox"
                      checked={col.visible}
                      onChange={() => toggleColumn(col.key)}
                      className="w-3 h-3 accent-[#4D5D94] cursor-pointer"
                    />
                  </label>
                ))}
                <button
                  onClick={() => setShowColumnPicker(false)}
                  className="w-full mt-1 pt-1 border-t border-zinc-200 text-center text-zinc-500 hover:text-zinc-800 text-[9.5px]"
                >
                  Done
                </button>
              </div>
            )}
          </div>

          {/* EXPORT TO CSV BUTTON */}
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-emerald-50 text-emerald-800 hover:text-emerald-900 border border-emerald-600/40 hover:border-emerald-700 rounded-[2px] text-[10px] font-semibold uppercase transition-colors cursor-pointer shadow-2xs"
            title={`Export ${filteredAndSorted.length} tickets to CSV`}
          >
            <Download className="w-3 h-3 text-emerald-700" />
            <span>EXPORT CSV</span>
          </button>

          {/* INSPECTOR TOGGLE */}
          <button
            onClick={() => {
              if (selectedRowId) {
                setIsInspectorOpen(!isInspectorOpen);
              } else if (paginatedData.length > 0) {
                setSelectedRowId(paginatedData[0].ticket.id);
                setIsInspectorOpen(true);
              }
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-[10px] font-semibold uppercase transition-colors cursor-pointer border ${
              isInspectorOpen
                ? 'bg-[#4D5D94] text-white border-[#4D5D94]'
                : 'bg-white hover:bg-[#eef2fa] text-[#4D5D94] border-[#4D5D94]'
            }`}
            title="Toggle Inspector Drawer (Enter)"
          >
            <Eye className="w-3 h-3" />
            <span>INSPECTOR {isInspectorOpen ? 'ACTIVE' : 'READY'}</span>
            <kbd className={`border px-1 rounded text-[8px] ${isInspectorOpen ? 'bg-[#3c4a79] border-[#5d6da7] text-white' : 'bg-zinc-100 border-zinc-300 text-zinc-600'}`}>↵</kbd>
          </button>

          <span className="text-[10px] font-semibold text-zinc-600 bg-white px-2 py-1 rounded-[2px] border border-zinc-300 tabular-nums shadow-2xs">
            {filteredAndSorted.length} TICKETS
          </span>
        </div>
      </div>

      {/* 2. FILTER CHIPS BAR (WHEN ACTIVE) */}
      {hasActiveFilters && (
        <div className="bg-[#111113] border-b border-zinc-800 px-4 py-1.5 flex items-center gap-2 overflow-x-auto text-[10px]">
          <span className="text-zinc-500 font-bold uppercase text-[9px]">ACTIVE FILTERS:</span>
          
          {activeSavedView !== 'ALL' && (
            <span className="inline-flex items-center gap-1 bg-blue-950 text-blue-300 border border-blue-800 px-2 py-0.5 rounded-sm">
              <span>View: {activeSavedView}</span>
              <button onClick={() => setActiveSavedView('ALL')} className="hover:text-white cursor-pointer">
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          )}

          {searchTerm && (
            <span className="inline-flex items-center gap-1 bg-zinc-800 text-zinc-300 border border-zinc-700 px-2 py-0.5 rounded-sm">
              <span>Query: "{searchTerm}"</span>
              <button onClick={() => setSearchTerm('')} className="hover:text-white cursor-pointer">
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          )}

          {intentFilter !== 'ALL' && (
            <span className="inline-flex items-center gap-1 bg-purple-950 text-purple-300 border border-purple-800 px-2 py-0.5 rounded-sm">
              <span>Intent: {intentFilter}</span>
              <button onClick={() => setIntentFilter('ALL')} className="hover:text-white cursor-pointer">
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          )}

          {priorityFilter !== 'ALL' && (
            <span className="inline-flex items-center gap-1 bg-amber-950 text-amber-300 border border-amber-800 px-2 py-0.5 rounded-sm">
              <span>Priority: {priorityFilter}</span>
              <button onClick={() => setPriorityFilter('ALL')} className="hover:text-white cursor-pointer">
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          )}

          <button
            onClick={clearAllFilters}
            className="text-[9px] text-zinc-400 hover:text-white underline decoration-dotted ml-2 cursor-pointer flex items-center gap-1"
          >
            <RotateCcw className="w-2.5 h-2.5" /> CLEAR ALL
          </button>
        </div>
      )}

      {/* ADVANCED FILTERING & BULK ACTION TOOLBAR */}
      <div className="bg-[#eef1f6] border-b border-zinc-300 px-3 py-1.5 flex items-center justify-between shrink-0 text-[10.5px]">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-zinc-600 uppercase text-[9.5px]">Intent:</span>
            <select
              value={intentFilter}
              onChange={(e) => {
                setIntentFilter(e.target.value);
                setPage(1);
              }}
              className="bg-white border border-zinc-300 rounded-[2px] px-2 py-0.5 text-zinc-800 font-sans cursor-pointer text-[10px]"
            >
              <option value="ALL">All Intents</option>
              <option value="PART_INSTALLATION">Part Installation</option>
              <option value="PART_REMOVAL">Part Removal</option>
              <option value="PART_REPLACEMENT">Part Replacement</option>
              <option value="TRIP_UPDATE">Trip Update</option>
              <option value="TRIP_CANCELLATION">Trip Cancellation</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-bold text-zinc-600 uppercase text-[9.5px]">Priority:</span>
            <select
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              className="bg-white border border-zinc-300 rounded-[2px] px-2 py-0.5 text-zinc-800 font-sans cursor-pointer text-[10px]"
            >
              <option value="ALL">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        {/* BULK ACTIONS BAR */}
        {selectedTicketIds.length > 0 && (
          <div className="flex items-center gap-2 bg-[#4D5D94] text-white px-3 py-1 rounded-[2px] shadow-xs">
            <span className="font-bold text-[10px]">{selectedTicketIds.length} SELECTED</span>
            <div className="relative">
              <button
                onClick={() => setBulkPriorityDropdownOpen(!bulkPriorityDropdownOpen)}
                className="px-2 py-0.5 bg-white text-[#4D5D94] font-bold rounded-[2px] text-[9.5px] hover:bg-zinc-100 cursor-pointer flex items-center gap-1"
              >
                <span>BULK SET PRIORITY</span>
                <ChevronDown className="w-3 h-3" />
              </button>
              {bulkPriorityDropdownOpen && (
                <div className="absolute right-0 mt-1 w-36 bg-white border border-zinc-300 rounded-[2px] shadow-xl p-1 z-50 text-[10px] text-zinc-800 space-y-0.5">
                  <div className="px-2 py-1 text-[9px] font-bold text-zinc-500 uppercase border-b border-zinc-200">
                    Set Priority To:
                  </div>
                  {(['Critical', 'High', 'Medium', 'Low'] as TicketPriority[]).map((p) => (
                    <button
                      key={p}
                      onClick={() => handleBulkPriorityUpdate(p)}
                      className="w-full text-left px-2 py-1 hover:bg-zinc-100 rounded-[2px] font-bold text-zinc-700 cursor-pointer"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={() => setSelectedTicketIds([])}
              className="text-blue-200 hover:text-white px-1 text-[9.5px] underline cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* 3. SPLIT WORKSPACE: DATABASE TABLE + INSPECTOR */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* MAIN DATABASE GRID */}
        <div ref={tableRef} className="flex-1 flex flex-col overflow-hidden bg-white">
          <div className="flex-1 overflow-auto">
            <table className="w-full text-left text-[11px] font-mono border-collapse whitespace-nowrap">
              <thead className="sticky top-0 bg-zinc-100/95 backdrop-blur-[2px] shadow-[0_1px_0_rgba(0,0,0,0.08)] z-10 text-[9px] text-zinc-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-2 pl-3 pr-2 w-1 border-r border-zinc-200 text-center">
                    <input
                      type="checkbox"
                      checked={paginatedData.length > 0 && paginatedData.every((d) => selectedTicketIds.includes(d.ticket.id))}
                      onChange={handleSelectAllCurrentPage}
                      className="w-3 h-3 accent-[#4D5D94] cursor-pointer"
                      title="Select all on page"
                    />
                  </th>
                  {isColVisible('id') && (
                    <th
                      onClick={() => handleSort('id')}
                      className="py-2 px-3 border-r border-zinc-200 cursor-pointer hover:bg-zinc-200/60 transition-colors select-none"
                    >
                      ID {renderSortIndicator('id')}
                    </th>
                  )}
                  {isColVisible('title') && (
                    <th
                      onClick={() => handleSort('title')}
                      className="py-2 px-3 border-r border-zinc-200 cursor-pointer hover:bg-zinc-200/60 transition-colors select-none"
                    >
                      REQUEST TITLE {renderSortIndicator('title')}
                    </th>
                  )}
                  {isColVisible('priority') && (
                    <th
                      onClick={() => handleSort('priority')}
                      className="py-2 px-3 border-r border-zinc-200 cursor-pointer hover:bg-zinc-200/60 transition-colors select-none text-center"
                    >
                      PRIORITY {renderSortIndicator('priority')}
                    </th>
                  )}
                  {isColVisible('intent') && (
                    <th
                      onClick={() => handleSort('intent')}
                      className="py-2 px-3 border-r border-zinc-200 cursor-pointer hover:bg-zinc-200/60 transition-colors select-none"
                    >
                      INTENT {renderSortIndicator('intent')}
                    </th>
                  )}
                  {isColVisible('confidence') && (
                    <th
                      onClick={() => handleSort('confidence')}
                      className="py-2 px-3 border-r border-zinc-200 text-right cursor-pointer hover:bg-zinc-200/60 transition-colors select-none"
                    >
                      CONFIDENCE {renderSortIndicator('confidence')}
                    </th>
                  )}
                  {isColVisible('entities') && <th className="py-2 px-3 border-r border-zinc-200">ENTITIES</th>}
                  {isColVisible('decision') && <th className="py-2 px-3 border-r border-zinc-200">DECISION</th>}
                  {isColVisible('action') && <th className="py-2 px-3 border-r border-zinc-200">ACTION</th>}
                  {isColVisible('status') && (
                    <th
                      onClick={() => handleSort('status')}
                      className="py-2 px-3 border-r border-zinc-200 cursor-pointer hover:bg-zinc-200/60 transition-colors select-none"
                    >
                      STATUS {renderSortIndicator('status')}
                    </th>
                  )}
                  {isColVisible('duration') && <th className="py-2 px-3 border-r border-zinc-200 text-right">LATENCY</th>}
                  <th className="py-2 px-3 text-center">ACTION</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-zinc-200 bg-white">
                {isLoading ? (
                  Array.from({ length: 10 }).map((_, idx) => (
                    <tr key={idx} className="skeleton-loading h-9 border-b border-zinc-100">
                      <td colSpan={12} className="py-2.5 px-4">
                        <div className="h-3 bg-zinc-200/70 rounded-xs w-full" />
                      </td>
                    </tr>
                  ))
                ) : paginatedData.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="py-16 text-center">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <div className="p-3 rounded-full bg-zinc-100 text-zinc-400">
                          <Database className="w-5 h-5" />
                        </div>
                        <div className="font-bold text-zinc-700 text-[12px]">
                          {ticketsData.length === 0 ? 'NO TICKETS LOADED IN WORKSPACE' : 'NO TICKETS MATCH CURRENT FILTERS'}
                        </div>
                        <div className="text-zinc-500 font-sans text-[11px] max-w-sm">
                          {ticketsData.length === 0
                            ? 'Sync tickets from your external BAM 3 API endpoint or explicitly load development seed fixtures.'
                            : 'Adjust or reset your active filters to view tickets.'}
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          {ticketsData.length === 0 && onSyncBamTickets && (
                            <button
                              onClick={onSyncBamTickets}
                              className="px-3 py-1 bg-[#4D5D94] hover:bg-[#3f4d7e] text-white rounded text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                            >
                              SYNC BAM 3 TICKETS
                            </button>
                          )}
                          {ticketsData.length === 0 && onLoadDevSeed && (
                            <button
                              onClick={onLoadDevSeed}
                              className="px-3 py-1 bg-white hover:bg-zinc-100 text-zinc-800 border border-zinc-300 rounded text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                            >
                              LOAD DEV SEED FIXTURES
                            </button>
                          )}
                          {hasActiveFilters && (
                            <button
                              onClick={clearAllFilters}
                              className="px-3 py-1 bg-zinc-800 text-white rounded text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                            >
                              RESET FILTERS
                            </button>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedData.map(({ ticket, processing, decision }) => {
                    const isSelected = selectedRowId === ticket.id;
                    const status = processing?.status || ticket.status || ProcessingStatus.COMPLETED;
                    const tripId =
                      decision?.entities?.tripId ||
                      (ticket.title.match(/\btrip\s*#?\s*(\d{4,6})\b/i)
                        ? ticket.title.match(/\btrip\s*#?\s*(\d{4,6})\b/i)![1]
                        : null);
                    const partCode =
                      decision?.entities?.partNumber ||
                      decision?.entities?.partCode ||
                      decision?.entities?.partName ||
                      (ticket.title.match(/\b([A-Z]{2,4}-\d{3,5})\b/i)
                        ? ticket.title.match(/\b([A-Z]{2,4}-\d{3,5})\b/i)![1].toUpperCase()
                        : null);
                    const isReview = status === ProcessingStatus.HUMAN_REVIEW;
                    const isAutoApproved = status === ProcessingStatus.AUTO_APPROVED || status === ProcessingStatus.COMPLETED;

                    const padClass =
                      density === 'comfortable'
                        ? 'py-2.5 px-3 text-[12px]'
                        : 'py-1.5 px-3 text-[11px]';

                    return (
                      <tr
                        key={ticket.id}
                        id={`ticket-row-${ticket.id}`}
                        data-selected={isSelected ? 'true' : 'false'}
                        tabIndex={isSelected ? 0 : -1}
                        aria-selected={isSelected}
                        onClick={() => {
                          setSelectedRowId(ticket.id);
                          setIsInspectorOpen(true);
                          onSelectEntity?.('TICKET', ticket.id, { ticket, processing, decision });
                        }}
                        className={`cursor-pointer transition-colors relative outline-none select-none ${
                          isSelected
                            ? 'bg-blue-100/90 text-zinc-950 font-semibold border-l-[4px] border-l-blue-600 ring-2 ring-blue-600 ring-inset shadow-xs z-10'
                            : 'hover:bg-zinc-100/70 border-l-[4px] border-l-transparent text-zinc-800'
                        }`}
                      >
                        {/* CHECKBOX AND ACCENT INDICATOR */}
                        <td className="py-1 pl-2 pr-2 border-r border-zinc-200 text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={selectedTicketIds.includes(ticket.id)}
                              onChange={(e) => handleToggleSelectTicket(ticket.id, e)}
                              className="w-3 h-3 accent-[#4D5D94] cursor-pointer"
                            />
                            {isSelected ? (
                              <span className="text-blue-600 font-bold text-[10px] leading-none animate-pulse">▶</span>
                            ) : (
                              <span
                                className={`inline-block w-1.5 h-3 rounded-xs ${
                                  status === ProcessingStatus.COMPLETED || status === ProcessingStatus.AUTO_APPROVED
                                    ? 'bg-emerald-500'
                                    : status === ProcessingStatus.HUMAN_REVIEW
                                    ? 'bg-amber-500'
                                    : status === ProcessingStatus.FAILED
                                    ? 'bg-rose-500'
                                    : 'bg-blue-500'
                                }`}
                              />
                            )}
                          </div>
                        </td>

                        {/* ID WITH QUICK COPY */}
                        {isColVisible('id') && (
                          <td className={`${padClass} border-r border-zinc-200 font-bold text-zinc-900 tabular-nums`}>
                            <div className="flex items-center gap-1.5">
                              <span>HD-{ticket.id}</span>
                              <CopyButton text={`HD-${ticket.id}`} iconOnly />
                            </div>
                          </td>
                        )}

                        {/* REQUEST TITLE */}
                        {isColVisible('title') && (
                          <td
                            className={`${padClass} border-r border-zinc-200 text-zinc-800 truncate max-w-[240px] font-sans font-medium`}
                            title={ticket.title}
                          >
                            {ticket.title}
                          </td>
                        )}

                        {/* PRIORITY */}
                        {isColVisible('priority') && (
                          <td className={`${padClass} border-r border-zinc-200 text-center`}>
                            {ticket.priority ? (
                              <span
                                className={`inline-block px-2 py-0.5 rounded-[2px] font-bold text-[9.5px] uppercase border ${
                                  ticket.priority === 'Critical'
                                    ? 'bg-rose-50 text-rose-800 border-rose-300'
                                    : ticket.priority === 'High'
                                    ? 'bg-orange-50 text-orange-800 border-orange-300'
                                    : ticket.priority === 'Medium'
                                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                                    : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                }`}
                              >
                                {ticket.priority}
                              </span>
                            ) : (
                              <span className="text-zinc-400 italic text-[10px]">Normal</span>
                            )}
                          </td>
                        )}

                        {/* INTENT */}
                        {isColVisible('intent') && (
                          <td className={`${padClass} border-r border-zinc-200 text-purple-900 font-semibold`}>
                            {processing?.intent || decision?.intent || 'Not identified'}
                          </td>
                        )}

                        {/* CONFIDENCE */}
                        {isColVisible('confidence') && (
                          <td
                            className={`${padClass} border-r border-zinc-200 text-right font-bold tabular-nums ${
                              decision?.confidence !== undefined && decision.confidence >= 0.9
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {decision?.confidence !== undefined
                              ? `${(decision.confidence * 100).toFixed(1)}%`
                              : '—'}
                          </td>
                        )}

                        {/* ENTITIES */}
                        {isColVisible('entities') && (
                          <td className={`${padClass} border-r border-zinc-200 text-zinc-700`}>
                            <div className="flex items-center gap-1">
                              {tripId ? (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectEntity?.('TRIP', tripId);
                                  }}
                                  className="font-bold text-blue-700 hover:underline cursor-pointer"
                                  title="Inspect Trip"
                                >
                                  TRIP-{tripId}
                                </button>
                              ) : (
                                <span className="text-zinc-400 italic text-[10px]">Trip not identified</span>
                              )}
                              <span className="text-zinc-400">/</span>
                              {partCode ? (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectEntity?.('PART', partCode);
                                  }}
                                  className="font-bold text-amber-700 hover:underline cursor-pointer"
                                  title="Inspect Part"
                                >
                                  {partCode}
                                </button>
                              ) : (
                                <span className="text-zinc-400 italic text-[10px]">Part not identified</span>
                              )}
                            </div>
                          </td>
                        )}

                        {/* DECISION */}
                        {isColVisible('decision') && (
                          <td className={`${padClass} border-r border-zinc-200`}>
                            <span
                              className={`px-1.5 py-0.5 rounded-xs font-bold text-[9.5px] border ${
                                isAutoApproved
                                  ? 'bg-teal-50 text-teal-800 border-teal-200'
                                  : isReview
                                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                                  : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                              }`}
                            >
                              {isAutoApproved ? 'AUTO APPROVED' : isReview ? 'REVIEW REQUIRED' : 'PROCESSING'}
                            </span>
                          </td>
                        )}

                        {/* ACTION */}
                        {isColVisible('action') && (
                          <td className={`${padClass} border-r border-zinc-200 font-bold`}>
                            {decision?.requestedAction ? (
                              <span className="text-blue-700">{decision.requestedAction}</span>
                            ) : (
                              <span className="text-zinc-400 italic font-normal text-[10px]">Not available</span>
                            )}
                          </td>
                        )}

                        {/* STATUS */}
                        {isColVisible('status') && (
                          <td className={`${padClass} border-r border-zinc-200`}>
                            <StatusBadge status={status} size="sm" />
                          </td>
                        )}

                        {/* LATENCY / DURATION */}
                        {isColVisible('duration') && (
                          <td className={`${padClass} border-r border-zinc-200 text-right tabular-nums text-zinc-500 font-medium`}>
                            {typeof processing?.durationMs === 'number'
                              ? `${(processing.durationMs / 1000).toFixed(2)}s`
                              : '—'}
                          </td>
                        )}

                        {/* ACTION BUTTON */}
                        <td className={`${padClass} text-center`}>
                          {status === ProcessingStatus.NEW ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onProcessTicket(ticket.id);
                                showToast(`Queued ticket HD-${ticket.id} for processing`, 'info');
                              }}
                              className="px-2 py-0.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xs text-[9.5px] font-bold shadow-xs cursor-pointer"
                            >
                              PROCESS
                            </button>
                          ) : (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRowId(ticket.id);
                                setIsInspectorOpen(true);
                                onSelectEntity?.('TICKET', ticket.id, { ticket, processing, decision });
                              }}
                              className={`px-2 py-0.5 rounded-xs text-[9px] font-bold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                                isSelected && isInspectorOpen
                                  ? 'bg-blue-600 text-white shadow-xs'
                                  : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border border-zinc-300'
                              }`}
                              title="Open Inspector (Enter)"
                            >
                              <Eye className="w-3 h-3" />
                              <span>INSPECT</span>
                              <kbd className="text-[8px] opacity-70">↵</kbd>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* STICKY TABLE PAGINATION FOOTER */}
          <div className="h-9 px-4 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between shrink-0 font-mono text-[10px] text-zinc-600">
            <div className="flex items-center gap-3">
              <span>
                Showing <strong className="text-zinc-900">{filteredAndSorted.length > 0 ? (page - 1) * pageSize + 1 : 0}</strong> to{' '}
                <strong className="text-zinc-900">
                  {Math.min(page * pageSize, filteredAndSorted.length)}
                </strong>{' '}
                of <strong className="text-zinc-900">{filteredAndSorted.length}</strong> entries
              </span>
              <span className="text-zinc-400 hidden sm:inline">|</span>
              <span className="text-zinc-500 text-[9px] hidden sm:inline">
                Navigation: <kbd className="bg-zinc-200 px-1 rounded">↑</kbd> <kbd className="bg-zinc-200 px-1 rounded">↓</kbd> or <kbd className="bg-zinc-200 px-1 rounded">J</kbd> <kbd className="bg-zinc-200 px-1 rounded">K</kbd> select row, <kbd className="bg-zinc-200 px-1 rounded">↵ Enter</kbd> open inspector, <kbd className="bg-zinc-200 px-1 rounded">Esc</kbd> close
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2 py-0.5 rounded border border-zinc-300 bg-white hover:bg-zinc-100 disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center gap-1 font-bold"
              >
                <ChevronLeft className="w-3 h-3" /> PREV
              </button>
              <span>
                Page <strong className="text-zinc-900">{page}</strong> of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2 py-0.5 rounded border border-zinc-300 bg-white hover:bg-zinc-100 disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center gap-1 font-bold"
              >
                NEXT <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        {/* EMBEDDED CONTEXT INVESTIGATION DRAWER */}
        {selectedData && isInspectorOpen && (
          <div className="w-[460px] bg-zinc-50 border-l border-zinc-300 flex flex-col shrink-0 overflow-hidden shadow-md">
            <div className="h-10 px-4 border-b border-zinc-200 bg-white flex items-center justify-between shrink-0 font-mono">
              <div className="flex items-center gap-2">
                <span className="font-bold text-zinc-900 text-[12px]">HD-{selectedData.ticket.id}</span>
                <CopyButton text={`HD-${selectedData.ticket.id}`} iconOnly />
                <StatusBadge status={selectedData.processing?.status || 'COMPLETED'} size="sm" />
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsExpandedModal(true)}
                  className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 text-white text-[9px] font-bold rounded-sm shadow-xs tracking-wider uppercase cursor-pointer"
                  title="Full Workspace Modal (Enter)"
                >
                  FULL WORKSPACE
                </button>
                <button
                  onClick={() => setIsInspectorOpen(false)}
                  className="p-1 hover:bg-zinc-200 text-zinc-500 rounded-sm transition-colors cursor-pointer"
                  title="Close Inspector (Esc)"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* ORIGINAL REQUEST */}
              <div className="bg-white border border-zinc-300 rounded-sm p-3 space-y-1 font-mono">
                <div className="flex items-center justify-between text-[9px] font-bold text-zinc-400 uppercase tracking-widest">
                  <div className="flex items-center gap-2">
                    <span>ORIGINAL REQUEST</span>
                    {selectedData.ticket.priority && (
                      <span
                        className={`px-1.5 py-0.2 rounded-xs font-bold text-[8.5px] uppercase border ${
                          selectedData.ticket.priority === 'Critical'
                            ? 'bg-rose-50 text-rose-800 border-rose-300'
                            : selectedData.ticket.priority === 'High'
                            ? 'bg-orange-50 text-orange-800 border-orange-300'
                            : selectedData.ticket.priority === 'Medium'
                            ? 'bg-amber-50 text-amber-800 border-amber-300'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        }`}
                      >
                        {selectedData.ticket.priority}
                      </span>
                    )}
                  </div>
                  <CopyButton text={selectedData.ticket.title} label="COPY" />
                </div>
                <div className="font-bold text-zinc-900 text-[12px]">{selectedData.ticket.title}</div>
                <div className="text-zinc-600 text-[11px] font-sans pt-1">
                  {selectedData.ticket.description}
                </div>
              </div>

              {/* SIGNATURE 1: 9-STAGE DECISION PATH */}
              <DecisionPath
                ticketTitle={selectedData.ticket.title}
                intent={selectedData.decision?.intent || selectedData.processing?.intent}
                confidence={selectedData.decision?.confidence}
                tripId={selectedData.decision?.entities?.tripId || null}
                partCode={
                  selectedData.decision?.entities?.partNumber ||
                  selectedData.decision?.entities?.partCode ||
                  selectedData.decision?.entities?.partName ||
                  null
                }
                policyName={
                  selectedData.processing?.automationRuleId
                    ? `POL-00${selectedData.processing.automationRuleId}`
                    : undefined
                }
                decisionStatus={
                  selectedData.processing?.status === ProcessingStatus.HUMAN_REVIEW
                    ? 'HUMAN_REVIEW'
                    : selectedData.processing?.status === ProcessingStatus.AUTO_APPROVED
                    ? 'AUTO_APPROVED'
                    : undefined
                }
                requestedAction={selectedData.decision?.requestedAction}
                ticketId={selectedData.ticket.id}
                onSelectEntity={onSelectEntity}
              />

              {/* SIGNATURE 2: EXECUTION TRACE */}
              <ExecutionTrace
                ticketId={selectedData.ticket.id}
                totalDuration={
                  selectedData.processing?.durationMs
                    ? `${(selectedData.processing.durationMs / 1000).toFixed(2)}s`
                    : undefined
                }
              />
            </div>
          </div>
        )}
      </div>

      {/* FULL DECISION INVESTIGATION MODAL */}
      {isExpandedModal && selectedData && (
        <div className="fixed inset-0 z-[60] bg-[#e5e5e5] flex flex-col">
          <TicketDetailModal
            details={{
              ticket: selectedData.ticket,
              processing: selectedData.processing,
              decision: selectedData.decision,
              logs: auditLogs.filter((l) => l.ticketId === selectedData.ticket.id),
            }}
            onClose={() => setIsExpandedModal(false)}
            onSelectEntity={onSelectEntity}
          />
        </div>
      )}
    </div>
  );
};
