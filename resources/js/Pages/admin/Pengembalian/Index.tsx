import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { PageProps } from "@/types";
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useState } from "react";

type Booking = {
    id: number;
    student: { name: string; nim: string | null };
    jenis: "ruangan" | "barang";
    fasilitas: string | null;
    jumlah: number;
    return_report: string | null;
    item_condition: string | null;
    item_condition_notes: string | null;
    returned_at: string | null;
};

type PaginationLink = { url: string | null; label: string; active: boolean };

function conditionLabel(condition: string): string {
    return (
        {
            baik: "Baik",
            rusak_ringan: "Rusak ringan",
            rusak_berat: "Rusak berat",
        }[condition] ?? condition
    );
}

export default function ReturnReviews({
    bookings,
}: {
    bookings: { data: Booking[]; links: PaginationLink[] };
}) {
    const { flash, errors } = usePage<PageProps>().props;
    const [processingId, setProcessingId] = useState<number | null>(null);

    return (
        <AuthenticatedLayout>
            <Head title="Pemeriksaan pengembalian" />
            <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 md:p-6">
                <div className="mx-auto max-w-6xl">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900">
                                Pemeriksaan pengembalian
                            </h1>
                            <p className="mt-1 text-sm text-slate-500">
                                Periksa laporan mahasiswa serta kondisi fasilitas sebelum mengonfirmasi pengembalian.
                            </p>
                        </div>
                        <Link
                            href="/admin/pengajuan-masuk"
                            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                        >
                            Pengajuan masuk
                        </Link>
                    </div>

                    {flash?.success && (
                        <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
                            {flash.success}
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
                                                {booking.fasilitas ?? "Fasilitas dihapus"}
                                                {booking.jenis === "barang"
                                                    ? ` · ${booking.jumlah} unit`
                                                    : ""}
                                            </h2>
                                            <p className="mt-1 text-sm text-slate-600">
                                                {booking.student.name} · NIM{" "}
                                                {booking.student.nim ?? "belum diisi"}
                                            </p>
                                        </div>
                                        {booking.returned_at && (
                                            <span className="text-xs text-slate-500">
                                                Dilaporkan {new Date(booking.returned_at).toLocaleString("id-ID")}
                                            </span>
                                        )}
                                    </div>

                                    <div className="mt-4 rounded-lg bg-slate-50 p-4">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                            Laporan penyelesaian
                                        </p>
                                        <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                                            {booking.return_report}
                                        </p>
                                    </div>

                                    {booking.jenis === "barang" && (
                                        <div className="mt-3 rounded-lg border border-slate-200 p-4 text-sm text-slate-700">
                                            <p>
                                                <span className="font-semibold">Kondisi barang:</span>{" "}
                                                {booking.item_condition
                                                    ? conditionLabel(booking.item_condition)
                                                    : "Belum diisi"}
                                            </p>
                                            {booking.item_condition_notes && (
                                                <p className="mt-1 whitespace-pre-wrap">
                                                    Catatan: {booking.item_condition_notes}
                                                </p>
                                            )}
                                        </div>
                                    )}

                                    <button
                                        type="button"
                                        disabled={processingId === booking.id}
                                        onClick={() => {
                                            setProcessingId(booking.id);
                                            router.patch(
                                                `/admin/pengembalian/${booking.id}/selesai`,
                                                {},
                                                {
                                                    preserveScroll: true,
                                                    onFinish: () => setProcessingId(null),
                                                },
                                            );
                                        }}
                                        className="mt-4 rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                                    >
                                        {processingId === booking.id
                                            ? "Memproses..."
                                            : "Konfirmasi pengembalian"}
                                    </button>
                                </article>
                            ))
                        ) : (
                            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                                Tidak ada laporan pengembalian yang menunggu pemeriksaan.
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
