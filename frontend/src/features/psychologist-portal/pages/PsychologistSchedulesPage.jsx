import React, { useState, useMemo } from 'react';
import {
  Clock,
  Plus,
  Trash,
  Info,
  CheckCircle,
  WarningCircle,
} from '@phosphor-icons/react';
import Button from '../../../components/common/Button';
import Badge from '../../../components/common/Badge';
import {
  usePsychologistPortal,
  DAY_OF_WEEK_LIST,
  computeEndTime,
} from '../context/PsychologistPortalContext';
import {
  COUNSELING_DURATION_MINUTES,
  SLOT_BUFFER_MINUTES,
  MIN_LEAD_TIME_HOURS,
} from '../../../data/specialties';

export default function PsychologistSchedulesPage() {
  const {
    schedules,
    addScheduleSlot,
    toggleScheduleSlot,
    deleteScheduleSlot,
  } = usePsychologistPortal();

  const [selectedDay, setSelectedDay] = useState(1); // 1 = Senin .. 7 = Minggu
  const [newStartTime, setNewStartTime] = useState('10:00');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const slotsByDay = useMemo(() => {
    const grouped = {};
    for (const d of DAY_OF_WEEK_LIST) {
      grouped[d.value] = schedules
        .filter((s) => s.day_of_week === d.value)
        .sort((a, b) => a.start_time.localeCompare(b.start_time));
    }
    return grouped;
  }, [schedules]);

  const activeDaySlots = slotsByDay[selectedDay] || [];
  const selectedDayMeta = DAY_OF_WEEK_LIST.find((d) => d.value === selectedDay);
  const previewEndTime = computeEndTime(newStartTime);

  const handleAddSlot = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });
    const res = await addScheduleSlot(selectedDay, newStartTime);
    if (!res.ok) {
      setFeedback({ type: 'error', message: res.error });
      return;
    }
    setFeedback({
      type: 'success',
      message: `Slot ${res.slot.start_time.replace(':', '.')}–${res.slot.end_time.replace(':', '.')} WIB berhasil ditambahkan untuk hari ${selectedDayMeta.full}.`,
    });
  };

  const handleToggleSlot = async (slotId) => {
    setFeedback({ type: '', message: '' });
    const res = await toggleScheduleSlot(slotId);
    if (!res.ok) {
      setFeedback({ type: 'error', message: res.error });
    }
  };

  return (
    <div className="space-y-6">
      {/* System Schedule Rules Banner (PRD OQ-02 & OQ-03) */}
      <section className="rounded-[24px] bg-humind-primary-50/80 border border-humind-primary-100 p-4 sm:p-5 flex items-start gap-3">
        <Info weight="duotone" className="w-5 h-5 text-humind-cobalt shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 text-xs text-humind-neutral-700 leading-relaxed">
          <p className="font-semibold text-humind-ink">
            Aturan Slot Praktik Rutin (`psychologist_schedules`)
          </p>
          <p>
            Klien hanya dapat memesan tanggal pada slot kosong yang Anda buka di sini. Durasi sesi otomatis terkunci{' '}
            <strong className="text-humind-ink">{COUNSELING_DURATION_MINUTES} menit</strong>, jeda antar-slot aktif minimal{' '}
            <strong className="text-humind-ink">{SLOT_BUFFER_MINUTES} menit</strong>, dan batas pemesanan klien minimal{' '}
            <strong className="text-humind-ink">{MIN_LEAD_TIME_HOURS} jam</strong> sebelum sesi dimulai.
          </p>
        </div>
      </section>

      {/* Day Selector Pills (1=Senin .. 7=Minggu) */}
      <section className="bg-white rounded-[26px] p-4 sm:p-5 border border-humind-neutral-200/75">
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2" role="tablist" aria-label="Pilih hari praktik">
          {DAY_OF_WEEK_LIST.map((day) => {
            const active = selectedDay === day.value;
            const activeCount = (slotsByDay[day.value] || []).filter((s) => s.is_active).length;
            return (
              <button
                key={day.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedDay(day.value);
                  setFeedback({ type: '', message: '' });
                }}
                className={`p-3 rounded-2xl text-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                  active
                    ? 'bg-humind-cobalt text-white shadow-soft'
                    : 'bg-humind-surface text-humind-ink hover:bg-humind-primary-50'
                }`}
              >
                <p className="text-xs font-semibold">{day.short}</p>
                <p
                  className={`text-[11px] mt-1 tabular-nums-clean ${
                    active ? 'text-humind-lime font-semibold' : 'text-humind-neutral-500'
                  }`}
                >
                  {activeCount} slot
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Editor Grid */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Slots for Selected Day */}
        <div className="xl:col-span-7 min-w-0 bg-white rounded-[26px] p-5 sm:p-6 border border-humind-neutral-200/75 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-humind-ink">
                Slot Hari {selectedDayMeta?.full}
              </h2>
              <p className="text-xs text-humind-neutral-500 mt-0.5">
                Nonaktifkan sementara jika sedang jeda tanpa perlu menghapus jadwal rutin.
              </p>
            </div>
            <Badge variant="primary" size="sm">
              {activeDaySlots.filter((s) => s.is_active).length} Aktif
            </Badge>
          </div>

          {feedback.message && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`p-3.5 rounded-2xl text-xs font-medium flex items-start gap-2.5 ${
                feedback.type === 'error'
                  ? 'bg-[#FFF6F6] border border-rose-200 text-rose-700'
                  : 'bg-humind-wellness-50 border border-humind-wellness-100 text-humind-wellness-700'
              }`}
            >
              {feedback.type === 'error' ? (
                <WarningCircle weight="duotone" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <CheckCircle weight="duotone" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {activeDaySlots.length > 0 ? (
            <div className="space-y-2.5">
              {activeDaySlots.map((slot) => (
                <div
                  key={slot.id}
                  className={`p-4 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
                    slot.is_active
                      ? 'bg-humind-surface border-humind-neutral-200/70'
                      : 'bg-white border-dashed border-humind-neutral-200 opacity-70'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        slot.is_active
                          ? 'bg-white text-humind-cobalt shadow-sm'
                          : 'bg-humind-surface text-humind-neutral-400'
                      }`}
                    >
                      <Clock weight="duotone" className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-humind-ink tabular-nums-clean">
                        {slot.start_time.replace(':', '.')} – {slot.end_time.replace(':', '.')} WIB
                      </p>
                      <p className="text-[11px] text-humind-neutral-500">
                        Durasi {COUNSELING_DURATION_MINUTES} menit ·{' '}
                        {slot.is_active ? 'Terbuka untuk booking' : 'Ditutup sementara'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={slot.is_active}
                      aria-label={`Ubah status slot ${slot.start_time}`}
                      onClick={() => handleToggleSlot(slot.id)}
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                        slot.is_active ? 'bg-humind-cobalt' : 'bg-humind-neutral-300'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                          slot.is_active ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteScheduleSlot(slot.id)}
                      aria-label={`Hapus slot ${slot.start_time}`}
                      className="w-9 h-9 rounded-xl text-humind-neutral-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors"
                    >
                      <Trash weight="duotone" className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-humind-surface p-8 text-center space-y-1.5">
              <p className="text-sm font-semibold text-humind-ink">
                Belum ada slot praktik di hari {selectedDayMeta?.full}
              </p>
              <p className="text-xs text-humind-neutral-500">
                Tambahkan jam mulai di panel kanan jika ingin membuka praktik pada hari ini.
              </p>
            </div>
          )}
        </div>

        {/* Right 5 Cols: Add Slot Form */}
        <div className="xl:col-span-5 min-w-0 bg-white rounded-[26px] p-5 sm:p-6 border border-humind-neutral-200/75 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-humind-ink">
              Tambah Slot Baru ({selectedDayMeta?.full})
            </h3>
            <p className="text-xs text-humind-neutral-500 mt-0.5">
              Jam selesai otomatis dihitung +{COUNSELING_DURATION_MINUTES} menit.
            </p>
          </div>

          <form onSubmit={handleAddSlot} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="slot-start-time" className="block text-xs font-semibold text-humind-ink">
                Jam Mulai (WIB)
              </label>
              <input
                id="slot-start-time"
                type="time"
                value={newStartTime}
                onChange={(e) => {
                  setNewStartTime(e.target.value);
                  if (feedback.type === 'error') setFeedback({ type: '', message: '' });
                }}
                required
                className="w-full px-4 py-3 rounded-xl border border-humind-neutral-200 bg-white text-sm font-semibold text-humind-ink tabular-nums-clean focus:outline-none focus:ring-2 focus:ring-humind-cobalt"
              />
            </div>

            <div className="p-3.5 rounded-2xl bg-humind-surface flex items-center justify-between text-xs">
              <span className="text-humind-neutral-600">Pratinjau rentang sesi</span>
              <span className="font-semibold text-humind-cobalt tabular-nums-clean">
                {newStartTime.replace(':', '.')} – {previewEndTime.replace(':', '.')} WIB
              </span>
            </div>

            <Button type="submit" variant="ink" size="md" iconLeft={Plus} className="w-full">
              Tambahkan Slot {selectedDayMeta?.full}
            </Button>
          </form>

          <div className="pt-3 border-t border-humind-neutral-100 space-y-1.5 text-[11px] text-humind-neutral-500 leading-relaxed">
            <p className="font-semibold text-humind-neutral-700">Catatan Buffer Time:</p>
            <p>
              Sistem otomatis menolak slot baru jika berjarak kurang dari{' '}
              <strong>{SLOT_BUFFER_MINUTES} menit</strong> dari slot aktif lainnya di hari yang sama, agar Anda punya waktu rehat & menulis rangkuman.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
