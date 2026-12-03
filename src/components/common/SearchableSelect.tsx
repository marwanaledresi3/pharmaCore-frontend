import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, X } from 'lucide-react';
import { matchesSearchQuery } from '../../utils/search';

export interface SearchableSelectOption {
  value: string;
  label: string;
  searchText?: string;
}

interface Props {
  value: string;
  options: SearchableSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  required?: boolean;
  disabled?: boolean;
  allowClear?: boolean;
}

const MAX_VISIBLE_OPTIONS = 50;

export const SearchableSelect: React.FC<Props> = ({
  value,
  options,
  onChange,
  placeholder = 'اختر عنصراً',
  searchPlaceholder = 'ابحث بالاسم أو الوصف...',
  emptyMessage = 'لا توجد نتائج مطابقة',
  required = false,
  disabled = false,
  allowClear = false,
}) => {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [popupStyle, setPopupStyle] = useState<React.CSSProperties>();

  const selected = options.find((option) => option.value === value);
  const filteredOptions = useMemo(
    () => options.filter((option) =>
      matchesSearchQuery(query, `${option.label} ${option.searchText || ''}`)
    ),
    [options, query]
  );
  const visibleOptions = filteredOptions.slice(0, MAX_VISIBLE_OPTIONS);

  useEffect(() => {
    inputRef.current?.setCustomValidity(
      required && !value ? 'يرجى اختيار نتيجة من قائمة البحث' : ''
    );
  }, [required, value]);

  useEffect(() => {
    if (!isOpen) return;

    const updatePopupPosition = () => {
      const rect = inputRef.current?.getBoundingClientRect();
      if (!rect) return;

      const availableBelow = window.innerHeight - rect.bottom - 12;
      const availableAbove = rect.top - 12;
      const placeAbove = availableBelow < 180 && availableAbove > availableBelow;
      const maxHeight = Math.max(
        100,
        Math.min(280, placeAbove ? availableAbove : availableBelow)
      );
      const width = Math.min(rect.width, window.innerWidth - 16);
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));

      setPopupStyle({
        position: 'fixed',
        zIndex: 100,
        left,
        width,
        maxHeight,
        top: placeAbove ? rect.top - maxHeight - 4 : rect.bottom + 4,
      });
    };

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !popupRef.current?.contains(target)) {
        setIsOpen(false);
      }
    };

    updatePopupPosition();
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('resize', updatePopupPosition);
    window.addEventListener('scroll', updatePopupPosition, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('resize', updatePopupPosition);
      window.removeEventListener('scroll', updatePopupPosition, true);
    };
  }, [isOpen]);

  const choose = (optionValue: string) => {
    onChange(optionValue);
    setQuery('');
    setIsOpen(false);
  };

  return (
    <>
      <div ref={rootRef} className="relative">
        <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={id}
          autoComplete="off"
          required={required}
          disabled={disabled}
          value={isOpen ? query : selected?.label || query}
          onFocus={() => {
            if (value) setQuery('');
            setIsOpen(true);
          }}
          onChange={(event) => {
            if (value) onChange('');
            setQuery(event.target.value);
            setIsOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setIsOpen(false);
            } else if (event.key === 'Enter' && isOpen) {
              event.preventDefault();
              if (visibleOptions[0]) choose(visibleOptions[0].value);
            }
          }}
          placeholder={isOpen ? searchPlaceholder : placeholder}
          className="w-full rounded-lg border border-slate-300 bg-white pr-8 pl-8 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none disabled:bg-slate-50"
        />
        {(value || query) && !disabled && (
          <button
            type="button"
            aria-label="مسح البحث أو الاختيار"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              choose('');
              setIsOpen(true);
              inputRef.current?.focus();
            }}
            className="absolute left-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isOpen && popupStyle && createPortal(
        <div
          ref={popupRef}
          id={id}
          role="listbox"
          style={popupStyle}
          className="overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl"
        >
          {allowClear && (
            <button
              type="button"
              role="option"
              aria-selected={!value}
              onClick={() => choose('')}
              className="w-full rounded-lg px-3 py-2 text-right text-xs text-slate-600 hover:bg-slate-50"
            >
              بدون اختيار
            </button>
          )}
          {visibleOptions.length === 0 ? (
            <p className="px-3 py-3 text-center text-xs text-slate-500">{emptyMessage}</p>
          ) : (
            visibleOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={option.value === value}
                onClick={() => choose(option.value)}
                className={`w-full rounded-lg px-3 py-2 text-right text-xs hover:bg-emerald-50 ${
                  option.value === value ? 'bg-emerald-50 font-bold text-emerald-800' : 'text-slate-700'
                }`}
              >
                {option.label}
              </button>
            ))
          )}
          {filteredOptions.length > MAX_VISIBLE_OPTIONS && (
            <p className="px-3 py-2 text-center text-[10px] text-slate-500">
              تظهر أول {MAX_VISIBLE_OPTIONS} نتيجة — أضف كلمات للبحث لتضييق النتائج
            </p>
          )}
        </div>,
        document.body
      )}
    </>
  );
};
