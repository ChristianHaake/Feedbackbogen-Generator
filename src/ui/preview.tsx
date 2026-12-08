import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type ReactNode,
} from 'react';

import './preview-order.css';

import { renderView } from './react-view';

import { strings } from '@/strings';
import {
  categoryHeadingText,
  weightedScoreSummary,
} from '@/export/export-utils';
import { criterionWidthPercent, sanitizeNumericScaleSettings, scaleDisplay, scaleOptionLabels } from '@/scale-utils';
import type {
  DocumentTitleConfig,
  ExportRow,
  FooterFields,
  HeaderData,
  NumericScaleSettings,
  PrintMode,
  Scale,
  SelectedItemRef,
} from '@/types';

export function documentTitleText(config: DocumentTitleConfig) {
  if (config.mode === 'custom')
    return config.custom.trim() || strings.kopfdaten.titleFeedbackbogen;
  return config.mode === 'feedbackbogen'
    ? strings.kopfdaten.titleFeedbackbogen
    : strings.kopfdaten.titleBewertungsbogen;
}

type Remove = (categoryId: string, itemId: string) => void;

type Move = (categoryId: string, itemId: string, destinationId: string, destinationCategoryId?: string) => void;
type RowActions = (index: number) => ReactNode;

export type SheetBlock = {
  id: string;
  title: string;
  items: { id: string; label: string }[];
  product: boolean;
  group?: string;
  scaleId?: string;
  numericSettings?: NumericScaleSettings;
  weight?: number;
};

export type SheetBlockSettings = { scaleId: string; weight: number | null; numericSettings?: NumericScaleSettings };
export type InsertSheetBlock = (categoryId: string, itemIds: string[], beforeCategoryId: string | null, product: boolean, settings: SheetBlockSettings) => void;
export type CreateSheetArea = (title: string, item: string, beforeCategoryId: string | null, settings: SheetBlockSettings) => void;

function InlineText({ value, onSave, className = '' }: { value: string; onSave?: (value: string) => void; className?: string }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (editing) input.current?.focus(); }, [editing]);
  const finish = (save: boolean) => {
    setEditing(false);
    if (save && draft.trim() && draft.trim() !== value) onSave?.(draft.trim());
    else setDraft(value);
  };
  if (!onSave) return <span className={className}>{value}</span>;
  return <span className={'sheet-inline-text ' + className}>
    {editing ? <><span className="sheet-inline-print">{value}</span><input ref={input} type="text" value={draft} maxLength={500} aria-label={strings.labels.editBlock} onChange={event => setDraft(event.target.value)} onBlur={() => finish(true)} onKeyDown={event => {
      if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); }
      if (event.key === 'Escape') { event.preventDefault(); finish(false); }
    }} /></> : <button type="button" className="sheet-inline-edit" onClick={() => { setDraft(value); setEditing(true); }} title={strings.labels.editBlock}>{value}</button>}
  </span>;
}

function SheetBuilder({ blocks, selected, scales, defaultScaleId, beforeCategoryId, insert, createArea }: {
  blocks: SheetBlock[];
  selected: SelectedItemRef[];
  scales: Scale[];
  defaultScaleId: string;
  beforeCategoryId: string | null;
  insert: InsertSheetBlock;
  createArea?: CreateSheetArea;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [block, setBlock] = useState<SheetBlock | null>(null);
  const [kind, setKind] = useState<'choose' | 'area' | 'product'>('choose');
  const [query, setQuery] = useState('');
  const [productGroup, setProductGroup] = useState<string | null>(null);
  const [draft, setDraft] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [areaTitle, setAreaTitle] = useState('');
  const [firstItem, setFirstItem] = useState('');
  const [scaleId, setScaleId] = useState(defaultScaleId);
  const [weight, setWeight] = useState('');
  const [rangeMin, setRangeMin] = useState('');
  const [rangeMax, setRangeMax] = useState('');
  useLayoutEffect(() => {
    if (!dialog.current?.open) return;
    dialog.current.scrollTop = 0;
    const configuration = dialog.current.querySelector<HTMLElement>('.a4-product-configuration');
    if (configuration) configuration.scrollTop = 0;
    const areaItems = dialog.current.querySelector<HTMLElement>('.a4-area-items');
    if (areaItems) areaItems.scrollTop = 0;
    const areaSettings = dialog.current.querySelector<HTMLElement>('.a4-area-configuration');
    if (areaSettings) areaSettings.scrollTop = 0;
  }, [block, kind]);
  const open = () => {
    setKind('choose');
    setBlock(null);
    setDraft([]);
    setCreating(false);
    setAreaTitle('');
    setFirstItem('');
    setQuery('');
    setProductGroup(null);
    setScaleId(defaultScaleId);
    setWeight('');
    const scale = scales.find(value => value.id === defaultScaleId);
    setRangeMin(scale?.kind === 'numeric' ? String(scale.defaultMin) : '');
    setRangeMax(scale?.kind === 'numeric' ? String(scale.defaultMax) : '');
    trigger.current = document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();
  const choices = blocks.filter(candidate => candidate.product === (kind === 'product'));
  const shown = choices.filter(candidate => (candidate.title + ' ' + candidate.items.map(item => item.label).join(' ')).toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const productGroups = [...new Set(choices.map(candidate => candidate.group).filter((group): group is string => Boolean(group)))];
  const visibleProducts = query.trim() || !productGroup ? shown : shown.filter(candidate => candidate.group === productGroup);
  const choose = (candidate: SheetBlock) => {
    setBlock(candidate);
    setDraft(selected.filter(value => value.categoryId === candidate.id).map(value => value.itemId));
    setScaleId(candidate.scaleId ?? defaultScaleId);
    setWeight(candidate.weight == null ? '' : String(candidate.weight));
    const scale = scales.find(value => value.id === (candidate.scaleId ?? defaultScaleId));
    const bounds = scale?.kind === 'numeric' ? sanitizeNumericScaleSettings(scale, candidate.numericSettings) : undefined;
    setRangeMin(bounds ? String(bounds.min) : '');
    setRangeMax(bounds ? String(bounds.max) : '');
    setQuery('');
    if (candidate.product) setProductGroup(candidate.group ?? null);
  };
  const finish = (keepOpen: boolean) => {
    const chosenScale = scales.find(value => value.id === scaleId);
    const settings: SheetBlockSettings = {
      scaleId,
      weight: weight.trim() ? Math.max(0, Math.min(100, Number(weight))) : null,
      numericSettings: chosenScale?.kind === 'numeric' && !chosenScale.fixedRange
        ? sanitizeNumericScaleSettings(chosenScale, {
          min: rangeMin.trim() ? Number(rangeMin) : undefined,
          max: rangeMax.trim() ? Number(rangeMax) : undefined,
        })
        : undefined,
    };
    if (creating) {
      if (!areaTitle.trim() || !firstItem.trim()) {
        if (!keepOpen) close();
        return;
      }
      if (!keepOpen) close();
      createArea?.(areaTitle.trim(), firstItem.trim(), beforeCategoryId, settings);
    } else if (block && draft.length > 0) {
      if (!keepOpen) close();
      insert(block.id, draft, beforeCategoryId, block.product, settings);
    } else if (!keepOpen) {
      close();
    }
    if (keepOpen) {
      setBlock(null);
      setDraft([]);
      setCreating(false);
      setAreaTitle('');
      setFirstItem('');
      setQuery('');
      setProductGroup(null);
    }
  };
  const chosenScale = scales.find(value => value.id === scaleId);
  const configuration = (block || creating) && <>
    <div className="a4-block-settings">
      <label className="small-label" htmlFor={'block-scale-' + (beforeCategoryId ?? 'end')}>{strings.labels.blockScale}</label>
      <select id={'block-scale-' + (beforeCategoryId ?? 'end')} value={scaleId} onChange={event => {
        const next = scales.find(value => value.id === event.currentTarget.value);
        setScaleId(event.currentTarget.value);
        setRangeMin(next?.kind === 'numeric' ? String(next.defaultMin) : '');
        setRangeMax(next?.kind === 'numeric' ? String(next.defaultMax) : '');
      }}>
        {scales.map(value => <option key={value.id} value={value.id}>{scaleDisplay(value)}</option>)}
      </select>
      {chosenScale?.kind === 'numeric' && (chosenScale.fixedRange
        ? <p className="scale-hint">{chosenScale.defaultMin}–{chosenScale.defaultMax}</p>
        : <div className="numeric-scale-range">
          <label className="small-label">{strings.labels.scaleMin}<input type="number" min={chosenScale.minLimit} max={chosenScale.maxLimit} value={rangeMin} onChange={event => setRangeMin(event.currentTarget.value)} /></label>
          <label className="small-label">{strings.labels.scaleMax}<input type="number" min={chosenScale.minLimit} max={chosenScale.maxLimit} value={rangeMax} onChange={event => setRangeMax(event.currentTarget.value)} /></label>
        </div>)}
      <label className="small-label" htmlFor={'block-weight-' + (beforeCategoryId ?? 'end')}>{strings.labels.blockWeight} (%)</label>
      <input id={'block-weight-' + (beforeCategoryId ?? 'end')} type="number" min="0" max="100" value={weight} onChange={event => setWeight(event.currentTarget.value)} />
    </div>
  </>;
  return <div className="a4-sheet-builder">
    <button type="button" className="a4-add-block" onClick={open}>{strings.labels.addBlock}</button>
    <dialog ref={dialog} className={'a4-block-dialog' + (kind === 'product' ? ' a4-product-dialog' : kind === 'area' ? ' a4-area-dialog' : '')} aria-label={kind === 'choose' ? strings.labels.chooseBlockType : creating ? strings.labels.addCategory : block ? block.title : kind === 'product' ? strings.labels.productPickerTitle : strings.labels.ratingAreaPickerTitle} onClose={() => { setBlock(null); setCreating(false); trigger.current?.focus(); }}>
      <div className="a4-block-dialog-head">
        <h2>{kind === 'choose' ? strings.labels.chooseBlockType : creating ? strings.labels.addCategory : block ? block.title : kind === 'product' ? strings.labels.productPickerTitle : strings.labels.ratingAreaPickerTitle}</h2>
        <button type="button" onClick={close} aria-label={strings.labels.close}>×</button>
      </div>
      <div className="a4-block-dialog-content">
      {kind === 'choose' ? <div className="a4-block-type-choices">
        <button type="button" className="a4-block-choice" onClick={() => setKind('area')}>{strings.labels.addRatingArea}</button>
        <button type="button" className="a4-block-choice" onClick={() => setKind('product')}>{strings.labels.addProduct}</button>
      </div> : creating ? <><div className="a4-new-area">
        <label htmlFor={'new-area-title-' + (beforeCategoryId ?? 'end')}>{strings.labels.addCategory}</label>
        <input id={'new-area-title-' + (beforeCategoryId ?? 'end')} type="text" value={areaTitle} maxLength={200} onChange={event => setAreaTitle(event.target.value)} />
        <label htmlFor={'new-area-item-' + (beforeCategoryId ?? 'end')}>{strings.labels.addCustomItem}</label>
        <input id={'new-area-item-' + (beforeCategoryId ?? 'end')} type="text" value={firstItem} maxLength={500} onChange={event => setFirstItem(event.target.value)} />
      </div>{configuration}</> : block && kind === 'product' ? <>
        <label className="small-label" htmlFor="sheet-product-search">{strings.labels.productFormatSearch}</label>
        <input id="sheet-product-search" className="criteria-search" type="search" value={query} placeholder={strings.labels.productFormatSearchPlaceholder} onChange={event => setQuery(event.target.value)} />
        <div className="a4-product-picker a4-product-picker--selected">
          <nav className="a4-product-groups" aria-label={strings.columns.productFormats}>
            <button type="button" className="a4-product-group-choice" aria-pressed={productGroup === null} onClick={() => setProductGroup(null)}>{strings.labels.allProductFormats}</button>
            {productGroups.map(group => <button key={group} type="button" className="a4-product-group-choice" aria-pressed={productGroup === group} onClick={() => setProductGroup(group)}>{group}</button>)}
          </nav>
          <label className="a4-product-group-select">{strings.columns.productFormats}
            <select value={productGroup ?? ''} onChange={event => setProductGroup(event.target.value || null)}>
              <option value="">{strings.labels.allProductFormats}</option>
              {productGroups.map(group => <option key={group} value={group}>{group}</option>)}
            </select>
          </label>
          <div className="a4-product-results">
            {visibleProducts.map(candidate => <button key={candidate.id} type="button" className="a4-block-choice" aria-pressed={candidate.id === block.id} onClick={() => choose(candidate)}>{candidate.title}</button>)}
            {visibleProducts.length === 0 && <p>{strings.labels.productFormatSearchEmpty}</p>}
          </div>
          <div className="a4-product-configuration">
            <h3>{block.title}</h3>
            <div className="a4-block-options">
              {block.items.map(item => <label key={item.id} className="a4-block-item">
                <input type="checkbox" checked={draft.includes(item.id)} onChange={event => setDraft(current => event.target.checked ? [...current, item.id] : current.filter(id => id !== item.id))} />
                <span>{item.label}</span>
              </label>)}
            </div>
            {configuration}
          </div>
        </div>
      </> : kind === 'area' ? <>
        <button type="button" className="a4-block-back" onClick={() => { setBlock(null); setKind('choose'); }}>{'← ' + strings.labels.chooseBlockType}</button>
        <label className="small-label" htmlFor={'sheet-search-' + (beforeCategoryId ?? 'end')}>{strings.labels.searchCriteria}</label>
        <input id={'sheet-search-' + (beforeCategoryId ?? 'end')} className="criteria-search" type="search" value={query} placeholder={strings.labels.searchPlaceholder} onChange={event => setQuery(event.target.value)} />
        <div className="a4-area-picker">
          <nav className="a4-area-categories" aria-label={strings.labels.ratingAreaPickerTitle}>
            {shown.map(candidate => <button key={candidate.id} type="button" className="a4-block-choice" aria-pressed={candidate.id === block?.id} onClick={() => choose(candidate)}>{candidate.title}</button>)}
            {shown.length === 0 && <p>{strings.labels.searchEmpty}</p>}
            {createArea && <button type="button" className="a4-create-area" onClick={() => setCreating(true)}>{strings.labels.addCategory}</button>}
          </nav>
          <div className="a4-area-items">
            {block && <><h3>{block.title}</h3><div className="a4-block-options">
              {block.items.map(item => <label key={item.id} className="a4-block-item">
                <input type="checkbox" checked={draft.includes(item.id)} onChange={event => setDraft(current => event.target.checked ? [...current, item.id] : current.filter(id => id !== item.id))} />
                <span>{item.label}</span>
              </label>)}
            </div></>}
          </div>
          <div className="a4-area-configuration">{block && configuration}</div>
        </div>
      </> : <>
        <button type="button" className="a4-block-back" onClick={() => setKind('choose')}>← {strings.labels.chooseBlockType}</button>
        <label className="small-label" htmlFor={'sheet-search-' + (beforeCategoryId ?? 'end')}>{kind === 'product' ? strings.labels.productFormatSearch : strings.labels.searchCriteria}</label>
        <input id={'sheet-search-' + (beforeCategoryId ?? 'end')} className="criteria-search" type="search" value={query} placeholder={kind === 'product' ? strings.labels.productFormatSearchPlaceholder : strings.labels.searchPlaceholder} onChange={event => { setQuery(event.target.value); if (kind === 'product') setProductGroup(null); }} />
        {kind === 'product' ? <div className="a4-product-picker">
          <nav className="a4-product-groups" aria-label={strings.columns.productFormats}>
            <button type="button" className="a4-product-group-choice" aria-pressed={productGroup === null} onClick={() => { setProductGroup(null); setQuery(''); }}>{strings.labels.allProductFormats}</button>
            {productGroups.map(group => <button key={group} type="button" className="a4-product-group-choice" aria-pressed={productGroup === group} onClick={() => { setProductGroup(group); setQuery(''); }}>{group}</button>)}
          </nav>
          <label className="a4-product-group-select">{strings.columns.productFormats}
            <select value={productGroup ?? ''} onChange={event => { setProductGroup(event.target.value || null); setQuery(''); }}>
              <option value="">{strings.labels.allProductFormats}</option>
              {productGroups.map(group => <option key={group} value={group}>{group}</option>)}
            </select>
          </label>
          <div className="a4-product-results">
            {productGroups.map(group => {
              const matches = visibleProducts.filter(candidate => candidate.group === group);
              return matches.length ? <section key={group} className="a4-product-result-group">
                <h3 className="a4-block-group">{group}</h3>
                <div className="a4-product-choice-grid">{matches.map(candidate => <button key={candidate.id} type="button" className="a4-block-choice" onClick={() => choose(candidate)}>{candidate.title}</button>)}</div>
              </section> : null;
            })}
            {visibleProducts.filter(candidate => !candidate.group).map(candidate => <button key={candidate.id} type="button" className="a4-block-choice" onClick={() => choose(candidate)}>{candidate.title}</button>)}
            {visibleProducts.length === 0 && <p>{strings.labels.productFormatSearchEmpty}</p>}
          </div>
        </div> : <div className="a4-block-options">
          {shown.map(candidate => <button key={candidate.id} type="button" className="a4-block-choice" onClick={() => choose(candidate)}>{candidate.title}</button>)}
          {shown.length === 0 && <p>{strings.labels.searchEmpty}</p>}
        </div>}
      </>}
      </div>
      {kind !== 'choose' && <div className="a4-block-dialog-actions">
        <button type="button" className="btn a4-block-add" disabled={creating ? !areaTitle.trim() || !firstItem.trim() : !block || draft.length === 0} onClick={() => finish(true)}>{strings.labels.addSelection}</button>
        <button type="button" className="btn btn-primary a4-block-done" disabled={creating && (!areaTitle.trim() || !firstItem.trim())} onClick={() => finish(false)}>{strings.labels.productFormatDone}</button>
      </div>}
    </dialog>
  </div>;
}

function RowControls({
  rows,
  allRows,
  index,
  move,
  remove,
  startDrag,
  endDrag,
}: {
  rows: ExportRow[];
  allRows: ExportRow[];
  index: number;
  move?: Move;
  remove?: Remove;
  startDrag: (event: DragEvent<HTMLButtonElement>, row: ExportRow) => void;
  endDrag: () => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !controls.current?.contains(event.target)
      )
        setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);
  const row = rows[index];
  const removeLabel = strings.labels.removeFromPreview(row.item);
  const handleLabel = strings.labels.dragCriterion(row.item);
  const globalIndex = allRows.findIndex(candidate => candidate.categoryId === row.categoryId && candidate.itemId === row.itemId);
  const moveBy = (offset: number) => {
    const target = allRows[globalIndex + offset];
    if (!target || !move) return;
    setOpen(false);
    if (target.categoryId === row.categoryId) move(row.categoryId, row.itemId, target.itemId);
    else move(row.categoryId, row.itemId, offset < 0 ? '' : target.itemId, target.categoryId);
  };

  if (!move || allRows.length < 2) {
    if (!remove) return null;
    return (
      <button
        type="button"
        className="a4-item-remove"
        aria-label={removeLabel}
        title={removeLabel}
        onClick={() => remove(row.categoryId, row.itemId)}
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
          <use href="/icons.svg#icon-trash" />
        </svg>
      </button>
    );
  }
  return (
    <div
      className="preview-row-controls"
      ref={controls}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="preview-order-handle"
        data-order-category={row.categoryId}
        data-order-item={row.itemId}
        aria-label={handleLabel}
        title={handleLabel}
        aria-expanded={open}
        aria-keyshortcuts="ArrowUp ArrowDown"
        draggable
        onClick={() => setOpen(!open)}
        onDragStart={(event) => {
          setOpen(false);
          startDrag(event, row);
        }}
        onDragEnd={endDrag}
        onKeyDown={(event) => {
          if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault();
            moveBy(event.key === 'ArrowUp' ? -1 : 1);
          }
        }}
      >
        <svg
          aria-hidden="true"
          width="14"
          height="20"
          viewBox="0 0 14 20"
          fill="currentColor"
        >
          <circle cx="4" cy="4" r="1.5" />
          <circle cx="10" cy="4" r="1.5" />
          <circle cx="4" cy="10" r="1.5" />
          <circle cx="10" cy="10" r="1.5" />
          <circle cx="4" cy="16" r="1.5" />
          <circle cx="10" cy="16" r="1.5" />
        </svg>
      </button>
      {open && (
        <div
          className="preview-order-actions"
          role="group"
          aria-label={handleLabel}
        >
          <button
            type="button"
            disabled={globalIndex === 0}
            aria-label={strings.labels.moveCriterionUp}
            title={strings.labels.moveCriterionUp}
            onClick={() => moveBy(-1)}
          >
            ↑
          </button>
          <button
            type="button"
            disabled={globalIndex === allRows.length - 1}
            aria-label={strings.labels.moveCriterionDown}
            title={strings.labels.moveCriterionDown}
            onClick={() => moveBy(1)}
          >
            ↓
          </button>
          {remove && (
            <button
              type="button"
              aria-label={removeLabel}
              title={removeLabel}
              onClick={() => remove(row.categoryId, row.itemId)}
            >
              <svg
                aria-hidden="true"
                width="16"
                height="16"
                viewBox="0 0 24 24"
              >
                <use href="/icons.svg#icon-trash" />
              </svg>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ScaleTable({
  rows,
  scale,
  rowActions,
  renameItem,
}: {
  rows: ExportRow[];
  scale: Scale;
  rowActions: RowActions;
  renameItem?: (categoryId: string, itemId: string, value: string) => void;
}) {
  const numeric = scale.kind === 'numeric';
  const options = scaleOptionLabels(scale);
  const gradePoints = numeric && scale.fixedRange;
  const criterionWidth = criterionWidthPercent(scale);
  return (
    <table
      style={{ '--a4-option-count': options.length } as CSSProperties}
      className={[
        'a4-scale-table',
        numeric && 'a4-scale-table-numeric',
        gradePoints && 'a4-grade-points',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <colgroup>
        <col
          className="a4-scale-col-criterion"
          style={{ width: criterionWidth + '%' }}
        />
        {options.map((_, i) => (
          <col
            key={i}
            className="a4-scale-col-option"
            style={{ width: (100 - criterionWidth) / options.length + '%' }}
          />
        ))}
      </colgroup>
      <thead>
        <tr>
          <th className="a4-scale-criterion-head" scope="col" />
          {options.map((label, i) => (
            <th
              key={i}
              className="a4-scale-option-head a4-scale-opt-text"
              scope="col"
            >
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr
            key={row.itemId}
            className="a4-item a4-scale-row a4-item-removable"
            data-preview-item={row.itemId}
          >
            <td className="a4-scale-criterion-cell">
              <div className="a4-item-label">
                <span className="a4-item-number">{row.number}.</span>
                <InlineText className="a4-item-text" value={row.item} onSave={renameItem ? value => renameItem(row.categoryId, row.itemId, value) : undefined} />
              </div>
              {rowActions(index)}
            </td>
            {options.map((_, i) => (
              <td key={i} className="a4-scale-cell">
                <span className="a4-cbox">☐</span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Criteria({
  rows,
  mode,
  rowActions,
  renameItem,
}: {
  rows: ExportRow[];
  mode: PrintMode;
  rowActions: RowActions;
  renameItem?: (categoryId: string, itemId: string, value: string) => void;
}) {
  const { scale } = rows[0];
  const checklist = mode === 'checklist';
  if (!checklist && scale)
    return <ScaleTable rows={rows} scale={scale} rowActions={rowActions} renameItem={renameItem} />;
  return (
    <ol className="a4-items">
      {rows.map((row, index) => (
        <li
          key={row.itemId}
          data-preview-item={row.itemId}
          className={[
            'a4-item',
            checklist && 'a4-item-checklist',
            'a4-item-removable',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {checklist && <span className="a4-cbox">☐</span>}
          <span className="a4-item-label">
            <InlineText className="a4-item-text" value={row.item} onSave={renameItem ? value => renameItem(row.categoryId, row.itemId, value) : undefined} />
          </span>
          {!checklist && <div className="a4-scale-line" />}
          {rowActions(index)}
        </li>
      ))}
    </ol>
  );
}

function CategorySection({
  rows,
  allRows,
  mode,
  categoryIds,
  categoryIndex,
  moveBlock,
  move,
  remove,
  editBlock,
  renameBlock,
  renameItem,
}: {
  rows: ExportRow[];
  allRows: ExportRow[];
  mode: PrintMode;
  categoryIds: string[];
  categoryIndex: number;
  moveBlock?: (from: string, to: string) => void;
  move?: Move;
  remove?: Remove;
  editBlock?: (categoryId: string) => void;
  renameBlock?: (categoryId: string, value: string) => void;
  renameItem?: (categoryId: string, itemId: string, value: string) => void;
}) {
  const dragged = useRef<string | null>(null);
  const highlighted = useRef<HTMLElement | null>(null);
  const highlight = (next: HTMLElement | null) => {
    if (next === highlighted.current) return;
    highlighted.current?.classList.remove('preview-drop-target');
    next?.classList.add('preview-drop-target');
    highlighted.current = next;
  };
  const endDrag = () => {
    dragged.current = null;
    highlight(null);
  };
  const targetRow = (event: DragEvent<HTMLElement>) => {
    const row =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>('[data-preview-item]')
        : null;
    return row && row.dataset.previewItem !== dragged.current ? row : null;
  };
  return (
    <section
      className="a4-cat-section"
      data-preview-category={rows[0].categoryId}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes('application/x-feedback-preview-category')) {
          event.preventDefault();
          event.currentTarget.classList.add('preview-drop-target');
          return;
        }
        if (!event.dataTransfer.types.includes('application/x-feedback-preview-item')) return;
        const target = targetRow(event);
        highlight(target);
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
      }}
      onDragLeave={(event) => {
        if (
          !(event.relatedTarget instanceof Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          event.currentTarget.classList.remove('preview-drop-target');
          highlight(null);
        }
      }}
      onDrop={(event) => {
        event.currentTarget.classList.remove('preview-drop-target');
        const sourceCategory = event.dataTransfer.getData('application/x-feedback-preview-category');
        if (sourceCategory) {
          event.preventDefault();
          if (sourceCategory !== rows[0].categoryId) moveBlock?.(sourceCategory, rows[0].categoryId);
          return;
        }
        const payload = event.dataTransfer.getData('application/x-feedback-preview-item');
        const to = targetRow(event)?.dataset.previewItem ?? '';
        endDrag();
        if (!payload || !move) return;
        let source: { categoryId?: string; itemId?: string };
        try { source = JSON.parse(payload); } catch { return; }
        if (typeof source.categoryId !== 'string' || typeof source.itemId !== 'string') return;
        if (!allRows.some(row => row.categoryId === source.categoryId && row.itemId === source.itemId)) return;
        event.preventDefault();
        if (source.categoryId !== rows[0].categoryId)
          move(source.categoryId, source.itemId, to, rows[0].categoryId);
        else if (to && to !== source.itemId) move(source.categoryId, source.itemId, to);
      }}
    >
      {moveBlock && categoryIds.length > 1 && <button
        type="button"
        className="preview-category-handle"
        data-order-category={rows[0].categoryId}
        draggable
        aria-label={strings.labels.dragCategory(rows[0].category)}
        title={strings.labels.dragCategory(rows[0].category)}
        aria-keyshortcuts="ArrowUp ArrowDown"
        onDragStart={event => { event.dataTransfer.setData('application/x-feedback-preview-category', rows[0].categoryId); event.dataTransfer.effectAllowed = 'move'; }}
        onKeyDown={event => {
          const offset = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
          if (!offset) return;
          event.preventDefault();
          const target = categoryIds[categoryIndex + offset];
          if (target) moveBlock(rows[0].categoryId, target);
        }}
      >⋮⋮</button>}
      <h2 className="a4-cat-heading">
        <InlineText value={rows[0].category} onSave={renameBlock ? value => renameBlock(rows[0].categoryId, value) : undefined} />
        <span className="a4-cat-meta">{categoryHeadingText(rows[0].category, rows[0].weight, mode === 'full' ? rows[0].scale : null).slice(rows[0].category.length)}</span>
        {editBlock && <button type="button" className="a4-edit-block" onClick={event => { event.currentTarget.focus({ preventScroll: true }); editBlock(rows[0].categoryId); }} aria-label={strings.labels.editBlock + ': ' + rows[0].category} title={strings.labels.editBlock}>{strings.labels.mobileEdit}</button>}
      </h2>
      <Criteria
        rows={rows}
        mode={mode}
        rowActions={(index) => (
          <RowControls
            rows={rows}
            allRows={allRows}
            index={index}
            move={move}
            remove={remove}
            endDrag={endDrag}
            startDrag={(event, row) => {
              dragged.current = row.itemId;
              event.dataTransfer.setData(
                'application/x-feedback-preview-item',
                JSON.stringify({ categoryId: row.categoryId, itemId: row.itemId })
              );
              event.dataTransfer.effectAllowed = 'move';
            }}
          />
        )}
        renameItem={renameItem}
      />
    </section>
  );
}

export function renderPreview(
  container: HTMLElement,
  rows: ExportRow[],
  title: DocumentTitleConfig,
  header: HeaderData,
  footer: FooterFields,
  mode: PrintMode,
  remove?: Remove,
  move?: Move,
  blocks?: SheetBlock[],
  selected?: SelectedItemRef[],
  scales?: Scale[],
  defaultScaleId?: string,
  insert?: InsertSheetBlock,
  createArea?: CreateSheetArea,
  editBlock?: (categoryId: string) => void,
  editDocument?: () => void,
  renameBlock?: (categoryId: string, value: string) => void,
  renameItem?: (categoryId: string, itemId: string, value: string) => void,
  renameDocument?: (value: string) => void
  ,moveBlock?: (from: string, to: string) => void
) {
  const groups = new Map<string, ExportRow[]>();
  for (const row of rows) {
    const group = groups.get(row.categoryId);
    if (group) group.push(row);
    else groups.set(row.categoryId, [row]);
  }
  const summary = weightedScoreSummary(rows);
  return renderView(
    container,
    <>
      <h1 className="a4-title"><InlineText value={documentTitleText(title)} onSave={renameDocument} />{editDocument && <button type="button" className="a4-edit-document" onClick={event => { event.currentTarget.focus({ preventScroll: true }); editDocument(); }} aria-label={strings.labels.editBlock + ': ' + documentTitleText(title)} title={strings.labels.editBlock}>{strings.labels.mobileEdit}</button>}</h1>
      <div className="a4-header-fields">
        {header.fields.map((field) => (
          <div className="a4-hf-row" key={field.id}>
            <span className="a4-hf-label">
              {field.label.trim() || strings.kopfdaten.fallbackField}:
            </span>
            <span className="a4-hf-value">{field.value}</span>
          </div>
        ))}
        {editDocument && <button type="button" className="a4-edit-header a4-edit-side" onClick={event => { event.currentTarget.focus({ preventScroll: true }); editDocument(); }}>{strings.labels.editHeader}</button>}
      </div>
      {rows.length === 0 && <p className="a4-empty">{strings.labels.previewEmpty}</p>}
      <div className="a4-body">
        {Array.from(groups, ([id, items], index) => <Fragment key={id}>
          <CategorySection rows={items} allRows={rows} mode={mode} categoryIds={Array.from(groups.keys())} categoryIndex={index} moveBlock={moveBlock} move={move} remove={remove} editBlock={editBlock} renameBlock={renameBlock} renameItem={renameItem} />
        </Fragment>)}
        {blocks && selected && scales && defaultScaleId && insert && <SheetBuilder blocks={blocks} selected={selected} scales={scales} defaultScaleId={defaultScaleId} beforeCategoryId={null} insert={insert} createArea={createArea} />}
      </div>
      {summary && (
        <section className="a4-score-summary">
          <h2 className="a4-score-title">{strings.labels.scoreSummaryTitle}</h2>
          <ul className="a4-score-list">
            {summary.groups.map((g, i) => (
              <li key={i} className="a4-score-row">
                {strings.labels.scoreCategoryResult(g.title, g.weight)}
              </li>
            ))}
          </ul>
          <p className="a4-score-total">
            {strings.labels.scoreTotalResult(summary.totalWeight)}
          </p>
          <p className="a4-score-hint">{strings.labels.scoreTotalHint}</p>
        </section>
      )}
      <div className="a4-feedback">
        <h2 className="a4-feedback-title">{strings.kopfdaten.feedback}</h2>
        {Array.from({ length: 5 }, (_, i) => (
          <div className="a4-feedback-line" key={i} />
        ))}
      </div>
      <div className="a4-footer-fields">
        {(['date', 'signature', 'grade'] as const)
          .filter((id) => footer[id])
          .map((id) => (
            <div key={id} className="a4-footer-field">
              <span className="a4-footer-label">{strings.kopfdaten[id]}:</span>
              <span className="a4-footer-line" />
            </div>
          ))}
        {editDocument && <button type="button" className="a4-edit-footer a4-edit-side" onClick={event => { event.currentTarget.focus({ preventScroll: true }); editDocument(); }}>{strings.labels.editFooter}</button>}
      </div>
      <div className="a4-watermark">{strings.watermark}</div>
    </>
  );
}
