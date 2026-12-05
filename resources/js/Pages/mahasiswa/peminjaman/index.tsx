import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { PageProps } from "@/types";
import { Head, Link, usePage } from "@inertiajs/react";

type Booking = {
    id: number;
    jenis: "ruangan" | "barang";
    fasilitas: string | null;
    has_surat: boolean;
    jumlah: number;
    tanggal: string;
    jam_mulai: string;
    jam_selesai: string;
    keperluan: string;
    status: string;
    catatan_admin: string | null;
    return_report: string | null;
    item_condition: string | null;
    item_condition_notes: string | null;
    returned_at: string | null;
    completed_at: string | null;
    reviewed_at: string | null;
    reviewer_name: string | null;
    completed_by_name: string | null;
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

function conditionLabel(condition: string): string {
    return (
        {
            baik: "Baik",
            rusak_ringan: "Rusak ringan",
            rusak_berat: "Rusak berat",
        }[condition] ?? condition
    );
}

function statusClass(status: string): string {
    if (status === "selesai") return "bg-blue-100 text-blue-800";
    if (status === "disetujui") return "bg-green-100 text-green-800";
    if (status === "ditolak") return "bg-red-100 text-red-800";
    return "bg-amber-100 text-amber-800";
}

export default function BookingHistory({
    bookings,
}: {
    bookings: { data: Booking[]; links: PaginationLink[] };
}) {
    const { flash } = usePage<PageProps>().props;

    return (
        <AuthenticatedLayout>
            <Head title="Riwayat peminjaman" />
            <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 md:p-6">
                <div className="mx-auto max-w-5xl">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900">
                                Riwayat peminjaman
                            </h1>
                            <p className="mt-1 text-sm text-slate-500">
                                Pantau status pengajuan fasilitas Anda.
                            </p>
                        </div>
                        <Link
                            href="/mahasiswa/katalog"
                            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
                        >
                            Buka katalog
                        </Link>
                    </div>

                    {flash?.success && (
                        <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
                            {flash.success}
                        </p>
                    )}

                    <div className="mt-5 space-y-3">
                        {bookings.data.length ? (
                            bookings.data.map((booking) => (
                                <article
                                    key={booking.id}
                                    className="rounded-2xl border border-slate-200 bg-white p-5"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <h2 className="font-semibold text-slate-900">
                                                {booking.fasilitas ??
                                                    "Fasilitas dihapus"}
                                                {booking.jenis === "barang"
                                                    ? ` · ${booking.jumlah} unit`
                                                    : ""}
                                            </h2>
                                            <p className="mt-1 text-sm text-slate-500">
                                                {new Date(
                                                    `${booking.tanggal}T00:00:00`,
                                                ).toLocaleDateString("id-ID", {
                                                    day: "numeric",
                                                    month: "long",
                                                    year: "numeric",
                                                })}
                                                {" · "}
                                                {booking.jam_mulai}–{booking.jam_selesai}
                                            </p>
                                        </div>
                                        <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusClass(booking.status)}`}>
                                            {statusLabel(booking.status)}
                                        </span>
                                    </div>
                                    <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">
                                        {booking.keperluan}
                                    </p>
                                    {booking.catatan_admin && (
                                        <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                                            Catatan admin: {booking.catatan_admin}
                                        </p>
                                    )}
                                    {booking.has_surat && (
                                        <a
                                            href={`/mahasiswa/peminjaman/${booking.id}/surat`}
                                            className="mt-4 inline-flex rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
                                        >
                                            Unduh surat pengajuan PDF
                                        </a>
                                    )}
                                    {booking.reviewed_at && (
                                        <p className="mt-3 text-xs text-slate-500">
                                            Ditinjau Admin
                                            {booking.reviewer_name
                                                ? ` (${booking.reviewer_name})`
                                                : ""}
                                            : {new Date(booking.reviewed_at).toLocaleString("id-ID")}
                                        </p>
                                    )}
                                    {booking.return_report && (
                                        <div className="mt-3 rounded-lg border border-slate-200 p-3 text-sm text-slate-700">
                                            <p className="font-semibold">Laporan pengembalian</p>
                                            <p className="mt-1 whitespace-pre-wrap">{booking.return_report}</p>
                                            {booking.item_condition && (
                                                <p className="mt-2">
                                                    Kondisi barang: {conditionLabel(booking.item_condition)}
                                                    {booking.item_condition_notes
                                                        ? ` — ${booking.item_condition_notes}`
                                                        : ""}
                                                </p>
                                            )}
                                            {booking.returned_at && (
                                                <p className="mt-2 text-xs text-slate-500">
                                                    Dilaporkan: {new Date(booking.returned_at).toLocaleString("id-ID")}
                                                </p>
                                            )}
                                            {booking.completed_at && (
                                                <p className="mt-1 text-xs text-green-700">
                                                    Pengembalian dikonfirmasi
                                                    {booking.completed_by_name
                                                        ? ` oleh ${booking.completed_by_name}`
                                                        : ""}
                                                    : {new Date(booking.completed_at).toLocaleString("id-ID")}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                    {booking.status === "menunggu" && (
                                        <Link
                                            href={`/mahasiswa/peminjaman/${booking.id}/edit`}
                                            className="mt-4 inline-flex rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                        >
                                            Ubah pengajuan
                                        </Link>
                                    )}
                                </article>
                            ))
                        ) : (
                            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                                Anda belum mengirim pengajuan peminjaman.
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