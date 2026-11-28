import { useRef } from 'react';

import { renderView } from './react-view';
import type { RenderHandlers } from './templates';

import { sanitizeNumericScaleSettings, scaleDisplay } from '@/scale-utils';
import { CONFIG_LIMITS } from '@/storage';
import { strings } from '@/strings';
import type {
  Category,
  CustomItem,
  Item,
  NumericScaleSettings,
  Scale,
  SelectedItemRef,
} from '@/types';

type InspectorHandlers = Pick<
  RenderHandlers,
  | 'onToggle'
  | 'onCategoryScaleChange'
  | 'onNumericScaleRangeChange'
  | 'onAddCustomItem'
  | 'onRemoveCustomItem'
  | 'onCategoryTitleChange'
  | 'onCategoryWeightChange'
  | 'onRemoveCategory'
>;

export type SheetInspectorData = {
  activeCategoryId: string | null;
  category: Category | null;
  items: Item[];
  customItems: CustomItem[];
  selectedRefs: SelectedItemRef[];
  scales: Scale[];
  selectedScaleId: string;
  numericSettings?: NumericScaleSettings;
  weight?: number;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
};

export type SheetInspectorHandlers = InspectorHandlers & {
  onMoveCategoryUp: (categoryId: string) => void;
  onMoveCategoryDown: (categoryId: string) => void;
  onRemoveBlock: (categoryId: string) => void;
};

type Props = {
  data: SheetInspectorData;
  handlers: SheetInspectorHandlers;
  onClose: () => void;
};

function NumericRange({
  categoryId,
  scale,
  settings,
  onChange,
}: {
  categoryId: string;
  scale: Extract<Scale, { kind: 'numeric' }>;
  settings?: NumericScaleSettings;
  onChange: InspectorHandlers['onNumericScaleRangeChange'];
}) {
  const bounds = sanitizeNumericScaleSettings(scale, settings);
  const minRef = useRef<HTMLInputElement>(null);
  const maxRef = useRef<HTMLInputElement>(null);
  const commit = (anchor: 'min' | 'max', raw: string, otherRaw: string) => {
    const next = sanitizeNumericScaleSettings(
      scale,
      {
        min: Number(anchor === 'min' ? raw : otherRaw),
        max: Number(anchor === 'max' ? raw : otherRaw),
      },
      anchor
    );
    onChange(categoryId, next.min, next.max);
  };
  return (
    <div className="numeric-scale-range">
      {(['min', 'max'] as const).map((anchor) => {
        const label = anchor === 'min' ? strings.labels.scaleMin : strings.labels.scaleMax;
        const id = `inspector-${categoryId}-${anchor}`;
        return (
          <label key={anchor} className="small-label numeric-scale-field" htmlFor={id}>
            <span>{label}</span>
            <input
              ref={anchor === 'min' ? minRef : maxRef}
              key={bounds[anchor]}
              id={id}
              type="number"
              min={scale.minLimit}
              max={scale.maxLimit}
              defaultValue={bounds[anchor]}
              onBlur={(event) => {
                const other = anchor === 'min' ? maxRef.current?.value : minRef.current?.value;
                commit(anchor, event.currentTarget.value, other ?? String(anchor === 'min' ? bounds.max : bounds.min));
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur();
              }}
            />
          </label>
        );
      })}
    </div>
  );
}

function Inspector({ data, handlers, onClose }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const category = data.category;
  if (!category || !data.activeCategoryId) {
    return (
      <div className="sheet-inspector sheet-inspector-empty">
        <p>{strings.labels.emptyInspector}</p>
      </div>
    );
  }

  const id = category.id.replace(/[^a-zA-Z0-9_-]/g, '-');
  const selected = new Set(
    data.selectedRefs
      .filter((ref) => ref.categoryId === category.id)
      .map((ref) => ref.itemId)
  );
  const customIds = new Set(
    data.customItems
      .filter((item) => item.categoryId === category.id)
      .map((item) => item.id)
  );
  const scale = data.scales.find((candidate) => candidate.id === data.selectedScaleId);
  const addItem = () => {
    const input = inputRef.current;
    if (!input || !input.value.trim()) return;
    const value = input.value;
    input.value = '';
    if (handlers.onAddCustomItem(category.id, value) === false) input.value = value;
  };

  return (
    <div className="sheet-inspector" aria-label={category.title}>
      <p className="sheet-inspector-block-name">{category.title}</p>

      <div className="category-edit-row">
        <label className="small-label" htmlFor={`inspector-title-input-${id}`}>
          {strings.labels.blockTitle}
        </label>
        <input
          id={`inspector-title-input-${id}`}
          type="text"
          maxLength={CONFIG_LIMITS.stringLength}
          defaultValue={category.title}
          key={category.title}
          onBlur={(event) => handlers.onCategoryTitleChange(category.id, event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
      </div>

      <div className="category-scale-row">
        <label className="small-label" htmlFor={`inspector-scale-${id}`}>{strings.labels.blockScale}</label>
        <select
          id={`inspector-scale-${id}`}
          value={data.selectedScaleId}
          onChange={(event) => handlers.onCategoryScaleChange(category.id, event.currentTarget.value)}
        >
          {data.scales.map((option) => <option key={option.id} value={option.id}>{scaleDisplay(option)}</option>)}
        </select>
        {scale?.kind === 'numeric' && !scale.fixedRange && (
          <NumericRange
            categoryId={category.id}
            scale={scale}
            settings={data.numericSettings}
            onChange={handlers.onNumericScaleRangeChange}
          />
        )}
      </div>

      <div className="category-edit-row">
        <label className="small-label" htmlFor={`inspector-weight-${id}`}>{strings.labels.blockWeight}</label>
        <input
          id={`inspector-weight-${id}`}
          type="number"
          min="0"
          max="100"
          step="5"
          defaultValue={data.weight ?? ''}
          key={data.weight ?? 'none'}
          onBlur={(event) => {
            const raw = event.currentTarget.value.trim();
            handlers.onCategoryWeightChange(category.id, raw === '' ? null : Number(raw));
          }}
        />
        <span className="weight-unit">%</span>
      </div>

      <div className="sheet-inspector-actions">
        <button type="button" className="btn btn-small" disabled={!data.canMoveUp} onClick={() => handlers.onMoveCategoryUp(category.id)}>{strings.labels.moveBlockUp}</button>
        <button type="button" className="btn btn-small" disabled={!data.canMoveDown} onClick={() => handlers.onMoveCategoryDown(category.id)}>{strings.labels.moveBlockDown}</button>
        <button type="button" className="btn btn-small danger" onClick={() => handlers.onRemoveBlock(category.id)}>{strings.labels.removeBlock}</button>
      </div>

      <section className="sheet-inspector-items" aria-labelledby={`inspector-items-heading-${id}`}>
        <h3 id={`inspector-items-heading-${id}`}>{strings.labels.addItems}</h3>
        {data.items.map((item) => {
          const itemId = `inspector-item-${id}-${item.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
          const custom = customIds.has(item.id);
          return (
            <div className="item-row item-checkbox-row" key={item.id}>
              <input
                type="checkbox"
                id={itemId}
                checked={selected.has(item.id)}
                onChange={(event) => handlers.onToggle(category.id, item.id, event.currentTarget.checked)}
              />
              <label htmlFor={itemId} className="item-label-text">
                {item.label}{custom && <span className="custom-badge">{strings.labels.customItemBadge}</span>}
              </label>
              {custom && (
                <button
                  type="button"
                  className="btn-icon danger"
                  aria-label={`${strings.labels.remove}: ${item.label}`}
                  onClick={() => handlers.onRemoveCustomItem(item.id)}
                >
                  <span aria-hidden="true">×</span>
                </button>
              )}
            </div>
          );
        })}
        <div className="add-custom-row">
          <input
            ref={inputRef}
            type="text"
            maxLength={CONFIG_LIMITS.stringLength}
            placeholder={strings.labels.customItemPlaceholder}
            aria-label={strings.labels.addCustomItem}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                addItem();
              }
            }}
          />
          <button type="button" className="btn btn-small btn-primary" onClick={addItem}>{strings.labels.add}</button>
        </div>
      </section>
      <button type="button" className="btn btn-primary sheet-inspector-done" onClick={onClose}>{strings.labels.productFormatDone}</button>
    </div>
  );
}

export function renderSheetInspector(
  host: HTMLElement,
  data: SheetInspectorData,
  handlers: SheetInspectorHandlers,
  onClose: () => void
) {
  renderView(host, <Inspector data={data} handlers={handlers} onClose={onClose} />);
}
