import React, { useState, useRef, useMemo } from "react";
import "temporal-polyfill/global";
import Calendar, { CalendarRef } from "@fullcalendar/react";
import { plugins } from "@fullcalendar/react/all";
import "@fullcalendar/react/skeleton.css";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { Link } from "@inertiajs/react";
import {
    ChevronLeft,
    ChevronRight,
    Calendar as CalendarIcon,
} from "lucide-react";

export type EventType = "ruangan" | "barang";
export type EventStatus = "Disetujui" | "Menunggu" | "Ditolak";

export interface BookingEvent {
    id: string;
    title: string;
    type: EventType;
    date: string; // YYYY-MM-DD
    time: string;
    activity: string;
    status: EventStatus;
    isMine?: boolean;
}

export default function Dashboard() {
    const calendarRef = useRef<CalendarRef>(null);
    const eventsRequestRef = useRef<AbortController | null>(null);
    const [bookingEvents, setBookingEvents] = useState<BookingEvent[]>([]);
    const [eventsError, setEventsError] = useState<string | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<
        "semua" | "ruangan" | "barang"
    >("semua");
    const [selectedDate, setSelectedDate] = useState<string>(() => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    });
    const [currentMonthTitle, setCurrentMonthTitle] = useState<string>(() =>
        new Intl.DateTimeFormat("id-ID", {
            month: "long",
            year: "numeric",
        }).format(new Date()),
    );

    // Filter events according to selected category
    const filteredEvents = useMemo(() => {
        if (selectedCategory === "semua") return bookingEvents;
        return bookingEvents.filter((item) => item.type === selectedCategory);
    }, [bookingEvents, selectedCategory]);

    // Format FullCalendar events array
    const calendarEvents = useMemo(() => {
        return filteredEvents.map((evt) => ({
            id: evt.id,
            title: evt.title,
            start: evt.date,
            extendedProps: {
                type: evt.type,
                status: evt.status,
                activity: evt.activity,
                time: evt.time,
            },
        }));
    }, [filteredEvents]);

    // Get events for the selected date on the right panel
    const selectedDateEvents = useMemo(() => {
        return filteredEvents.filter((evt) => evt.date === selectedDate);
    }, [filteredEvents, selectedDate]);

    const handleDatesSet = (info: {
        startStr: string;
        endStr: string;
        view: { calendar: any };
    }) => {
        updateTitle(info.view.calendar);
        eventsRequestRef.current?.abort();

        const controller = new AbortController();
        eventsRequestRef.current = controller;
        setEventsError(null);

        const query = new URLSearchParams({
            start: info.startStr,
            end: info.endStr,
        });

        fetch(`/mahasiswa/kalender/events?${query}`, {
            headers: {
                Accept: "application/json",
                "X-Requested-With": "XMLHttpRequest",
            },
            signal: controller.signal,
        })
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Jadwal peminjaman gagal dimuat.");
                }
                return response.json() as Promise<BookingEvent[]>;
            })
            .then(setBookingEvents)
            .catch((error: unknown) => {
                if (
                    error instanceof DOMException &&
                    error.name === "AbortError"
                ) {
                    return;
                }
                setEventsError(
                    error instanceof Error
                        ? error.message
                        : "Jadwal peminjaman gagal dimuat.",
                );
            });
    };

    // Navigation helpers
    const handlePrev = () => {
        if (calendarRef.current) {
            const api = calendarRef.current.getApi();
            api.prev();
            updateTitle(api);
        }
    };

    const handleNext = () => {
        if (calendarRef.current) {
            const api = calendarRef.current.getApi();
            api.next();
            updateTitle(api);
        }
    };

    const updateTitle = (api: any) => {
        const date = api.getDate();
        const monthNames = [
            "Januari",
            "Februari",
            "Maret",
            "April",
            "Mei",
            "Juni",
            "Juli",
            "Agustus",
            "September",
            "Oktober",
            "November",
            "Desember",
        ];
        setCurrentMonthTitle(
            `${monthNames[date.getMonth()]} ${date.getFullYear()}`,
        );
    };

    // Format Indonesian full date
    const formatIndonesianDate = (dateStr: string) => {
        try {
            const [y, m, d] = dateStr.split("-").map(Number);
            const dateObj = new Date(y, m - 1, d);
            const dayNames = [
                "Minggu",
                "Senin",
                "Selasa",
                "Rabu",
                "Kamis",
                "Jumat",
                "Sabtu",
            ];
            const monthNames = [
                "Januari",
                "Februari",
                "Maret",
                "April",
                "Mei",
                "Juni",
                "Juli",
                "Agustus",
                "September",
                "Oktober",
                "November",
                "Desember",
            ];
            return `${dayNames[dateObj.getDay()]}, ${d} ${monthNames[m - 1]} ${y}`;
        } catch {
            return dateStr;
        }
    };

    return (
        <AuthenticatedLayout>
            <div className="min-h-[calc(100vh-4rem)] bg-[#F8F9FA] p-4 md:p-6 lg:p-8">
                <div className="mx-auto flex max-w-7xl flex-col gap-6 lg:flex-row items-start">
                    {/* LEFT COLUMN: Calendar Card */}
                    <div className="w-full flex-1 rounded-2xl border border-gray-100 bg-white p-5 md:p-6 shadow-sm">
                        {/* Header bar: Title & Filter Pills */}
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-4">
                            <div>
                                <h1 className="text-xl md:text-2xl font-bold text-gray-900 tracking-tight">
                                    Jadwal peminjaman
                                </h1>

                                {/* Filter Pills */}
                                <div className="mt-3 flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedCategory("semua")
                                        }
                                        className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                                            selectedCategory === "semua"
                                                ? "bg-[#0F172A] text-white shadow-sm"
                                                : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                                        }`}
                                    >
                                        Semua
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedCategory("ruangan")
                                        }
                                        className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                                            selectedCategory === "ruangan"
                                                ? "bg-[#0F172A] text-white shadow-sm"
                                                : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                                        }`}
                                    >
                                        Ruangan
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedCategory("barang")
                                        }
                                        className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                                            selectedCategory === "barang"
                                                ? "bg-[#0F172A] text-white shadow-sm"
                                                : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                                        }`}
                                    >
                                        Barang
                                    </button>
                                </div>
                            </div>

                            {/* Month & Year with Navigation Controls */}
                            <div className="flex items-center gap-2 self-start sm:self-center">
                                <span className="text-sm font-semibold text-gray-800">
                                    {currentMonthTitle}
                                </span>
                                <div className="flex items-center gap-1 ml-2">
                                    <button
                                        type="button"
                                        onClick={handlePrev}
                                        className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100 transition-colors"
                                        title="Bulan sebelumnya"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleNext}
                                        className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100 transition-colors"
                                        title="Bulan berikutnya"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Calendar Container with custom CSS rules */}
                        <div className="sipruba-calendar-wrapper mt-2">
                            {eventsError && (
                                <p
                                    role="alert"
                                    className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
                                >
                                    {eventsError}
                                </p>
                            )}
                            <Calendar
                                ref={calendarRef}
                                plugins={plugins}
                                initialView="dayGridMonth"
                                initialDate={selectedDate}
                                headerToolbar={false}
                                firstDay={1} // Monday as first day (Sen, Sel, Rab, Kam, Jum, Sab, Min)
                                events={calendarEvents}
                                datesSet={handleDatesSet}
                                dayMaxEvents={2}
                                moreLinkContent={(args) => `+${args.num} lagi`}
                                dateClick={(info: any) => {
                                    setSelectedDate(info.dateStr);
                                }}
                                eventClick={(info: any) => {
                                    const dateStr =
                                        info.event.startStr.split("T")[0];
                                    setSelectedDate(dateStr);
                                }}
                                dayHeaderContent={(arg: any) => {
                                    const map: Record<number, string> = {
                                        1: "Sen",
                                        2: "Sel",
                                        3: "Rab",
                                        4: "Kam",
                                        5: "Jum",
                                        6: "Sab",
                                        0: "Min",
                                    };
                                    return map[arg.date.getDay()] || arg.text;
                                }}
                                dayCellTopContent={(arg: any) => {
                                    const y = arg.date.getFullYear();
                                    const m = String(
                                        arg.date.getMonth() + 1,
                                    ).padStart(2, "0");
                                    const d = String(
                                        arg.date.getDate(),
                                    ).padStart(2, "0");
                                    const dateStr = `${y}-${m}-${d}`;
                                    const isSelected = dateStr === selectedDate;
                                    const now = new Date();
                                    const todayDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
                                    const isHighlightToday =
                                        dateStr === todayDate;

                                    return (
                                        <div className="flex w-full justify-end p-1">
                                            {isHighlightToday ? (
                                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1D4ED8] text-[11px] font-semibold text-white shadow-sm">
                                                    {arg.dayNumberText
                                                        .replace("日", "")
                                                        .replace("th", "")}
                                                </span>
                                            ) : (
                                                <span
                                                    className={`text-xs ${
                                                        isSelected
                                                            ? "font-bold text-blue-600"
                                                            : "text-gray-500 font-normal"
                                                    }`}
                                                >
                                                    {arg.dayNumberText
                                                        .replace("日", "")
                                                        .replace("th", "")}
                                                </span>
                                            )}
                                        </div>
                                    );
                                }}
                                dayCellClass={(arg: any) => {
                                    const y = arg.date.getFullYear();
                                    const m = String(
                                        arg.date.getMonth() + 1,
                                    ).padStart(2, "0");
                                    const d = String(
                                        arg.date.getDate(),
                                    ).padStart(2, "0");
                                    const dateStr = `${y}-${m}-${d}`;
                                    if (dateStr === selectedDate) {
                                        return "sipruba-selected-day";
                                    }
                                    return "";
                                }}
                                eventContent={(eventInfo: any) => {
                                    const type =
                                        eventInfo.event.extendedProps?.type;
                                    const isRuangan = type === "ruangan";

                                    return (
                                        <div
                                            className={`mx-1 my-0.5 flex items-center rounded px-1.5 py-0.5 text-[10px] sm:text-[11px] font-medium leading-tight truncate cursor-pointer transition-all ${
                                                isRuangan
                                                    ? "bg-[#EAF3FD] text-[#2563EB] border border-[#BFDBFE] hover:bg-[#dbeafe]"
                                                    : "bg-[#F5F0FF] text-[#7C3AED] border border-[#DDD6FE] hover:bg-[#ede9fe]"
                                            }`}
                                        >
                                            <span className="truncate">
                                                {eventInfo.event.title}
                                            </span>
                                        </div>
                                    );
                                }}
                            />
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Selected Date Details Card */}
                    <div className="w-full lg:w-80 xl:w-96 rounded-2xl border border-gray-100 bg-white p-5 md:p-6 shadow-sm shrink-0">
                        {/* Header of detail card */}
                        <div className="border-b border-gray-100 pb-4">
                            <h2 className="text-base font-semibold text-gray-900">
                                {formatIndonesianDate(selectedDate)}
                            </h2>
                            <p className="mt-0.5 text-xs text-gray-500">
                                {selectedDateEvents.length} peminjaman pada
                                tanggal ini
                            </p>
                        </div>

                        {/* List of bookings */}
                        <div className="mt-4 space-y-4">
                            {selectedDateEvents.length > 0 ? (
                                selectedDateEvents.map((booking) => {
                                    const isMenunggu =
                                        booking.status === "Menunggu";
                                    return (
                                        <div
                                            key={booking.id}
                                            className="flex items-start justify-between gap-2 border-b border-gray-50 pb-3 last:border-b-0"
                                        >
                                            <div className="flex-1">
                                                <h3 className="text-sm font-semibold text-gray-900">
                                                    {booking.title}
                                                </h3>
                                                <p className="mt-0.5 text-xs text-gray-500 leading-relaxed">
                                                    {booking.time} ·{" "}
                                                    {booking.activity}
                                                </p>
                                            </div>
                                            <div className="shrink-0">
                                                <span
                                                    className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
                                                        isMenunggu
                                                            ? "bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]"
                                                            : "bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]"
                                                    }`}
                                                >
                                                    {booking.status}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="py-8 text-center">
                                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-gray-50 text-gray-400">
                                        <CalendarIcon className="h-5 w-5" />
                                    </div>
                                    <p className="mt-2 text-xs font-medium text-gray-600">
                                        Belum ada peminjaman
                                    </p>
                                    <p className="mt-1 text-[11px] text-gray-400">
                                        Fasilitas masih tersedia pada tanggal
                                        ini.
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Action CTA Button */}
                        <div className="mt-6 pt-2">
                            <Link
                                href={`/mahasiswa/peminjaman/create?jenis=ruangan&tanggal=${selectedDate}`}
                                className="flex w-full items-center justify-center rounded-xl bg-[#0F172A] px-4 py-3 text-center text-sm font-medium text-white shadow transition-colors hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400"
                            >
                                Ajukan peminjaman pada tanggal ini
                            </Link>

                            <p className="mt-3 text-center text-[11px] leading-relaxed text-gray-400">
                                Nama peminjam hanya terlihat oleh TU. Peminjaman
                                milikmu ditandai &apos;Saya&apos;.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Custom FullCalendar styling scoped for SIPRUBA */}
            <style>{`
                .sipruba-calendar-wrapper {
                    --fc-border-color: #E5E7EB;
                    --fc-daygrid-event-dot-width: 5px;
                }
                .sipruba-calendar-wrapper table {
                    border-collapse: collapse !important;
                }
                .sipruba-calendar-wrapper .fc-theme-standard th {
                    border: 1px solid #E5E7EB !important;
                    padding: 8px 4px !important;
                    font-size: 11px !important;
                    font-weight: 500 !important;
                    color: #6B7280 !important;
                    text-align: center !important;
                    background-color: #FAFAFA !important;
                }
                .sipruba-calendar-wrapper .fc-theme-standard td {
                    border: 1px solid #E5E7EB !important;
                    height: 90px !important;
                    vertical-align: top !important;
                }
                .sipruba-calendar-wrapper .fc-daygrid-day-frame {
                    min-height: 85px !important;
                    display: flex;
                    flex-direction: column;
                }
                .sipruba-calendar-wrapper .sipruba-selected-day {
                    border: 2px solid #3B82F6 !important;
                    background-color: #F0F7FF !important;
                }
                .sipruba-calendar-wrapper .fc-day-other {
                    background-color: #FCFCFD !important;
                    opacity: 0.45 !important;
                }
                .sipruba-calendar-wrapper .fc-more-link {
                    font-size: 10px !important;
                    font-weight: 500 !important;
                    color: #6B7280 !important;
                    padding-left: 6px !important;
                    text-decoration: none !important;
                }
                .sipruba-calendar-wrapper .fc-more-link:hover {
                    color: #111827 !important;
                }
            `}</style>
        </AuthenticatedLayout>
    );
}
