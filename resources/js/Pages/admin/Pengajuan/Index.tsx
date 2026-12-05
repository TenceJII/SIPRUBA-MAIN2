import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { PageProps } from "@/types";
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useState } from "react";

type Booking = {
    id: number;
    student: { name: string; nim: string | null; email: string };
    jenis: "ruangan" | "barang";
    fasilitas: string | null;
    jumlah: number;
    tanggal: string;
    jam_mulai: string;
    jam_selesai: string;
    keperluan: string;
    status: string;
    catatan_admin: string | null;
    has_surat: boolean;
};

type PaginationLink = { url: string | null; label: string; active: boolean };

function statusLabel(status: string): string {
    return (
        {
            menunggu: "Menunggu validasi",
            disetujui: "Disetujui",
            ditolak: "Ditolak",
            menunggu_pengembalian: "Menunggu konfirmasi pengembalian",
            menunggu_survei: "Menunggu survei",
            selesai: "Selesai",
        }[status] ?? status
    );
}

function statusClass(status: string): string {
    if (status === "disetujui") return "bg-green-100 text-green-800";
    if (status === "selesai") return "bg-blue-100 text-blue-800";
    if (status === "ditolak") return "bg-red-100 text-red-800";
    return "bg-amber-100 text-amber-800";
}

export default function IncomingBookings({
    bookings,
}: {
    bookings: { data: Booking[]; links: PaginationLink[] };
}) {
    const { flash, errors } = usePage<PageProps>().props;
    const [notes, setNotes] = useState<Record<number, string>>({});
    const [processingId, setProcessingId] = useState<number | null>(null);

    const updateStatus = (booking: Booking, status: "disetujui" | "ditolak") => {
        setProcessingId(booking.id);
        router.patch(
            `/admin/pengajuan/${booking.id}/status`,
            {
                status,
                catatan_admin: notes[booking.id] ?? "",
            },
            {
                preserveScroll: true,
                onFinish: () => setProcessingId(null),
            },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Pengajuan masuk" />
            <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 md:p-6">
                <div className="mx-auto max-w-6xl">
                    <h1 className="text-2xl font-bold text-slate-900">
                        Pengajuan masuk
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Tinjau jadwal dan kebutuhan mahasiswa, lalu setujui atau
                        tolak pengajuannya.
                    </p>

                    {flash?.success && (
                        <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
                            {flash.success}
                        </p>
                    )}
                    {flash?.error && (
                        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
                            {flash.error}
                        </p>
                    )}
                    {errors && Object.values(errors).length > 0 && (
                        <div
                            role="alert"
                            className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800"
                        >
                            {Object.values(errors).map((error) => (
                                <p key={error}>{error}</p>
                            ))}
                        </div>
                    )}

                    <div className="mt-5 space-y-4">
                        {bookings.data.length ? (
                            bookings.data.map((booking) => (
                                <article
                                    key={booking.id}
                                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <h2 className="text-lg font-semibold text-slate-900">
                                                {booking.fasilitas ??
                                                    "Fasilitas dihapus"}
                                                {booking.jenis === "barang"
                                                    ? ` · ${booking.jumlah} unit`
                                                    : ""}
                                            </h2>
                                            <p className="mt-1 text-sm text-slate-600">
                                                {booking.student.name} · NIM{" "}
                                                {booking.student.nim ?? "belum diisi"}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {booking.student.email}
                                            </p>
                                        </div>
                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-medium ${statusClass(booking.status)}`}
                                        >
                                            {statusLabel(booking.status)}
                                        </span>
                                    </div>

                                    <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                                        <p>
                                            <span className="font-medium text-slate-700">
                                                Tanggal:
                                            </span>{" "}
                                            {new Date(
                                                `${booking.tanggal}T00:00:00`,
                                            ).toLocaleDateString("id-ID", {
                                                weekday: "long",
                                                day: "numeric",
                                                month: "long",
                                                year: "numeric",
                                            })}
                                        </p>
                                        <p>
                                            <span className="font-medium text-slate-700">
                                                Waktu:
                                            </span>{" "}
                                            {booking.jam_mulai}–{booking.jam_selesai}
                                        </p>
                                    </div>
                                    <div className="mt-3 rounded-lg bg-slate-50 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                            Keperluan
                                        </p>
                                        <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                                            {booking.keperluan}
                                        </p>
                                    </div>

                                    {booking.has_surat && (
                                        <a
                                            href={`/admin/pengajuan/${booking.id}/surat`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="mt-3 inline-flex text-sm font-medium text-slate-800 underline"
                                        >
                                            Lihat surat pengajuan PDF
                                        </a>
                                    )}

                                    {booking.status === "menunggu" && (
                                        <div className="mt-4 border-t border-slate-100 pt-4">
                                            <label
                                                htmlFor={`note-${booking.id}`}
                                                className="mb-1 block text-sm font-medium text-slate-700"
                                            >
                                                Catatan admin (opsional; dapat berisi alasan penolakan)
                                            </label>
                                            <textarea
                                                id={`note-${booking.id}`}
                                                value={notes[booking.id] ?? ""}
                                                onChange={(event) =>
                                                    setNotes((current) => ({
                                                        ...current,
                                                        [booking.id]:
                                                            event.target.value,
                                                    }))
                                                }
                                                rows={2}
                                                maxLength={1000}
                                                className="w-full rounded-lg border-slate-300 text-sm focus:border-slate-700 focus:ring-slate-700"
                                            />
                                            <div className="mt-3 flex flex-wrap gap-2">
                                                <button
                                                    type="button"
                                                    disabled={
                                                        processingId === booking.id
                                                    }
                                                    onClick={() =>
                                                        updateStatus(
                                                            booking,
                                                            "disetujui",
                                                        )
                                                    }
                                                    className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                                                >
                                                    Setujui
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={
                                                        processingId === booking.id
                                                    }
                                                    onClick={() =>
                                                        updateStatus(
                                                            booking,
                                                            "ditolak",
                                                        )
                                                    }
                                                    className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                                                >
                                                    Tolak
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                    {booking.catatan_admin && (
                                        <p className="mt-3 text-sm text-slate-600">
                                            Catatan admin: {booking.catatan_admin}
                                        </p>
                                    )}
                                </article>
                            ))
                        ) : (
                            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                                Belum ada pengajuan peminjaman.
                            </p>
                        )}
                    </div>

                    {bookings.links.length > 3 && (
                        <nav className="mt-5 flex flex-wrap gap-2">
                            {bookings.links.map((link, index) => (
                                <Link
                                    key={`${link.label}-${index}`}
                                    href={link.url ?? ""}
                                    preserveScroll
                                    className={`rounded border px-3 py-1.5 text-sm ${
                                        link.active
                                            ? "border-slate-900 bg-slate-900 text-white"
                                            : "border-slate-200 bg-white text-slate-700"
                                    } ${!link.url ? "pointer-events-none opacity-50" : ""}`}
                                >
                                    {link.label
                                        .replace("&laquo;", "«")
                                        .replace("&raquo;", "»")}
                                </Link>
                            ))}
                        </nav>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
