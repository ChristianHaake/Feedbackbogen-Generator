import './creator/creator.css';
import './app.css';
import { createElement } from 'react';

import seoHome from './seo-home.json';
import fixedDescriptions from './seo-descriptions.json';
import { installSafariPrintLayout } from './ui/safari-print';
import { renderSheetInspector } from './ui/sheet-inspector';
import type { SheetBlockSettings } from './ui/preview';
import { GeneratorShell, ContentPage, ContentMessage } from './ui/react-shell';
import { renderView, unmountView } from './ui/react-view';
import {
  documentTitleText,
  renderDocumentTitleForm,
  renderKopfdaten,
  renderCategories,
  renderDefaultScaleSelect,
  renderPreview,
  renderModeSwitch,
  renderSelectedCounter,
  renderSelectedList,
  renderMobileTabs,
  renderFooterFields,
  renderProductFormatControls,
  renderProductFormatModal,
  renderResetConfirmModal,
} from './ui/templates';
import {
  strings,
  setLanguage,
  persistLanguage,
  currentLanguage,
  LANGUAGE_CODES,
  type LanguageCode,
} from './strings';
import { setupKeyboardShortcuts, announce, focusVisiblePolyfill } from './a11y';
import {
  FALLBACK_CATEGORIES,
  FALLBACK_SCALES,
  loadCategories,
  loadScales,
  scaleById,
  buildCategoriesWithCustom,
} from './content-data';
import {
  FALLBACK_PRODUCT_FORMATS,
  loadProductFormats,
  selectedProductFormatCategories,
  productFormatToCategory,
} from './product-formats';
import {
  contentPages,
  languageFromPath,
  localizedPath,
  loadContentMarkdown,
  routeFromPath,
  type AppRoute,
  type ContentPageId,
} from './content-pages';
import {
  saveConfig,
  configWithinLimits,
  CONFIG_LIMITS,
  isConfigText,
  getConfigRecovery,
  downloadConfigRecovery,
  replaceStoredConfig,
  loadConfig,
  exportConfigJSON,
  importConfigJSON,
  validateImportedConfig,
  type ConfigCatalog,
  type ConfigImportResult,
  EMPTY_HEADER,
  DEFAULT_FOOTER_FIELDS,
  DEFAULT_DOCUMENT_TITLE,
  CONFIG_SCHEMA_VERSION,
  createDefaultConfig,
  loadSectionState,
  saveSectionState,
  localizeDefaultHeaderFields,
  validateConfigCatalog,
  CONFIG_FORMAT,
  type ConfigDiagnostic,
} from './storage';
import {
  mergeOrder,
  orderByIds,
  orderCategories,
  swapOrder,
} from './config-order';
import {
  applyNumericScaleSettings,
  normalizeScaleValue,
  sanitizeNumericScaleSettings,
  scaleDisplay,
} from './scale-utils';
import type {
  SelectedItemRef,
  ExportRow,
  CustomItem,
  CustomCategory,
  DocumentTitleConfig,
  DocumentTitleMode,
  HeaderData,
  FooterFields,
  FooterFieldId,
  PrintMode,
  Category,
  AppConfig,
  NumericScaleSettings,
} from './types';
import type { ExportFormat, MobileView, SelectedSummary } from './ui/templates';
import { weightedScoreSummary } from './export/export-utils';

/** Look up a required element by id, failing loud (and naming it) instead of a silent null cast. */
function requireById<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing required element #${id}`);
  return node as T;
}

/** Look up a required element by selector, failing loud (and naming it) instead of a silent null cast. */
function requireEl<T extends HTMLElement = HTMLElement>(
  selector: string,
  root: ParentNode = document
): T {
  const node = root.querySelector<T>(selector);
  if (!node) throw new Error(`Missing required element matching "${selector}"`);
  return node;
}

type HistoryEntry = { config: AppConfig; label: string };

function updateSeoMetadata(route: AppRoute, markdown?: string) {
  const title = route === 'generator'
    ? seoHome[currentLanguage].title
    : /^#\s+(.+)$/m.exec(markdown ?? '')?.[1] ?? contentPages[route].title;
  const paragraphs = (markdown ?? '').split(/\n\s*\n/).map(part => part.trim());
  const description = route === 'generator'
    ? seoHome[currentLanguage].description
    : ((fixedDescriptions[currentLanguage] as Partial<Record<ContentPageId, string>>)[route]
      ?? (paragraphs.find(part => part.length >= 100 && !/^(?:#|-\s)/.test(part))
      ?? paragraphs.find(part => part && !/^(?:#|-\s)/.test(part)) ?? title)
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, '').replace(/\s+/g, ' ').slice(0, 170));
  const url = `https://fbg.haak3.de${localizedPath(route, currentLanguage)}`;
  document.title = `${title} – Feedbackbogen-Generator`;
  const upsertMeta = (selector: string, attrs: Record<string, string>) => {
    const node = document.head.querySelector<HTMLMetaElement>(selector) ?? document.head.appendChild(document.createElement('meta'));
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  };
  const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]') ?? document.head.appendChild(document.createElement('link'));
  canonical.rel = 'canonical';
  canonical.href = url;
  upsertMeta('meta[name="description"]', { name: 'description', content: description });
  upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title });
  upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description });
  upsertMeta('meta[property="og:url"]', { property: 'og:url', content: url });
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title });
  upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description });
  for (const language of ['de', 'en', 'fr', 'es', 'nl', 'x-default'] as const) {
    const link = document.head.querySelector<HTMLLinkElement>(`link[hreflang="${language}"]`) ?? document.head.appendChild(document.createElement('link'));
    link.rel = 'alternate';
    link.hreflang = language;
    link.href = `https://fbg.haak3.de${localizedPath(route, language === 'x-default' ? 'de' : language)}`;
  }
}
function editorDrafts() {
  const drafts = Array.from(document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    '.custom-item-input, .bulk-add-input, .add-category-input'
  )).filter(input => input.value).map(input => [input.id, input.value] as const);
  const openCats = Array.from(document.querySelectorAll('.accordion-header[aria-expanded="true"]'),
    header => header.id.replace(/^acc-/, ''));
  return { drafts, openCats };
}

type EditorSession = {
  draftState: ReturnType<typeof editorDrafts>;
  config: AppConfig;
  undo: HistoryEntry[];
  redo: HistoryEntry[];
  mobileView: MobileView;
  previewMode: PrintMode;
  search: string;
  openBeforeSearch: string[];
};

async function loadCatalog(language: LanguageCode): Promise<ConfigCatalog> {
  const baseUrl = import.meta.env.BASE_URL as string;
  const [categories, scales, productFormats] = await Promise.all([
    loadCategories(baseUrl, language), loadScales(baseUrl, language), loadProductFormats(baseUrl, language),
  ]);
  return { categories, scales, productFormats };
}

function usesFallback({ categories, scales, productFormats }: ConfigCatalog) {
  return categories === FALLBACK_CATEGORIES || scales === FALLBACK_SCALES || productFormats === FALLBACK_PRODUCT_FORMATS;
}

async function bootstrap(session?: EditorSession, loadedCatalog?: ConfigCatalog) {
  const listeners = new AbortController();
  const { signal } = listeners;
  document.documentElement.lang = currentLanguage;
  document.title = strings.appTitle;

  const root = document.getElementById('app')!;
  renderView(root, createElement(ContentMessage));

  const configCatalog = loadedCatalog ?? await loadCatalog(currentLanguage);
  const { categories, scales, productFormats } = configCatalog;
  renderView(root, createElement(GeneratorShell, { onLanguageChange: (lang: string) => handlers.onLanguageChange(lang) }));
  const app = root.firstElementChild as HTMLElement;
  if (usesFallback(configCatalog)) {
    const warning = document.createElement('p');
    warning.className = 'recovery-notice';
    warning.setAttribute('role', 'alert');
    warning.textContent = strings.messages.contentLoadError;
    app.prepend(warning);
  }
  const importSummaryKey = 'bbk:import-summary';

  // State
  let selected: SelectedItemRef[] = [];
  let selectedProductFormats: string[] = [];
  let scaleByCategoryMap: Record<string, string> = {};
  let scaleSettingsByCategory: Record<string, NumericScaleSettings> = {};
  let defaultScaleId = scales[0]?.id ?? 'verbal_5';
  let documentTitle: DocumentTitleConfig = { ...DEFAULT_DOCUMENT_TITLE };
  let header: HeaderData = cloneHeader(EMPTY_HEADER);
  let footerFields: FooterFields = { ...DEFAULT_FOOTER_FIELDS };
  let customItems: CustomItem[] = [];
  let categoryOrder: string[] = [];
  let itemOrderByCategory: Record<string, string[]> = {};
  let categoryTitleOverrides: Record<string, string> = {};
  let customCategories: CustomCategory[] = [];
  let categoryWeights: Record<string, number> = {};
  const undoStack = session?.undo ?? [];
  const redoStack = session?.redo ?? [];
  let previewMode: PrintMode = session?.previewMode ?? 'full';
  let searchQuery = session?.search ?? '';
  let openBeforeSearch = session?.openBeforeSearch ?? [];
  let productFormatModalOpen = false;
  let productFormatSearchQuery = '';
  let productFormatModalReturnFocus: HTMLElement | null = null;
  let resetConfirmReturnFocus: HTMLElement | null = null;
  let mobileView: MobileView = session?.mobileView ?? 'edit';
  let activeSheetBlockId: string | null = null;
  let inspectorReturnFocus: HTMLElement | null = null;

  const persisted = session?.config ?? loadConfig(importMatchesCatalog);
  if (persisted) {
    selected = persisted.selectedItems;
    selectedProductFormats = persisted.selectedProductFormats;
    scaleByCategoryMap = persisted.scaleByCategory;
    scaleSettingsByCategory = persisted.scaleSettingsByCategory;
    if (persisted.defaultScaleId) defaultScaleId = persisted.defaultScaleId;
    documentTitle = { ...persisted.documentTitle };
    header = cloneHeader({
      fields: localizeDefaultHeaderFields(persisted.header.fields),
    });
    footerFields = persisted.footerFields;
    customItems = persisted.customItems ?? [];
    categoryOrder = persisted.categoryOrder;
    itemOrderByCategory = persisted.itemOrderByCategory;
    categoryTitleOverrides = persisted.categoryTitleOverrides ?? {};
    customCategories = persisted.customCategories ?? [];
    categoryWeights = persisted.categoryWeights ?? {};
    announce(strings.messages.loaded);
  }

  const categoriesEl = requireById('categories');
  const workspaceEl = requireEl('.workspace');
  const contentPageEl = requireById('content-page');
  const productFormatControlsEl = requireById('product-format-controls');
  const productFormatCategoriesEl = requireById('product-format-categories');
  const productFormatModalEl = requireById('product-format-modal-root');
  const resetConfirmModalEl = requireById('reset-confirm-modal-root');
  const counterEl = requireById('selected-counter');
  const criteriaCountEl = requireById('criteria-count');
  const productFormatCountEl = requireById('product-format-count');
  const headerFieldCountEl = requireById('header-field-count');
  const footerFieldCountEl = requireById('footer-field-count');
  const selectedListEl = requireById('selected-list');
  const documentTitleEl = requireById('document-title-form');
  const kopfdatenEl = requireById('kopfdaten-form');
  const footerFieldsEl = requireById('footer-fields');
  const a4El = requireById('a4-page');
  const inspectorEl = requireById('sheet-inspector');
  const inspectorPane = requireById('workspace-edit');
  const inspectorDialog = requireById<HTMLDialogElement>('sheet-editor-dialog');
  const documentSettingsEl = requireEl<HTMLElement>('.sheet-document-settings');
  const defaultScaleSelectEl = requireById<HTMLSelectElement>('default-scale');
  const criteriaSearchEl = requireById<HTMLInputElement>('criteria-search');
  criteriaSearchEl.value = searchQuery;
  const clearSelectionEl = requireById<HTMLButtonElement>('clear-selection');
  const toolbarActionsEl = requireEl('.action-bar');
  const modeSwitchEl = requireEl('.mode-switch');
  const mobileTabsEl = requireEl('.mobile-tabs');
  const configMessageEl = requireById('config-message');
  const toastEl = requireById('app-toast');
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  let activeExport: symbol | null = null;
  const contentMarkdownCache: Partial<Record<ContentPageId, string>> = {};
  let routeRenderId = 0;
  let previewFrame: number | undefined;
  let persistTimer: ReturnType<typeof setTimeout> | undefined;
  let suppressPersist = false;
  let lastTextEdit: { key: string; time: number } | undefined;
  const MAX_HISTORY = 100;
  let configBytes: number | undefined;
  const jsonBytes = (value: unknown) => new Blob([JSON.stringify(value, null, 2)]).size;

  const handlers = {
    onToggle: (categoryId: string, itemId: string, checked: boolean) => {
      commitConfigChange(
        () => {
          const idx = selected.findIndex(
            (s) => s.categoryId === categoryId && s.itemId === itemId
          );
          if (checked && idx === -1) selected = [...selected, { categoryId, itemId }];
          if (!checked && idx !== -1) selected = selected.filter((_, index) => index !== idx);
        },
        true,
        checked
          ? strings.history.criterionAdded
          : strings.history.criterionRemoved
      );
    },
    onCategoryScaleChange: (categoryId: string, scaleId: string) => {
      commitConfigChange(
        () => {
          scaleByCategoryMap = { ...scaleByCategoryMap, [categoryId]: scaleId };
          const nextScale = scaleById(scales, scaleId);
          if (nextScale?.kind !== 'numeric' || nextScale.fixedRange) {
            const { [categoryId]: _oldRange, ...remaining } = scaleSettingsByCategory;
            scaleSettingsByCategory = remaining;
          }
        },
        true,
        strings.history.scaleChanged
      );
    },
    onNumericScaleRangeChange: (
      categoryId: string,
      min: number,
      max: number
    ) => {
      const scale = scaleById(
        scales,
        scaleByCategoryMap[categoryId] ?? defaultScaleId
      );
      if (!scale || scale.kind !== 'numeric') return;
      commitConfigChange(() => {
        scaleSettingsByCategory = {
          ...scaleSettingsByCategory,
          [categoryId]: sanitizeNumericScaleSettings(scale, { min, max }),
        };
      }, false);
    },
    onDefaultScaleChange: (scaleId: string) => {
      commitConfigChange(() => {
        defaultScaleId = scaleId;
        const nextScale = scaleById(scales, scaleId);
        if (nextScale?.kind !== 'numeric' || nextScale.fixedRange) {
          scaleSettingsByCategory = Object.fromEntries(
            Object.entries(scaleSettingsByCategory).filter(([id]) => scaleByCategoryMap[id])
          );
        }
      });
    },
    onAddCustomItem: (categoryId: string, label: string) => {
      const trimmed = label.trim();
      if (!trimmed) return false;
      const id = `custom_${categoryId}_${crypto.randomUUID()}`;
      const changed = commitConfigChange(
        () => {
          customItems = [...customItems, { id, label: trimmed, custom: true, categoryId }];
          selected = [...selected, { categoryId, itemId: id }];
        },
        true,
        strings.history.customAdded
      );
      if (changed) announce(strings.messages.customItemAdded);
      return changed;
    },
    onBulkAddCustomItems: (categoryId: string, labels: string[]) => {
      const trimmed = labels.map((label) => label.trim()).filter(Boolean);
      if (!trimmed.length) return false;
      const stamp = crypto.randomUUID();
      const changed = commitConfigChange(
        () => {
          const added = trimmed.map((label, i) => ({ id: `custom_${categoryId}_${stamp}_${i}`, label, custom: true as const, categoryId }));
          customItems = [...customItems, ...added];
          selected = [...selected, ...added.map(({ id }) => ({ categoryId, itemId: id }))];
        },
        true,
        strings.history.bulkAdded
      );
      if (changed) announce(strings.messages.bulkAdded(trimmed.length));
      return changed;
    },
    onRemoveCustomItem: (itemId: string) => {
      commitConfigChange(
        () => {
          customItems = customItems.filter((ci) => ci.id !== itemId);
          selected = selected.filter((s) => s.itemId !== itemId);
        },
        true,
        strings.history.customRemoved
      );
      announce(strings.messages.customItemRemoved);
    },
    onRemoveSelected: (categoryId: string, itemId: string) => {
      commitConfigChange(
        () => {
          selected = selected.filter(
            (s) => !(s.categoryId === categoryId && s.itemId === itemId)
          );
        },
        true,
        strings.history.criterionRemoved
      );
    },
    onSelectCategory: (categoryId: string) => {
      commitConfigChange(() => {
        itemIdsOfCategory(categoryId).forEach((itemId) => {
          if (
            !selected.some(
              (s) => s.categoryId === categoryId && s.itemId === itemId
            )
          )
            selected = [...selected, { categoryId, itemId }];
        });
      });
    },
    onClearCategory: (categoryId: string) => {
      commitConfigChange(() => {
        const ids = new Set(itemIdsOfCategory(categoryId));
        selected = selected.filter(
          (s) => s.categoryId !== categoryId || !ids.has(s.itemId)
        );
      });
    },
    onClearSelection: () => {
      commitConfigChange(
        () => {
          selected = [];
        },
        true,
        strings.history.selectionCleared
      );
    },
    onReorderCategory: (
      draggedCategoryId: string,
      targetCategoryId: string
    ) => {
      commitConfigChange(
        () => {
          categoryOrder = swapOrder(
            categoryOrder,
            draggedCategoryId,
            targetCategoryId
          );
        },
        true,
        strings.history.categoryReordered
      );
      announce(strings.messages.categoryReordered);
      focusDragHandle(
        `.preview-category-handle[data-order-category="${cssEscape(draggedCategoryId)}"]`
      );
    },
    onReorderItem: (
      categoryId: string,
      draggedItemId: string,
      targetItemId: string,
      source: 'editor' | 'preview' = 'editor'
    ) => {
      const order = itemOrderByCategory[categoryId] ?? [];
      const from = order.indexOf(draggedItemId);
      const to = order.indexOf(targetItemId);
      if (from < 0 || to < 0 || from === to) return;
      const next = [...order];
      if (source === 'preview') {
        next.splice(from, 1);
        next.splice(to, 0, draggedItemId);
      } else {
        [next[from], next[to]] = [next[to], next[from]];
      }
      commitConfigChange(
        () => { itemOrderByCategory = { ...itemOrderByCategory, [categoryId]: next }; },
        true,
        strings.history.criterionReordered
      );
      announce(strings.messages.criterionReordered);
      focusDragHandle(source === 'preview'
        ? `.preview-order-handle[data-order-category="${cssEscape(categoryId)}"][data-order-item="${cssEscape(draggedItemId)}"]`
        : `[data-category-id="${cssEscape(categoryId)}"] [data-item-id="${cssEscape(draggedItemId)}"] .drag-handle`
      );
    },
    onCategoryTitleChange: (categoryId: string, title: string) => {
      const trimmed = title.trim();
      const custom = customCategories.find((cc) => cc.id === categoryId);
      if (custom) {
        if (!trimmed || trimmed === custom.title) return;
        commitConfigChange(
          () => {
            customCategories = customCategories.map((cc) =>
              cc.id === categoryId ? { ...cc, title: trimmed } : cc
            );
          },
          true,
          strings.history.categoryRenamed
        );
      } else {
        const original =
          [...categories, ...productCategories()].find((c) => c.id === categoryId)?.title ?? '';
        if (trimmed === (categoryTitleOverrides[categoryId] ?? original))
          return;
        commitConfigChange(
          () => {
            if (!trimmed || trimmed === original) {
              const { [categoryId]: _drop, ...rest } = categoryTitleOverrides;
              categoryTitleOverrides = rest;
            } else {
              categoryTitleOverrides = {
                ...categoryTitleOverrides,
                [categoryId]: trimmed,
              };
            }
          },
          true,
          strings.history.categoryRenamed
        );
      }
      announce(strings.messages.categoryRenamed);
    },
    onAddCategory: (title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return false;
      const id = `custom_cat_${crypto.randomUUID()}`;
      const changed = commitConfigChange(
        () => {
          customCategories = [...customCategories, { id, title: trimmed }];
        },
        true,
        strings.history.categoryAdded
      );
      if (changed) announce(strings.messages.categoryAdded);
      return changed;
    },
    onRemoveCategory: (categoryId: string) => {
      if (!customCategories.some((cc) => cc.id === categoryId)) return;
      commitConfigChange(
        () => {
          customCategories = customCategories.filter(
            (cc) => cc.id !== categoryId
          );
          customItems = customItems.filter(
            (ci) => ci.categoryId !== categoryId
          );
          selected = selected.filter((s) => s.categoryId !== categoryId);
          categoryOrder = categoryOrder.filter((id) => id !== categoryId);
          const { [categoryId]: _scale, ...restScale } = scaleByCategoryMap;
          scaleByCategoryMap = restScale;
          const { [categoryId]: _settings, ...restSettings } =
            scaleSettingsByCategory;
          scaleSettingsByCategory = restSettings;
          const { [categoryId]: _weight, ...restWeights } = categoryWeights;
          categoryWeights = restWeights;
          const { [categoryId]: _order, ...restOrder } = itemOrderByCategory;
          itemOrderByCategory = restOrder;
        },
        true,
        strings.history.categoryRemoved
      );
      announce(strings.messages.categoryRemoved);
    },
    onCategoryWeightChange: (categoryId: string, weight: number | null) => {
      const next =
        weight == null || !Number.isFinite(weight) || weight <= 0
          ? undefined
          : Math.min(100, Math.max(0, Math.round(weight)));
      if (
        categoryWeights[categoryId] === next ||
        (next === undefined && categoryWeights[categoryId] === undefined)
      )
        return;
      commitConfigChange(
        () => {
          if (next === undefined) {
            const { [categoryId]: _drop, ...rest } = categoryWeights;
            categoryWeights = rest;
          } else {
            categoryWeights = { ...categoryWeights, [categoryId]: next };
          }
        },
        true,
        strings.history.weightChanged
      );
    },
    onSearchChange: (value: string) => {
      const previous = editorDrafts();
      if (!searchQuery.trim()) openBeforeSearch = previous.openCats;
      searchQuery = value;
      renderEditor({ ...previous, openCats: value.trim() ? [] : openBeforeSearch });
    },
    onOpenProductFormatModal: () => {
      productFormatModalReturnFocus =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      productFormatModalOpen = true;
      renderProductFormatModalOnly(true);
    },
    onCloseProductFormatModal: () => {
      productFormatModalOpen = false;
      productFormatSearchQuery = '';
      renderProductFormatModalOnly();
      requestAnimationFrame(() => {
        const returnFocus = productFormatModalReturnFocus?.isConnected
          ? productFormatModalReturnFocus
          : document.querySelector<HTMLElement>('.choose-product-formats-btn');
        returnFocus?.focus();
        productFormatModalReturnFocus = null;
      });
    },
    onProductFormatSearchChange: (value: string) => {
      productFormatSearchQuery = value;
    },
    onToggleProductFormat: (categoryId: string, isSelected: boolean) => {
      commitConfigChange(
        () => {
          if (isSelected && !selectedProductFormats.includes(categoryId)) {
            selectedProductFormats = [...selectedProductFormats, categoryId];
            announce(strings.messages.productFormatAdded);
          } else if (!isSelected) {
            selectedProductFormats = selectedProductFormats.filter(
              (id) => id !== categoryId
            );
            selected = selected.filter(
              (item) => item.categoryId !== categoryId
            );
            customItems = customItems.filter(
              (item) => item.categoryId !== categoryId
            );
            const { [categoryId]: _removed, ...rest } = scaleByCategoryMap;
            scaleByCategoryMap = rest;
            const { [categoryId]: _removedSettings, ...settingsRest } =
              scaleSettingsByCategory;
            scaleSettingsByCategory = settingsRest;
            const { [categoryId]: _weight, ...remainingWeights } = categoryWeights;
            categoryWeights = remainingWeights;
            const { [categoryId]: _title, ...remainingTitles } = categoryTitleOverrides;
            categoryTitleOverrides = remainingTitles;
            announce(strings.messages.productFormatRemoved);
          }
        },
        true,
        strings.history.productFormatChanged
      );
      focusProductFormatToggle(categoryId);
    },
    onDocumentTitleModeChange: (mode: DocumentTitleMode) => {
      commitConfigChange(() => {
        documentTitle = { ...documentTitle, mode };
      });
    },
    onDocumentTitleCustomChange: (value: string) => {
      if (!acceptText(value)) return;
      commitConfigChange(() => {
        documentTitle = { ...documentTitle, custom: value };
      }, false, strings.history.generic, 'document-title');
    },
    onHeaderFieldLabelChange: (fieldId: string, label: string) => {
      if (!acceptText(label)) return;
      commitConfigChange(() => {
        header = {
          ...header,
          fields: header.fields.map((field) =>
            field.id === fieldId ? { ...field, label } : field
          ),
        };
      }, false, strings.history.generic, `header-label:${fieldId}`);
    },
    onHeaderFieldValueChange: (fieldId: string, value: string) => {
      if (!acceptText(value)) return;
      commitConfigChange(() => {
        header = {
          ...header,
          fields: header.fields.map((field) =>
            field.id === fieldId ? { ...field, value } : field
          ),
        };
      }, false, strings.history.generic, `header-value:${fieldId}`);
    },
    onAddHeaderField: () => {
      commitConfigChange(
        () => {
          header = {
            ...header,
            fields: [
              ...header.fields,
              {
                id: `field_${crypto.randomUUID()}`,
                label: strings.kopfdaten.fallbackField,
                value: '',
              },
            ],
          };
        },
        true,
        strings.history.headerFieldAdded
      );
      announce(strings.messages.headerFieldAdded);
    },
    onRemoveHeaderField: (fieldId: string) => {
      commitConfigChange(
        () => {
          header = {
            ...header,
            fields: header.fields.filter((field) => field.id !== fieldId),
          };
        },
        true,
        strings.history.headerFieldRemoved
      );
      announce(strings.messages.headerFieldRemoved);
    },
    onReorderHeaderField: (draggedFieldId: string, targetFieldId: string) => {
      commitConfigChange(
        () => {
          const order = swapOrder(
            header.fields.map((field) => field.id),
            draggedFieldId,
            targetFieldId
          );
          const fieldsById = new Map(
            header.fields.map((field) => [field.id, field])
          );
          header = {
            ...header,
            fields: order
              .map((fieldId) => fieldsById.get(fieldId))
              .filter((field): field is HeaderData['fields'][number] =>
                Boolean(field)
              ),
          };
        },
        true,
        strings.history.headerFieldReordered
      );
      announce(strings.messages.headerFieldReordered);
      focusDragHandle(
        `[data-header-field-id="${cssEscape(draggedFieldId)}"] .header-field-drag-handle`
      );
    },
    onFooterFieldToggle: (field: FooterFieldId, checked: boolean) => {
      commitConfigChange(() => {
        footerFields = { ...footerFields, [field]: checked };
      }, false);
    },
    onPreviewModeChange: (mode: PrintMode) => {
      previewMode = mode;
      renderModeSwitch(modeSwitchEl, previewMode, handlers);
      renderA4();
    },
    onMobileViewChange: (view: MobileView) => {
      mobileView = view;
      renderMobileTabs(mobileTabsEl, mobileView, handlers);
      const previewToggle = document.getElementById('sheet-preview-toggle');
      if (previewToggle) {
        previewToggle.textContent = view === 'preview' ? strings.labels.mobileEdit : strings.labels.mobilePreview;
        previewToggle.setAttribute('aria-pressed', String(view === 'preview'));
      }
      renderA4();
    },
    onLanguageChange: async (lang: string) => {
      if (lang === currentLanguage) return;
      languageSwitch.disabled = true;
      const nextCatalog = await loadCatalog(lang as LanguageCode);
      if (signal.aborted) return;
      if (usesFallback(nextCatalog) || validateConfigCatalog(currentConfig(), nextCatalog).length || activeExport) {
        languageSwitch.value = currentLanguage;
        languageSwitch.disabled = Boolean(activeExport);
        showToast(strings.messages.languageSwitchError, 'error');
        announce(strings.messages.languageSwitchError);
        return;
      }
      autoPersist();
      const nextSession = {
        config: currentConfig(), undo: undoStack, redo: redoStack,
        mobileView, previewMode, search: searchQuery, openBeforeSearch, draftState: editorDrafts(),
      };
      listeners.abort();
      for (const host of Array.from(app.querySelectorAll('*')).reverse()) unmountView(host);
      if (previewFrame !== undefined) cancelAnimationFrame(previewFrame);
      setLanguage(lang as LanguageCode);
      window.history.replaceState(null, '', localizedPath(routeFromPath(location.pathname), lang as LanguageCode));
      void bootstrap(nextSession, nextCatalog);
    },
  };

  function selectionKey(categoryId: string, itemId: string): string {
    return `${categoryId}::${itemId}`;
  }

  function selectedKeySet(): Set<string> {
    return new Set(selected.map((s) => selectionKey(s.categoryId, s.itemId)));
  }

  function productCategories(): Category[] {
    return orderCategories(
      selectedProductFormatCategories(productFormats, selectedProductFormats),
      categoryOrder
    );
  }

  // Stufe 1: apply per-category title overrides; user-defined categories carry no
  // built-in items (only custom items attach to them via categoryId).
  function withTitleOverrides(cats: Category[]): Category[] {
    return cats.map((c) =>
      categoryTitleOverrides[c.id]
        ? { ...c, title: categoryTitleOverrides[c.id] }
        : c
    );
  }

  function customCategoryList(): Category[] {
    return customCategories.map((cc) => ({
      id: cc.id,
      title: cc.title,
      items: [] as Category['items'],
    }));
  }

  // The editable list shown in the editor: built-ins + user categories, titles overridden.
  function editorCategories(): Category[] {
    return orderCategories(
      withTitleOverrides([...categories, ...customCategoryList()]),
      categoryOrder
    );
  }

  function allActiveCategories(): Category[] {
    return orderCategories(
      withTitleOverrides([
        ...categories,
        ...customCategoryList(),
        ...productCategories(),
      ]),
      categoryOrder
    );
  }

  function cloneHeader(value: HeaderData): HeaderData {
    return {
      fields: value.fields.map((field) => ({ ...field })),
    };
  }

  function restoreConfig(config: AppConfig) {
    selected = config.selectedItems.map((item) => ({ ...item }));
    selectedProductFormats = [...config.selectedProductFormats];
    scaleByCategoryMap = { ...config.scaleByCategory };
    scaleSettingsByCategory = Object.fromEntries(
      Object.entries(config.scaleSettingsByCategory).map(
        ([categoryId, settings]) => [categoryId, { ...settings }]
      )
    );
    defaultScaleId = config.defaultScaleId ?? scales[0]?.id ?? 'verbal_5';
    documentTitle = { ...config.documentTitle };
    header = cloneHeader(config.header);
    footerFields = { ...config.footerFields };
    customItems = config.customItems.map((item) => ({ ...item }));
    categoryOrder = [...config.categoryOrder];
    itemOrderByCategory = Object.fromEntries(
      Object.entries(config.itemOrderByCategory).map(
        ([categoryId, itemIds]) => [categoryId, [...itemIds]]
      )
    );
    categoryTitleOverrides = { ...(config.categoryTitleOverrides ?? {}) };
    customCategories = (config.customCategories ?? []).map((cat) => ({
      ...cat,
    }));
    categoryWeights = { ...(config.categoryWeights ?? {}) };
    normalizeOrderState();
    configBytes = undefined;
  }

  function normalizeOrderState() {
    const selectedCategoryIds = Array.from(
      new Set(selected.map((item) => item.categoryId))
    );
    categoryOrder = mergeOrder(categoryOrder, selectedCategoryIds);
    itemOrderByCategory = Object.fromEntries(
      selectedCategoryIds.map((categoryId) => [
        categoryId,
        mergeOrder(
          itemOrderByCategory[categoryId] ?? [],
          selected
            .filter((item) => item.categoryId === categoryId)
            .map((item) => item.itemId)
        ),
      ])
    );
  }

  function acceptText(value: string): boolean {
    if (isConfigText(value)) return true;
    showConfigMessage(strings.messages.inputLimit);
    announce(strings.messages.inputLimit);
    renderEditor();
    return false;
  }

  function remember(config: AppConfig, label: string) {
    // State updates replace arrays/objects; snapshots safely share unchanged data.
    undoStack.push({ config, label });
    if (undoStack.length > MAX_HISTORY) undoStack.shift();
  }

  function commitConfigChange(
    mutator: () => void,
    rerenderEditor = true,
    label: string = strings.history.generic,
    textKey?: string
  ): boolean {
    const before = currentConfig();
    configBytes ??= jsonBytes(before);
    mutator();
    const after = currentConfig();
    if (Object.keys(before).every((key) => before[key as keyof AppConfig] === after[key as keyof AppConfig])) return false;
    if (!textKey) normalizeOrderState();
    const textValue = (config: AppConfig) => textKey === 'document-title' ? config.documentTitle.custom
      : config.header.fields.find(field => field.id === textKey?.split(':')[1])?.[textKey?.startsWith('header-label:') ? 'label' : 'value'] ?? '';
    const nextBytes = textKey ? configBytes + jsonBytes(textValue(after)) - jsonBytes(textValue(before)) : jsonBytes(currentConfig());
    if (nextBytes > CONFIG_LIMITS.bytes || (!textKey && !configWithinLimits(currentConfig()))) {
      restoreConfig(before);
      showConfigMessage(strings.messages.inputLimit);
      announce(strings.messages.inputLimit);
      return false;
    }
    configBytes = nextBytes;
    const now = performance.now();
    if (!textKey || lastTextEdit?.key !== textKey || now - lastTextEdit.time > 1000) remember(before, label);
    lastTextEdit = textKey ? { key: textKey, time: now } : undefined;
    redoStack.length = 0;
    if (rerenderEditor) renderEditor();
    if (previewFrame === undefined) previewFrame = requestAnimationFrame(() => {
      previewFrame = undefined;
      renderA4();
    });
    if (persistTimer) clearTimeout(persistTimer);
    updatePersistenceStatus('pending');
    persistTimer = setTimeout(autoPersist, 250);
    updateHistoryButtons();
    return true;
  }

  function replaceConfig(
    config: AppConfig,
    rememberCurrent = true,
    label: string = strings.history.generic
  ) {
    if (rememberCurrent) {
      remember(currentConfig(), label);
      redoStack.length = 0;
    }
    lastTextEdit = undefined;
    restoreConfig(config);
    renderEditor();
    renderA4();
    autoPersist();
    updateHistoryButtons();
  }

  function undo() {
    lastTextEdit = undefined;
    const previous = undoStack.pop();
    if (!previous) return;
    redoStack.push({
      config: currentConfig(),
      label: previous.label,
    });
    restoreConfig(previous.config);
    renderEditor();
    renderA4();
    autoPersist();
    updateHistoryButtons();
    announce(strings.messages.undoLabeled(previous.label));
  }

  function redo() {
    lastTextEdit = undefined;
    const next = redoStack.pop();
    if (!next) return;
    remember(currentConfig(), next.label);
    restoreConfig(next.config);
    renderEditor();
    renderA4();
    autoPersist();
    updateHistoryButtons();
    announce(strings.messages.redoLabeled(next.label));
  }

  function confirmResetConfig() {
    const defaults = createDefaultConfig(scales[0]?.id ?? 'verbal_5');
    const stored = replaceStoredConfig(defaults);
    if (stored) recoveryNotice?.remove();
    replaceConfig(
      defaults,
      true,
      strings.history.reset
    );
    closeResetConfirm();
    if (!stored) showConfigMessage(strings.messages.storageError);
    announce(stored ? strings.messages.resetDone : strings.messages.storageError);
  }

  function openResetConfirm(event?: Event) {
    resetConfirmReturnFocus = event?.currentTarget instanceof HTMLElement
      ? event.currentTarget
      : document.activeElement instanceof HTMLElement ? document.activeElement : null;
    renderResetConfirmModal(
      resetConfirmModalEl,
      true,
      closeResetConfirm,
      confirmResetConfig
    );

  }

  function closeResetConfirm() {
    renderResetConfirmModal(
      resetConfirmModalEl,
      false,
      closeResetConfirm,
      confirmResetConfig
    );
    requestAnimationFrame(() => {
      const menu = resetConfirmReturnFocus?.closest('details');
      if (menu) menu.open = true;
      resetConfirmReturnFocus?.focus();
      resetConfirmReturnFocus = null;
    });
  }

  function updateHistoryButtons() {
    document
      .querySelectorAll<HTMLButtonElement>(
        '#history-undo, #history-undo-mobile'
      )
      .forEach((button) => {
        button.disabled = undoStack.length === 0;
      });
    document
      .querySelectorAll<HTMLButtonElement>(
        '#history-redo, #history-redo-mobile'
      )
      .forEach((button) => {
        button.disabled = redoStack.length === 0;
      });
  }

  let configMessageTimeout: number | undefined;
  function showConfigMessage(message: string) {
    configMessageEl.classList.remove('config-message--errors');
    configMessageEl.textContent = message;
    configMessageEl.removeAttribute('tabindex');
    configMessageEl.hidden = false;
    if (configMessageTimeout) window.clearTimeout(configMessageTimeout);
    configMessageTimeout = window.setTimeout(() => {
      configMessageEl.hidden = true;
    }, 8000);
  }

  function showImportDiagnostics(
    message: string,
    diagnostics: ConfigDiagnostic[]
  ) {
    if (configMessageTimeout) window.clearTimeout(configMessageTimeout);
    const visible = diagnostics.slice(0, 20);
    const title = document.createElement('strong');
    title.textContent = strings.messages.importErrorsTitle;
    const summary = document.createElement('p');
    summary.textContent = message;
    const list = document.createElement('ul');
    visible.forEach((diagnostic) => {
      const item = document.createElement('li');
      item.textContent = diagnostic.message;
      list.append(item);
    });
    const more = document.createElement('p');
    more.hidden = diagnostics.length <= visible.length;
    more.textContent = strings.messages.importMoreErrors(
      diagnostics.length - visible.length
    );
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'btn btn-small';
    copy.textContent = strings.messages.importCopyErrors;
    copy.addEventListener('click', async () => {
      const text = diagnostics
        .map(({ path, code, message: detail }) => `${path} [${code}] ${detail}`)
        .join('\n');
      try {
        await navigator.clipboard.writeText(text);
        announce(strings.messages.importErrorsCopied);
      } catch {
        announce(message);
      }
    });
    configMessageEl.replaceChildren(title, summary, list, more, copy);
    configMessageEl.classList.add('config-message--errors');
    configMessageEl.tabIndex = -1;
    configMessageEl.hidden = false;
    configMessageEl.focus();
    announce(`${strings.messages.importErrorsTitle} ${message}`);
  }

  function showToast(message: string, kind: 'loading' | 'success' | 'error') {
    if (toastTimer) clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.className = `app-toast app-toast--${kind}`;
    toastEl.hidden = false;
    if (kind !== 'loading') {
      toastTimer = setTimeout(
        () => {
          toastEl.hidden = true;
        },
        kind === 'error' ? 6000 : 3500
      );
    }
  }

  function setSectionCount(
    element: HTMLElement,
    count: number,
    label: (n: number) => string
  ) {
    element.textContent = label(count);
    element.hidden = count === 0;
  }

  function cssEscape(value: string): string {
    return CSS.escape(value);
  }

  function focusDragHandle(selector: string) {
    requestAnimationFrame(() =>
      document.querySelector<HTMLButtonElement>(selector)?.focus()
    );
  }

  function flattenedCategoryItems(
    category: Category
  ): { id: string; label: string; description?: string }[] {
    const items: { id: string; label: string; description?: string }[] = [];
    if (Array.isArray(category.items))
      category.items.forEach((item) =>
        items.push({ id: item.id, label: item.label, description: item.description })
      );
    if (Array.isArray(category.groups))
      category.groups.forEach((group) =>
        group.items.forEach((item) =>
          items.push({ id: item.id, label: item.label, description: item.description })
        )
      );
    return orderByIds(items, itemOrderByCategory[category.id] ?? []);
  }

  function buildExportRows(): ExportRow[] {
    const merged = buildCategoriesWithCustom(
      allActiveCategories(),
      customItems
    );
    const selectedKeys = selectedKeySet();
    const out: ExportRow[] = [];
    merged.forEach((c) => {
      let number = 0;
      flattenedCategoryItems(c).forEach(({ id, label }) => {
        if (!selectedKeys.has(selectionKey(c.id, id))) return;
        number += 1;
        const sId = scaleByCategoryMap[c.id] ?? defaultScaleId;
        const s = applyNumericScaleSettings(
          scaleById(scales, sId),
          scaleSettingsByCategory[c.id]
        );
        out.push({
          categoryId: c.id,
          category: c.title,
          item: label,
          scale: s,
          itemId: id,
          number,
          weight: categoryWeights[c.id],
        });
      });
    });
    return out;
  }

  function buildSelectedSummaries(): SelectedSummary[] {
    const customIds = new Set(customItems.map((ci) => ci.id));
    const merged = buildCategoriesWithCustom(
      allActiveCategories(),
      customItems
    );
    const selectedKeys = selectedKeySet();
    const out: SelectedSummary[] = [];
    merged.forEach((category) => {
      flattenedCategoryItems(category).forEach((item) => {
        if (!selectedKeys.has(selectionKey(category.id, item.id))) return;
        const scale = applyNumericScaleSettings(
          scaleById(scales, scaleByCategoryMap[category.id] ?? defaultScaleId),
          scaleSettingsByCategory[category.id]
        );
        out.push({
          itemId: item.id,
          categoryId: category.id,
          category: category.title,
          item: item.label,
          scaleLabel: scale ? selectedScaleLabel(scale) : strings.labels.scale,
          isCustom: customIds.has(item.id),
        });
      });
    });
    return out;
  }

  function itemIdsOfCategory(categoryId: string): string[] {
    const merged = buildCategoriesWithCustom(
      allActiveCategories(),
      customItems
    );
    const category = merged.find((c) => c.id === categoryId);
    if (!category) return [];
    return flattenedCategoryItems(category).map((item) => item.id);
  }

  function selectedScaleLabel(scale: NonNullable<ExportRow['scale']>): string {
    return scale.kind === 'numeric' && !scale.fixedRange
      ? `${scaleDisplay(scale)} (${normalizeScaleValue(scale)})`
      : scaleDisplay(scale);
  }

  function currentConfig(): AppConfig {
    return {
      format: CONFIG_FORMAT,
      schemaVersion: CONFIG_SCHEMA_VERSION,
      language: currentLanguage,
      selectedItems: selected,
      selectedProductFormats,
      scaleByCategory: scaleByCategoryMap,
      scaleSettingsByCategory,
      defaultScaleId,
      documentTitle,
      header,
      footerFields,
      customItems,
      categoryOrder,
      itemOrderByCategory,
      categoryTitleOverrides,
      customCategories,
      categoryWeights,
    };
  }

  function updatePersistenceStatus(state: 'saved' | 'pending' | 'error' | 'recovery') {
    const status = requireById('persistence-status');
    const message = { saved: strings.messages.storageSaved, pending: strings.messages.storagePending,
      error: strings.messages.storageFailed, recovery: strings.messages.storageRecovery }[state];
    status.dataset.state = state;
    if (status.textContent !== message) status.textContent = message;
  }

  function autoPersist() {
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = undefined;
    if (suppressPersist || getConfigRecovery() !== null) {
      updatePersistenceStatus('recovery');
      return;
    }
    const saved = saveConfig(currentConfig());
    updatePersistenceStatus(saved ? 'saved' : 'error');
    if (!saved) showConfigMessage(strings.messages.storageError);
  }

  function renderEditor(previous?: ReturnType<typeof editorDrafts>) {
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusId = focused?.id;
    const focusContainer = focused?.parentElement?.closest<HTMLElement>('[id]');
    const focusControls = focusContainer ? Array.from(focusContainer.querySelectorAll<HTMLElement>('input, button, select, textarea, a[href]')) : [];
    const focusIndex = focused ? focusControls.indexOf(focused) : -1;
    const { drafts, openCats } = previous ?? editorDrafts();

    renderDocumentTitleForm(documentTitleEl, documentTitle, handlers);
    renderKopfdaten(kopfdatenEl, header, handlers);
    renderFooterFields(footerFieldsEl, footerFields, handlers);
    renderDefaultScaleSelect(
      defaultScaleSelectEl,
      scales,
      defaultScaleId,
      handlers
    );
    requireById('editor-start').hidden = selected.length > 0;
    renderSelectedCounter(counterEl, selected.length);
    setSectionCount(
      criteriaCountEl,
      selected.length,
      strings.labels.sectionCountSelected
    );
    setSectionCount(
      productFormatCountEl,
      selectedProductFormats.length,
      strings.labels.sectionCountFormats
    );
    setSectionCount(
      headerFieldCountEl,
      header.fields.length,
      strings.labels.sectionCountFields
    );
    setSectionCount(
      footerFieldCountEl,
      Object.values(footerFields).filter(Boolean).length,
      strings.labels.sectionCountActive
    );
    renderSelectedList(selectedListEl, buildSelectedSummaries(), handlers);
    renderCategories(
      categoriesEl,
      editorCategories(),
      customItems,
      selectedKeySet(),
      scales,
      scaleByCategoryMap,
      scaleSettingsByCategory,
      defaultScaleId,
      itemOrderByCategory,
      handlers,
      searchQuery,
      true,
      categoryWeights,
      openCats
    );
    const currentProductCategories = productCategories();
    renderProductFormatControls(
      productFormatControlsEl,
      handlers
    );
    if (currentProductCategories.length > 0) {
      renderCategories(
        productFormatCategoriesEl,
        currentProductCategories,
        customItems,
        selectedKeySet(),
        scales,
        scaleByCategoryMap,
        scaleSettingsByCategory,
        defaultScaleId,
        itemOrderByCategory,
        handlers,
        searchQuery, false, {}, openCats
      );
    } else {
      renderView(productFormatCategoriesEl, null);
    }
    renderProductFormatModal(
      productFormatModalEl,
      productFormats,
      new Set(selectedProductFormats),
      productFormatModalOpen,
      productFormatSearchQuery,
      handlers
    );
    const showProductMatches = Boolean(searchQuery.trim() && productFormatCategoriesEl.querySelector('.accordion-header'));
    const empty = categoriesEl.querySelector<HTMLElement>('.search-empty');
    if (empty) empty.hidden = showProductMatches;
    criteriaSearchEl.value = searchQuery;
    clearSelectionEl.disabled = selected.length === 0;

    drafts.forEach(([id, value]) => {
      const input = document.getElementById(id);
      if (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) input.value = value;
    });
    if (focused && !focused.isConnected) {
      const controls = focusContainer?.id ? document.getElementById(focusContainer.id)?.querySelectorAll<HTMLElement>('input, button, select, textarea, a[href]') : null;
      const target = (focusId ? document.getElementById(focusId) : null) ?? (controls && focusIndex >= 0 ? controls[Math.min(focusIndex, controls.length - 1)] : null);
      target?.focus({ preventScroll: true });
    }
  }

  function renderProductFormatModalOnly(focusSearch = false) {
    renderProductFormatModal(
      productFormatModalEl,
      productFormats,
      new Set(selectedProductFormats),
      productFormatModalOpen,
      productFormatSearchQuery,
      handlers
    );
    if (!focusSearch || !productFormatModalOpen) return;

    requestAnimationFrame(() => {
      const searchInput = productFormatModalEl.querySelector<HTMLInputElement>(
        '.product-format-search'
      );
      if (!searchInput) return;
      searchInput.focus();
      const cursorPosition = searchInput.value.length;
      try {
        searchInput.setSelectionRange(cursorPosition, cursorPosition);
      } catch {
        // Some browsers do not expose selection APIs for search inputs.
      }
    });
  }

  function focusProductFormatToggle(categoryId: string) {
    requestAnimationFrame(() => {
      const row = Array.from(
        productFormatModalEl.querySelectorAll<HTMLElement>(
          '.product-format-row'
        )
      ).find((candidate) => candidate.dataset.categoryId === categoryId);
      row?.querySelector<HTMLButtonElement>('button')?.focus();
    });
  }

  function renderSheetContext() {
    const category = activeSheetBlockId
      ? buildCategoriesWithCustom(allActiveCategories(), customItems).find(candidate => candidate.id === activeSheetBlockId) ?? null
      : null;
    const active = Boolean(category && activeSheetBlockId);
    const inspectorHeading = inspectorPane.querySelector<HTMLElement>('.sheet-inspector-header h2');
    const heading = active ? strings.labels.blockInspectorTitle : strings.labels.documentSettingsTitle;
    if (inspectorHeading) inspectorHeading.textContent = heading;
    inspectorDialog.setAttribute('aria-label', heading);
    inspectorEl.hidden = !active;
    documentSettingsEl.hidden = active;
    const visibleIds = Array.from(new Set(buildExportRows().map(row => row.categoryId)));
    renderSheetInspector(inspectorEl, {
      activeCategoryId: category?.id ?? null,
      category,
      items: category ? flattenedCategoryItems(category) : [],
      customItems,
      selectedRefs: selected,
      scales,
      selectedScaleId: category ? scaleByCategoryMap[category.id] ?? defaultScaleId : defaultScaleId,
      numericSettings: category ? scaleSettingsByCategory[category.id] : undefined,
      weight: category ? categoryWeights[category.id] : undefined,
      canMoveUp: category ? visibleIds.indexOf(category.id) > 0 : false,
      canMoveDown: category ? visibleIds.indexOf(category.id) >= 0 && visibleIds.indexOf(category.id) < visibleIds.length - 1 : false,
    }, {
      ...handlers,
      onMoveCategoryUp: id => {
        const index = visibleIds.indexOf(id);
        if (index > 0) handlers.onReorderCategory(id, visibleIds[index - 1]);
      },
      onMoveCategoryDown: id => {
        const index = visibleIds.indexOf(id);
        if (index >= 0 && index < visibleIds.length - 1) handlers.onReorderCategory(id, visibleIds[index + 1]);
      },
      onRemoveBlock: id => {
        if (selectedProductFormats.includes(id)) handlers.onToggleProductFormat(id, false);
        else if (customCategories.some(candidate => candidate.id === id)) handlers.onRemoveCategory(id);
        else handlers.onClearCategory(id);
        closeSheetContext();
      },
    }, closeSheetContext);
  }

  function closeSheetContext() {
    activeSheetBlockId = null;
    if (inspectorDialog.open) inspectorDialog.close();
    renderSheetContext();
    const target = inspectorReturnFocus?.isConnected ? inspectorReturnFocus : document.querySelector<HTMLElement>('.a4-add-area');
    target?.focus({ preventScroll: true });
    inspectorReturnFocus = null;
  }

  function openSheetContext(categoryId: string | null) {
    inspectorReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    activeSheetBlockId = categoryId;
    renderSheetContext();
    if (!inspectorDialog.open) inspectorDialog.showModal();
    requireById<HTMLButtonElement>('sheet-inspector-close').focus();
  }

  function applySheetBlockSettings(categoryId: string, settings: SheetBlockSettings) {
    const scale = scaleById(scales, settings.scaleId);
    if (!scale) return;
    scaleByCategoryMap = { ...scaleByCategoryMap, [categoryId]: settings.scaleId };
    const numeric = scale.kind === 'numeric' && !scale.fixedRange
      ? sanitizeNumericScaleSettings(scale, settings.numericSettings)
      : undefined;
    if (numeric) scaleSettingsByCategory = { ...scaleSettingsByCategory, [categoryId]: numeric };
    else {
      const { [categoryId]: _unused, ...rest } = scaleSettingsByCategory;
      scaleSettingsByCategory = rest;
    }
    const weight = settings.weight;
    if (weight != null && Number.isFinite(weight) && weight > 0)
      categoryWeights = { ...categoryWeights, [categoryId]: Math.min(100, Math.round(weight)) };
    else {
      const { [categoryId]: _unused, ...rest } = categoryWeights;
      categoryWeights = rest;
    }
  }

  function insertSheetBlock(categoryId: string, itemIds: string[], beforeCategoryId: string | null, product: boolean, settings: SheetBlockSettings) {
    const source = product
      ? productFormats.groups.flatMap(group => group.formats.map(format => productFormatToCategory(group, format)))
      : editorCategories();
    const category = buildCategoriesWithCustom(source, customItems).find(candidate => candidate.id === categoryId);
    if (!category) return;
    const allowed = new Set(flattenedCategoryItems(category).map(item => item.id));
    const validIds = itemIds.filter(id => allowed.has(id));
    if (validIds.length === 0) return;
    commitConfigChange(() => {
      if (product && !selectedProductFormats.includes(categoryId))
        selectedProductFormats = [...selectedProductFormats, categoryId];
      selected = [
        ...selected.filter(item => item.categoryId !== categoryId),
        ...validIds.map(itemId => ({ categoryId, itemId })),
      ];
      const visible = new Set(selected.map(item => item.categoryId));
      const order = mergeOrder(categoryOrder, allActiveCategories().map(item => item.id))
        .filter(id => visible.has(id) && id !== categoryId);
      const index = beforeCategoryId ? order.indexOf(beforeCategoryId) : -1;
      order.splice(index < 0 ? order.length : index, 0, categoryId);
      categoryOrder = [...order, ...categoryOrder.filter(id => !order.includes(id))];
      itemOrderByCategory = {
        ...itemOrderByCategory,
        [categoryId]: mergeOrder(itemOrderByCategory[categoryId] ?? [], validIds),
      };
      applySheetBlockSettings(categoryId, settings);
    }, true, strings.history.criterionAdded);
  }

  function renameSheetItem(categoryId: string, itemId: string, value: string) {
    const label = value.trim();
    if (!label || !acceptText(label)) return;
    const source = buildCategoriesWithCustom(allActiveCategories(), customItems)
      .find(category => category.id === categoryId);
    const current = source && flattenedCategoryItems(source).find(item => item.id === itemId);
    if (!current || current.label === label) return;
    commitConfigChange(() => {
      const custom = customItems.some(item => item.id === itemId && item.categoryId === categoryId);
      if (custom) {
        customItems = customItems.map(item => item.id === itemId && item.categoryId === categoryId ? { ...item, label } : item);
      } else {
        const replacementId = `custom_${categoryId}_${crypto.randomUUID()}`;
        customItems = [...customItems, { id: replacementId, label, categoryId, custom: true }];
        selected = selected.map(item => item.categoryId === categoryId && item.itemId === itemId ? { categoryId, itemId: replacementId } : item);
        itemOrderByCategory = {
          ...itemOrderByCategory,
          [categoryId]: (itemOrderByCategory[categoryId] ?? []).map(id => id === itemId ? replacementId : id),
        };
      }
    }, true, strings.history.generic);
  }

  function createSheetArea(title: string, item: string, beforeCategoryId: string | null, settings: SheetBlockSettings) {
    if (!title.trim() || !item.trim() || !acceptText(title) || !acceptText(item)) return;
    const categoryId = `custom_cat_${crypto.randomUUID()}`;
    const itemId = `custom_${categoryId}_${crypto.randomUUID()}`;
    commitConfigChange(() => {
      customCategories = [...customCategories, { id: categoryId, title: title.trim() }];
      customItems = [...customItems, { id: itemId, label: item.trim(), categoryId, custom: true }];
      selected = [...selected, { categoryId, itemId }];
      const visible = new Set(selected.map(value => value.categoryId));
      const order = mergeOrder(categoryOrder, allActiveCategories().map(value => value.id))
        .filter(id => visible.has(id) && id !== categoryId);
      const index = beforeCategoryId ? order.indexOf(beforeCategoryId) : -1;
      order.splice(index < 0 ? order.length : index, 0, categoryId);
      categoryOrder = [...order, ...categoryOrder.filter(id => !order.includes(id))];
      itemOrderByCategory = { ...itemOrderByCategory, [categoryId]: [itemId] };
      applySheetBlockSettings(categoryId, settings);
    }, true, strings.history.categoryAdded);
  }

  function renameSheetDocument(value: string) {
    if (!acceptText(value) || !value.trim()) return;
    commitConfigChange(() => {
      documentTitle = { mode: 'custom', custom: value.trim() };
    }, true, strings.history.generic);
  }

  function moveSheetCriterion(categoryId: string, itemId: string, targetItemId: string, destinationCategoryId = categoryId) {
    if (categoryId === destinationCategoryId) {
      handlers.onReorderItem(categoryId, itemId, targetItemId, 'preview');
      return;
    }
    const categoriesWithCustom = buildCategoriesWithCustom(allActiveCategories(), customItems);
    const source = categoriesWithCustom.find(category => category.id === categoryId);
    const destination = categoriesWithCustom.find(category => category.id === destinationCategoryId);
    const item = source && flattenedCategoryItems(source).find(candidate => candidate.id === itemId);
    if (!item || !destination || !selected.some(ref => ref.categoryId === categoryId && ref.itemId === itemId)) return;
    // Catalog IDs belong to their original category. A moved criterion becomes
    // a custom criterion so strict imports remain valid in the destination.
    const movedId = `custom_${destinationCategoryId}_${crypto.randomUUID()}`;
    const changed = commitConfigChange(() => {
      customItems = [...customItems, { id: movedId, categoryId: destinationCategoryId, label: item.label, description: item.description, custom: true }];
      selected = selected.filter(ref => !(ref.categoryId === categoryId && ref.itemId === itemId));
      selected = [...selected, { categoryId: destinationCategoryId, itemId: movedId }];
      const targetOrder = [...(itemOrderByCategory[destinationCategoryId] ?? [])];
      const targetIndex = targetOrder.indexOf(targetItemId);
      targetOrder.splice(targetIndex < 0 ? targetOrder.length : targetIndex, 0, movedId);
      itemOrderByCategory = { ...itemOrderByCategory, [destinationCategoryId]: targetOrder };
    }, true, strings.history.criterionReordered);
    if (changed) {
      announce(strings.messages.criterionReordered);
      focusDragHandle(`.preview-order-handle[data-order-category="${cssEscape(destinationCategoryId)}"][data-order-item="${cssEscape(movedId)}"]`);
    }
  }

  function renderA4() {
    const editable = mobileView !== 'preview';
    renderPreview(
      a4El,
      buildExportRows(),
      documentTitle,
      header,
      footerFields,
      previewMode,
      editable ? handlers.onRemoveSelected : undefined,
      editable ? moveSheetCriterion : undefined,
      [
        ...buildCategoriesWithCustom(editorCategories(), customItems).map(category => ({
          id: category.id,
          title: category.title,
          items: flattenedCategoryItems(category),
          product: false,
          scaleId: scaleByCategoryMap[category.id] ?? defaultScaleId,
          numericSettings: scaleSettingsByCategory[category.id],
          weight: categoryWeights[category.id],
        })),
        ...productFormats.groups.flatMap(group => group.formats.map(format => {
          const category = buildCategoriesWithCustom([productFormatToCategory(group, format)], customItems)[0];
          return { id: category.id, title: categoryTitleOverrides[category.id] ?? category.title, items: flattenedCategoryItems(category), product: true, group: group.title, scaleId: scaleByCategoryMap[category.id] ?? defaultScaleId, numericSettings: scaleSettingsByCategory[category.id], weight: categoryWeights[category.id] };
        })),
      ],
      selected,
      scales,
      defaultScaleId,
      editable ? insertSheetBlock : undefined,
      editable ? createSheetArea : undefined,
      editable ? id => openSheetContext(id) : undefined,
      editable ? () => openSheetContext(null) : undefined,
      editable ? (id, value) => handlers.onCategoryTitleChange(id, value) : undefined,
      editable ? renameSheetItem : undefined,
      editable ? renameSheetDocument : undefined,
      editable ? handlers.onReorderCategory : undefined
    );
    renderSheetContext();
  }

  function isContentRoute(route: AppRoute): route is ContentPageId {
    return route !== 'generator';
  }

  let editorReturnFocus: HTMLElement | null = null;
  async function renderRoute() {
    const route = routeFromPath(window.location.pathname);
    const renderId = ++routeRenderId;
    updateFooterNav(route);

    workspaceEl.hidden = route !== 'generator';
    contentPageEl.hidden = route === 'generator';
    toolbarActionsEl.hidden = route !== 'generator';
    if (!isContentRoute(route)) {
      updateSeoMetadata(route);
      if (renderId > 1) {
        const target = editorReturnFocus?.isConnected ? editorReturnFocus : document.querySelector<HTMLElement>('.brand');
        target?.focus();
      }
      return;
    }

    renderView(contentPageEl, createElement(ContentMessage));
    try {
      const markdown =
        contentMarkdownCache[route] ?? (await loadContentMarkdown(route));
      contentMarkdownCache[route] = markdown;
      if (signal.aborted || renderId !== routeRenderId) return;
      updateSeoMetadata(route, markdown);
      renderView(contentPageEl, createElement(ContentPage, { pageId: route, markdown }));
      const heading = contentPageEl.querySelector<HTMLElement>('h1');
      if (heading) { heading.tabIndex = -1; heading.focus(); }
      contentPageEl.scrollTo({ top: 0 });
    } catch {
      if (signal.aborted || renderId !== routeRenderId) return;
      renderView(contentPageEl, createElement(ContentMessage, { error: true }));
      contentPageEl.querySelector<HTMLAnchorElement>('a')?.focus();
    }
  }

  function updateFooterNav(route: AppRoute) {
    document
      .querySelectorAll<HTMLAnchorElement>('[data-app-route]')
      .forEach((link) => {
        const linkRoute = link.dataset.appRoute as AppRoute | undefined;
        if (linkRoute && linkRoute === route) {
          link.setAttribute('aria-current', 'page');
        } else {
          link.removeAttribute('aria-current');
        }
      });
  }

  normalizeOrderState();
  renderEditor(session?.draftState);
  renderModeSwitch(modeSwitchEl, previewMode, handlers);
  renderMobileTabs(mobileTabsEl, mobileView, handlers);
  requireById<HTMLButtonElement>('sheet-preview-toggle').addEventListener('click', () => {
    handlers.onMobileViewChange(mobileView === 'preview' ? 'edit' : 'preview');
  }, { signal });
  renderA4();
  autoPersist();
  renderRoute();
  requireById('sheet-inspector-close').addEventListener('click', closeSheetContext, { signal });
  inspectorDialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeSheetContext();
  }, { signal });
  inspectorDialog.addEventListener('click', event => {
    if (event.target !== inspectorDialog) return;
    const bounds = inspectorDialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeSheetContext();
  }, { signal });
  window.addEventListener('pagehide', autoPersist, { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) autoPersist(); }, { signal });
  const recoveryNotice = getConfigRecovery() !== null ? document.createElement('div') : null;
  if (recoveryNotice) {
    recoveryNotice.className = 'recovery-notice';
    recoveryNotice.setAttribute('role', 'alert');
    const message = document.createElement('p');
    message.textContent = strings.messages.recoveryNotice;
    const download = document.createElement('button');
    download.type = 'button'; download.className = 'btn';
    download.textContent = strings.messages.recoveryDownload;
    download.addEventListener('click', downloadConfigRecovery);
    recoveryNotice.append(message, download);
    workspaceEl.before(recoveryNotice);
  }

  try {
    const rawSummary = sessionStorage.getItem(importSummaryKey);
    if (rawSummary) {
      sessionStorage.removeItem(importSummaryKey);
      const summary = JSON.parse(rawSummary) as {
        categories: number;
        criteria: number;
      };
      const message = strings.messages.importedSummary(
        summary.categories,
        summary.criteria
      );
      showConfigMessage(message);
      announce(message);
    }
  } catch {
    /* Import succeeded; the one-time summary is non-critical. */
  }

  function importMatchesCatalog(config: AppConfig): boolean {
    return validateConfigCatalog(config, configCatalog).length === 0;
  }

  function importedCounts(config: AppConfig) {
    return {
      categories: new Set(config.selectedItems.map(({ categoryId }) => categoryId))
        .size,
      criteria: config.selectedItems.length,
    };
  }

  // Toolbar
  const exportJson = (event?: Event) => {
    const trigger = event?.currentTarget;
    const busy = trigger instanceof HTMLElement && trigger.id.startsWith('config-save')
      ? trigger
      : null;
    busy?.setAttribute('aria-busy', 'true');
    try {
      exportConfigJSON(currentConfig());
      showToast(strings.messages.saved, 'success');
      announce(strings.messages.saved);
    } finally {
      busy?.removeAttribute('aria-busy');
    }
  };
  const applyImport = (result: ConfigImportResult) => {
    if (result.status === 'success') {
      const defaults = createDefaultConfig(scales[0]?.id ?? 'verbal_5');
      const changesLanguage = result.config.language !== currentLanguage;
      const confirmMessage = changesLanguage
        ? strings.messages.importConfirmLanguage
        : strings.messages.importConfirm;
      if ((getConfigRecovery() !== null || JSON.stringify(currentConfig()) !== JSON.stringify(defaults)) && !window.confirm(confirmMessage)) return;
      const counts = importedCounts(result.config);
      if (changesLanguage) {
        if (persistLanguage(result.config.language)) {
          suppressPersist = true;
          const stored = replaceStoredConfig(result.config);
          if (stored) {
            recoveryNotice?.remove();
            try {
              sessionStorage.setItem(importSummaryKey, JSON.stringify(counts));
            } catch {
              /* Summary is non-critical. */
            }
            window.history.replaceState(null, '', localizedPath(routeFromPath(location.pathname), result.config.language));
            location.reload();
            return;
          }
          suppressPersist = false;
          persistLanguage(currentLanguage);
        }
        replaceConfig(result.config, true, strings.history.configLoaded);
        showConfigMessage(strings.messages.storageError);
        announce(strings.messages.storageError);
        return;
      }
      const stored = replaceStoredConfig(result.config);
      if (stored) recoveryNotice?.remove();
      replaceConfig(result.config, true, strings.history.configLoaded);
      const message = stored
        ? strings.messages.importedSummary(counts.categories, counts.criteria)
        : strings.messages.storageError;
      showConfigMessage(message);
      announce(message);
      return true;
    } else if (result.status === 'error') {
      if (result.diagnostics?.length)
        showImportDiagnostics(result.message, result.diagnostics);
      else {
        showConfigMessage(result.message);
        announce(result.message);
      }
    }
  };
  contentPageEl.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const exampleButton = event.target.closest<HTMLButtonElement>('[data-example]');
    if (!exampleButton) return;
    const examples = {
      presentation: {
        selectedItems: ['koerpersprache', 'aktivierend', 'sprachlicher_ausdruck']
          .map((itemId) => ({ categoryId: 'praesentation', itemId })),
      },
      podcast: {
        selectedProductFormats: ['podcast'],
        selectedItems: [
          { categoryId: 'podcast', itemId: 'klar-erkennbare-sinnvolle-struktur-der-einzelnen-teile' },
          { categoryId: 'podcast', itemId: 'ausgewogener-anteil-der-einzelnen-sprecher' },
          { categoryId: 'podcast', itemId: 'sauberer-schnitt' },
          { categoryId: 'sachebene', itemId: 'tiefe' },
          { categoryId: 'allgemeine', itemId: 'quellenangaben' },
        ],
      },
      project: {
        selectedItems: [
          { categoryId: 'prozess', itemId: 'planungsunterlagen' },
          { categoryId: 'prozess', itemId: 'nachvollziehbarkeit' },
          { categoryId: 'peer', itemId: 'mitarbeit_gruppe' },
          { categoryId: 'sachebene', itemId: 'tiefe' },
          { categoryId: 'reflexion', itemId: 'tiefe_reflexion' },
        ],
      },
    };
    const choice = examples[exampleButton.dataset.example as keyof typeof examples];
    if (!choice) return;
    const sample = {
      format: CONFIG_FORMAT, schemaVersion: CONFIG_SCHEMA_VERSION, language: currentLanguage,
      ...choice,
    };
    if (applyImport(validateImportedConfig(sample, configCatalog))) {
      window.history.pushState(null, '', localizedPath('generator', currentLanguage));
      void renderRoute();
      handlers.onMobileViewChange('edit');
      document.getElementById('sec-selected-btn')?.focus();
    }
  });
  document
    .querySelectorAll<HTMLButtonElement>('#config-save, #config-save-mobile')
    .forEach((btn) => {
      btn.addEventListener('click', exportJson);
    });
  const configFile = requireById<HTMLInputElement>('config-file');
  let importTrigger: HTMLButtonElement;
  let latestFileSelection = 0;
  configFile.addEventListener('change', async () => {
    const file = configFile.files?.[0];
    if (!file) return;
    configFile.value = ''; // Allow selecting the same project again.
    const selection = ++latestFileSelection;
    const trigger = importTrigger;
    const result = await importConfigJSON(file, configCatalog);
    if (signal.aborted || selection !== latestFileSelection) return;
    applyImport(result);
    if (!configMessageEl.classList.contains('config-message--errors')) {
      (trigger?.closest('[hidden]') ? requireById('sec-selected-btn') : trigger)?.focus();
    }
  }, { signal });
  document
    .querySelectorAll<HTMLButtonElement>('#config-load, #config-load-mobile, #config-load-start')
    .forEach((btn) => {
      btn.addEventListener('click', () => {
        importTrigger = btn;
        configFile.click();
      }, { signal });
    });
  document
    .querySelectorAll<HTMLButtonElement>('#history-undo, #history-undo-mobile')
    .forEach((btn) => {
      btn.addEventListener('click', undo);
    });
  document
    .querySelectorAll<HTMLButtonElement>('#history-redo, #history-redo-mobile')
    .forEach((btn) => {
      btn.addEventListener('click', redo);
    });
  document
    .querySelectorAll<HTMLButtonElement>('#config-reset, #config-reset-mobile')
    .forEach((btn) => {
      btn.addEventListener('click', openResetConfirm);
    });
  updateHistoryButtons();
  criteriaSearchEl.addEventListener('input', () =>
    handlers.onSearchChange(criteriaSearchEl.value)
  );
  clearSelectionEl.addEventListener('click', handlers.onClearSelection);

  document.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    const link = target?.closest<HTMLAnchorElement>('a[data-app-route]');
    if (!link) return;

    const route = link.dataset.appRoute as AppRoute | undefined;
    const path = route ? localizedPath(route, currentLanguage) : null;
    if (!path) return;

    event.preventDefault();
    if (routeFromPath(location.pathname) === 'generator' && route !== 'generator') {
      const infoMenu = link.closest<HTMLDetailsElement>('#header-info-menu');
      editorReturnFocus = infoMenu?.querySelector<HTMLElement>('summary') ?? link;
      if (infoMenu) infoMenu.open = false;
    }
    if (window.location.pathname !== path)
      window.history.pushState(null, '', path);
    renderRoute();
  }, { signal });

  requireById('start-criteria').addEventListener('click', () => {
    const toggle = requireById<HTMLButtonElement>('sec-criteria-btn');
    if (toggle.getAttribute('aria-expanded') !== 'true') toggle.click();
    criteriaSearchEl.focus();
  });
  const languageSwitch = requireById<HTMLSelectElement>('language-switch');
  languageSwitch.disabled = false;

  window.addEventListener('popstate', () => {
    if (languageFromPath(location.pathname) !== currentLanguage) location.reload();
    else void renderRoute();
  }, { signal });

  const exportLabels: Record<ExportFormat, string> = {
    'pdf-print': strings.toolbar.exportPdfPrint,
    'pdf-fillable': strings.toolbar.exportPdfFillable,
    docx: strings.toolbar.exportDocx,
    xlsx: strings.toolbar.exportXlsx,
    odt: strings.toolbar.exportOdt,
  };

  async function exportFormat(fmt: ExportFormat) {
    if (activeExport) return;
    const exportRows = buildExportRows();
    const weightSum = weightedScoreSummary(exportRows)?.totalWeight ?? 0;
    if (
      weightSum > 0 &&
      weightSum !== 100 &&
      !window.confirm(strings.messages.exportWeightWarning(weightSum))
    ) {
      announce(strings.messages.exportCanceled);
      return;
    }
    const operation = Symbol('export');
    activeExport = operation;
    languageSwitch.disabled = true;
    const exportTitle = documentTitleText(documentTitle);
    const exportHeader = header;
    const exportFooter = footerFields;
    const exportMode = previewMode;
    const label = exportLabels[fmt];
    showToast(strings.messages.exporting(label), 'loading');
    announce(strings.messages.exporting(label));
    // Watchdog: never let a hung export lock out all future exports. If the work
    // hasn't settled in 30s, release the lock and surface the error state.
    let settled = false;
    const watchdog = setTimeout(() => {
      if (settled) return;
      settled = true;
      if (activeExport === operation) {
        activeExport = null;
        languageSwitch.disabled = false;
      }
      showToast(strings.messages.exportError(label), 'error');
      announce(strings.messages.exportError(label));
    }, 30_000);
    try {
      if (fmt === 'pdf-print') {
        const { exportPDF } = await import('./export/export-pdf');
        await exportPDF(
          exportRows,
          exportTitle,
          exportHeader,
          exportFooter,
          exportMode
        );
      } else if (fmt === 'pdf-fillable') {
        const { exportFillablePDF } = await import(
          './export/export-pdf-fillable'
        );
        await exportFillablePDF(
          exportRows,
          exportTitle,
          exportHeader,
          exportFooter,
          exportMode
        );
      } else if (fmt === 'docx') {
        const { exportDOCX } = await import('./export/export-docx');
        await exportDOCX(
          exportRows,
          exportTitle,
          exportHeader,
          exportFooter,
          exportMode
        );
      } else if (fmt === 'xlsx') {
        const { exportXLSX } = await import('./export/export-xlsx');
        await exportXLSX(exportRows);
      } else if (fmt === 'odt') {
        const { exportODT } = await import('./export/export-odt');
        await exportODT(
          exportRows,
          exportTitle,
          exportHeader,
          exportFooter,
          exportMode
        );
      }
      if (!settled) {
        showToast(strings.messages.exportSuccess(label), 'success');
        announce(strings.messages.exportSuccess(label));
      }
    } catch (error) {
      console.error('Export fehlgeschlagen', error);
      if (!settled) {
        const message = error instanceof Error && error.name === 'UnsupportedCharactersError' ? error.message : strings.messages.exportError(label);
        showToast(message, 'error');
        announce(message);
      }
    } finally {
      settled = true;
      clearTimeout(watchdog);
      if (activeExport === operation) {
        activeExport = null;
        languageSwitch.disabled = false;
      }
    }
  }

  const exportMenu = document.getElementById(
    'export-menu'
  ) as HTMLDetailsElement | null;
  const exportMenuTrigger = document.getElementById(
    'export-menu-trigger'
  ) as HTMLElement | null;
  const projectMenu = requireById<HTMLDetailsElement>('project-menu');
  const projectMenuTrigger = projectMenu.querySelector<HTMLElement>('summary');
  const infoMenu = requireById<HTMLDetailsElement>('header-info-menu');
  const closeExportMenu = (restoreFocus = false) => {
    exportMenu?.removeAttribute('open');
    if (restoreFocus) exportMenuTrigger?.focus({ preventScroll: true });
  };
  const openExportMenu = () => {
    if (!exportMenu) return;
    exportMenu.setAttribute('open', '');
    requestAnimationFrame(() =>
      exportMenu.querySelector<HTMLButtonElement>('.menu-item')?.focus()
    );
  };
  exportMenu?.addEventListener('toggle', () => {
    exportMenuTrigger?.setAttribute('aria-expanded', String(exportMenu.open));
    if (exportMenu.open)
      requestAnimationFrame(() =>
        exportMenu.querySelector<HTMLButtonElement>('.menu-item')?.focus()
      );
  });
  exportMenu?.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    closeExportMenu(true);
  });
  projectMenu.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    projectMenu.open = false;
    projectMenuTrigger?.focus();
  }, { signal });
  for (const menu of [infoMenu]) {
    menu.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      menu.open = false;
      menu.querySelector<HTMLElement>('summary')?.focus();
    }, { signal });
    menu.addEventListener('toggle', () => {
      menu.querySelector('summary')?.setAttribute('aria-expanded', String(menu.open));
    }, { signal });
  }
  const menus = [projectMenu, infoMenu, exportMenu].filter((menu): menu is HTMLDetailsElement => !!menu);
  for (const menu of menus) {
    menu.addEventListener('focusout', (event) => {
      const next = event.relatedTarget;
      if (next instanceof Node && menu.contains(next)) return;
      menu.open = false;
    }, { signal });
  }
  const closeOtherMenus = (except?: HTMLDetailsElement) => {
    for (const menu of menus) if (menu !== except) menu.open = false;
  };
  for (const menu of menus) {
    menu.querySelector('summary')?.addEventListener('click', () => closeOtherMenus(menu), { signal });
    menu.addEventListener('toggle', () => { if (menu.open) closeOtherMenus(menu); }, { signal });
  }
  document.addEventListener('keydown', event => {
    if (event.altKey && event.key.toLowerCase() === 'e') closeOtherMenus(exportMenu ?? undefined);
  }, { signal });
  const dialogObserver = new MutationObserver(records => {
    if (records.some(record => record.target instanceof HTMLDialogElement && record.target.open)) closeOtherMenus();
  });
  dialogObserver.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  signal.addEventListener('abort', () => dialogObserver.disconnect(), { once: true });
  document.addEventListener('pointerdown', (event) => {
    if (!(event.target instanceof Node)) return;
    if (event.target instanceof Element && event.target.closest('dialog[open]')) return;
    if (!projectMenu.contains(event.target)) projectMenu.open = false;
    if (!infoMenu.contains(event.target)) infoMenu.open = false;
    if (exportMenu && !exportMenu.contains(event.target)) closeExportMenu();
    if (!languageSwitch.contains(event.target)) languageSwitch.blur();
  }, { signal });

  document
    .querySelectorAll<HTMLButtonElement>('[data-export-format]')
    .forEach((btn) => {
      btn.addEventListener('click', () => {
        const scrollY = window.scrollY;
        const pane = document.querySelector<HTMLElement>('.preview-pane');
        const paneTop = pane?.scrollTop ?? 0;
        closeExportMenu(true);
        exportFormat(btn.dataset.exportFormat as ExportFormat);
        requestAnimationFrame(() => {
          window.scrollTo({ top: scrollY });
          if (pane) pane.scrollTop = paneTop;
        });
      });
    });

  setupSectionToggles();
  setupKeyboardShortcuts(exportJson, openExportMenu, undo, redo, signal);
  if (session && routeFromPath(location.pathname) === 'generator') languageSwitch.focus();
}

// Section ids open by default on first load (no persisted state yet).
const DEFAULT_OPEN_SECTIONS = ['criteria', 'selected'];

// Wires the collapse/expand toggles on the editor blocks. Sections are built
// once in GeneratorShell, so this is a one-time DOM-state setup: child re-renders
// happen inside the panels and never touch the toggle state. State persists to
// localStorage (bbk:sections) and is restored here on load.
function setupSectionToggles(): void {
  const sections = Array.from(
    document.querySelectorAll<HTMLElement>('[data-section-id]')
  );
  const state = loadSectionState(DEFAULT_OPEN_SECTIONS);

  for (const section of sections) {
    const id = section.dataset.sectionId!;
    const toggle = section.querySelector<HTMLButtonElement>('.section-toggle');
    const panel = section.querySelector<HTMLElement>('.editor-section-panel');
    if (!toggle || !panel) continue;

    const apply = (open: boolean) => {
      toggle.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
    };
    apply(state[id] ?? false);

    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      apply(open);
      state[id] = open;
      saveSectionState(state);
    });
  }
}

installSafariPrintLayout();
focusVisiblePolyfill();
if (location.pathname === '/') {
  try {
    const savedLanguage = localStorage.getItem('bbk:lang') as LanguageCode;
    if (LANGUAGE_CODES.includes(savedLanguage) && savedLanguage !== 'de') {
      history.replaceState(null, '', localizedPath('generator', savedLanguage));
    }
  } catch {
    // Keep the canonical German route when browser storage is unavailable.
  }
}
setLanguage(languageFromPath(location.pathname));
void bootstrap();
