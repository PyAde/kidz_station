import { useEffect, useId, useRef, useState } from "react";

// Dropdown pilihan toko dengan pola listbox ARIA: tombol pemicu + daftar opsi.
// Dipakai di detail produk; data toko berasal dari stok_per_toko API publik.

function StockBadge({ jumlah }) {
  return jumlah > 0 ? (
    <span className="stock-badge">{jumlah} tersedia</span>
  ) : (
    <span className="stock-badge stock-badge-empty">Stok habis</span>
  );
}

export function IconPin() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"
      />
    </svg>
  );
}

function IconChevron() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m6 9 6 6 6-6"
      />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m5 12.5 4.5 4.5L19 7.5"
      />
    </svg>
  );
}

export default function StoreStockPicker({ stores, value, onChange, labelId }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const baseId = useId();
  const listId = `${baseId}-list`;
  const optionId = (i) => `${baseId}-opt-${i}`;

  const selectedIndex = Math.max(
    0,
    stores.findIndex((t) => t.id_lokasi === value),
  );
  const selected = stores[selectedIndex];

  // Tutup saat klik di luar komponen.
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Fokus ke daftar saat terbuka dan jaga opsi aktif tetap terlihat.
  useEffect(() => {
    if (!open) return;
    listRef.current?.focus();
    document
      .getElementById(optionId(active))
      ?.scrollIntoView({ block: "nearest" });
  }, [open, active]); // eslint-disable-line react-hooks/exhaustive-deps

  const buka = (index = selectedIndex) => {
    setActive(index);
    setOpen(true);
  };
  const tutup = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };
  const pilih = (index) => {
    onChange(stores[index].id_lokasi);
    tutup();
  };

  const onButtonKey = (e) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      buka(
        e.key === "ArrowUp"
          ? Math.max(0, selectedIndex - 1)
          : selectedIndex,
      );
    }
  };

  const onListKey = (e) => {
    const last = stores.length - 1;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((i) => Math.min(last, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(last);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        pilih(active);
        break;
      case "Escape":
        e.preventDefault();
        tutup();
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
    }
  };

  return (
    <div className="store-picker" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="store-picker-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={`${labelId} ${baseId}-value`}
        onClick={() => (open ? setOpen(false) : buka())}
        onKeyDown={onButtonKey}
      >
        <span className="store-picker-icon">
          <IconPin />
        </span>
        <span className="store-picker-text" id={`${baseId}-value`}>
          <span className="store-picker-caption">Toko dipilih</span>
          <span className="store-picker-name">{selected.nama_lokasi}</span>
        </span>
        <StockBadge jumlah={selected.stok_tersedia} />
        <span className={`store-picker-chevron ${open ? "is-open" : ""}`}>
          <IconChevron />
        </span>
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex="-1"
          className="store-picker-list"
          aria-labelledby={labelId}
          aria-activedescendant={optionId(active)}
          onKeyDown={onListKey}
        >
          {stores.map((t, i) => {
            const isSelected = i === selectedIndex;
            return (
              <li
                key={t.id_lokasi}
                id={optionId(i)}
                role="option"
                aria-selected={isSelected}
                className={`store-option ${i === active ? "is-active" : ""} ${
                  isSelected ? "is-selected" : ""
                }`}
                onPointerEnter={() => setActive(i)}
                onClick={() => pilih(i)}
              >
                <span className="store-option-check">
                  {isSelected && <IconCheck />}
                </span>
                <span className="store-option-text">
                  <span className="store-option-name">{t.nama_lokasi}</span>
                  <span className="store-option-address">
                    {t.alamat_lokasi}
                  </span>
                </span>
                <StockBadge jumlah={t.stok_tersedia} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
