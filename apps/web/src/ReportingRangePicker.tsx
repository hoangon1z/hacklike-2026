import { useEffect, useRef, useState } from "react";
import {
  defaultFilter,
  displayTime,
  localTime,
  presets,
  presetRange,
  ReportingFilter,
  REPORT_TZ,
  timestamp,
  validLocal,
} from "./reporting";
type StoredRange = { name: string; from: string; to: string };
function readRanges(key: string): StoredRange[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value)
      ? value.filter(
          (item): item is StoredRange =>
            !!item &&
            typeof item.name === "string" &&
            typeof item.from === "string" &&
            typeof item.to === "string" &&
            !!localTime(item.from) &&
            !!localTime(item.to),
        )
      : [];
  } catch {
    return [];
  }
}
function Calendar({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const [month, setMonth] = useState(value.slice(0, 7));
  useEffect(() => {
    setMonth(value.slice(0, 7));
  }, [value]);
  const date = new Date(month + "-01T00:00:00Z"),
    year = date.getUTCFullYear(),
    monthIndex = date.getUTCMonth();
  const count = new Date(
    Date.UTC(year < 100 ? 2000 : year, monthIndex + 1, 0),
  ).getUTCDate();
  const blanks = (date.getUTCDay() + 6) % 7;
  return (
    <div className="bi-calendar" aria-label={label}>
      <input
        type="month"
        aria-label={`Tháng lịch ${label}`}
        value={month}
        onChange={(e) => {
          if (/^\d{4}-\d{2}$/.test(e.target.value)) setMonth(e.target.value);
        }}
      />
      <div className="bi-calendar-grid">
        {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
          <span key={d}>{d}</span>
        ))}
        {Array.from(
          { length: Number.isFinite(blanks) ? blanks : 0 },
          (_, i) => (
            <span key={`blank${i}`} />
          ),
        )}
        {Array.from({ length: Number.isFinite(count) ? count : 0 }, (_, i) => {
          const day = `${month}-${String(i + 1).padStart(2, "0")}`;
          return (
            <button
              type="button"
              key={day}
              aria-label={`${label} ${day}`}
              aria-pressed={value.slice(0, 10) === day}
              onClick={() => onChange(day + value.slice(10))}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
export function ReportingRangePicker({
  filter,
  onApply,
  onClose,
}: {
  filter: ReportingFilter;
  onApply: (filter: ReportingFilter) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    [draft, setDraft] = useState(filter),
    [from, setFrom] = useState(localTime(filter.from)),
    [to, setTo] = useState(localTime(filter.to));
  const [saved, setSaved] = useState(() => readRanges("bi-saved")),
    [recent] = useState(() => readRanges("bi-recent")),
    [name, setName] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    ref.current?.showModal();
    return () => ref.current?.close();
  }, []);
  const choose = (range: { from: string; to: string }) => {
    setFrom(localTime(range.from));
    setTo(localTime(range.to));
    setError("");
  };
  const apply = () => {
    if (
      !validLocal(from) ||
      !validLocal(to) ||
      new Date(timestamp(from)) > new Date(timestamp(to))
    ) {
      setError(
        "Nhập ngày giờ hợp lệ; thời điểm bắt đầu phải trước hoặc bằng thời điểm kết thúc.",
      );
      return;
    }
    if (
      draft.compare === "custom" &&
      (!validLocal(localTime(draft.compareFrom)) ||
        !validLocal(localTime(draft.compareTo)) ||
        new Date(draft.compareFrom) > new Date(draft.compareTo))
    ) {
      setError("Khoảng so sánh không hợp lệ.");
      return;
    }
    const next = {
      ...draft,
      from: timestamp(from),
      to: timestamp(to),
      tz: REPORT_TZ,
    };
    const item = {
      name: `${displayTime(next.from)} → ${displayTime(next.to)}`,
      from: next.from,
      to: next.to,
    };
    try {
      localStorage.setItem(
        "bi-recent",
        JSON.stringify(
          [
            item,
            ...recent.filter((r) => r.from !== item.from || r.to !== item.to),
          ].slice(0, 6),
        ),
      );
    } catch {
      /* Storage may be disabled. */
    }
    onApply(next);
  };
  return (
    <dialog
      ref={ref}
      className="bi-range-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      aria-labelledby="bi-range-title"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          apply();
        }}
      >
        <header>
          <h3 id="bi-range-title">Khoảng thời gian báo cáo</h3>
          <button
            type="button"
            className="secondary"
            aria-label="Đóng bộ lọc"
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <div className="bi-range-body">
          <aside>
            <h4>Chọn nhanh</h4>
            {presets.map(([key, label]) => (
              <button
                type="button"
                key={key}
                onClick={() => choose(presetRange(key))}
              >
                {label}
              </button>
            ))}
            <h4>Đã lưu</h4>
            {saved.length ? (
              saved.map((range, i) => (
                <button type="button" key={i} onClick={() => choose(range)}>
                  {range.name}
                </button>
              ))
            ) : (
              <small>Chưa có khoảng đã lưu.</small>
            )}
            <h4>Gần đây</h4>
            {recent.map((range, i) => (
              <button type="button" key={i} onClick={() => choose(range)}>
                {range.name}
              </button>
            ))}
          </aside>
          <main>
            <p className="bi-timezone">
              Múi giờ: {REPORT_TZ} · UTC+07:00 · Chính xác đến giây
            </p>
            <div className="bi-range-calendars">
              <section>
                <label>
                  Từ thời điểm
                  <input
                    required
                    type="datetime-local"
                    step="1"
                    value={from}
                    onChange={(e) =>
                      setFrom(
                        e.target.value.length === 16
                          ? e.target.value + ":00"
                          : e.target.value,
                      )
                    }
                  />
                </label>
                <Calendar value={from} onChange={setFrom} label="Bắt đầu" />
              </section>
              <section>
                <label>
                  Đến hết giây
                  <input
                    required
                    type="datetime-local"
                    step="1"
                    value={to}
                    onChange={(e) =>
                      setTo(
                        e.target.value.length === 16
                          ? e.target.value + ":00"
                          : e.target.value,
                      )
                    }
                  />
                </label>
                <Calendar value={to} onChange={setTo} label="Kết thúc" />
              </section>
            </div>
            <label>
              So sánh
              <select
                value={draft.compare}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    compare: e.target.value,
                    compareFrom: draft.compareFrom || timestamp(from),
                    compareTo: draft.compareTo || timestamp(to),
                  })
                }
              >
                <option value="none">Không so sánh</option>
                <option value="previous">Khoảng liền trước cùng độ dài</option>
                <option value="yesterday">Cùng giờ hôm trước</option>
                <option value="week">Cùng giờ tuần trước</option>
                <option value="month">Cùng khoảng tháng trước</option>
                <option value="year">Cùng khoảng năm trước</option>
                <option value="custom">Khoảng so sánh tùy chọn</option>
              </select>
            </label>
            {draft.compare === "custom" && (
              <div className="bi-range-calendars">
                <label>
                  So sánh từ
                  <input
                    required
                    type="datetime-local"
                    step="1"
                    value={
                      draft.compareFrom ? localTime(draft.compareFrom) : ""
                    }
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        compareFrom: timestamp(e.target.value),
                      })
                    }
                  />
                </label>
                <label>
                  So sánh đến hết giây
                  <input
                    required
                    type="datetime-local"
                    step="1"
                    value={draft.compareTo ? localTime(draft.compareTo) : ""}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        compareTo: timestamp(e.target.value),
                      })
                    }
                  />
                </label>
              </div>
            )}
            <small>
              Dịch tháng/năm sẽ dùng ngày cuối tháng đích nếu ngày gốc không tồn
              tại.
            </small>
            <div className="bi-save-range">
              <input
                aria-label="Tên khoảng thời gian"
                placeholder="Tên khoảng muốn lưu"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button
                type="button"
                className="secondary"
                disabled={
                  !name.trim() ||
                  !validLocal(from) ||
                  !validLocal(to) ||
                  from > to
                }
                onClick={() => {
                  const next = [
                    {
                      name: name.trim(),
                      from: timestamp(from),
                      to: timestamp(to),
                    },
                    ...saved,
                  ].slice(0, 20);
                  try {
                    localStorage.setItem("bi-saved", JSON.stringify(next));
                    setSaved(next);
                    setName("");
                  } catch {
                    setError("Trình duyệt không cho lưu khoảng thời gian.");
                  }
                }}
              >
                Lưu khoảng
              </button>
            </div>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </main>
        </div>
        <footer>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              const reset = defaultFilter();
              setDraft(reset);
              choose(reset);
            }}
          >
            Đặt lại
          </button>
          <span />
          <button type="button" className="secondary" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" className="primary">
            Áp dụng
          </button>
        </footer>
      </form>
    </dialog>
  );
}
