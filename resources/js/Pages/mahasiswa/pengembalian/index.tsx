import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { PageProps } from "@/types";
import { Head, Link, useForm, usePage } from "@inertiajs/react";

type Booking = {
    id: number;
    jenis: "ruangan" | "barang";
    fasilitas: string | null;
    jumlah: number;
    tanggal: string;
    jam_selesai: string;
    status: string;
    can_report: boolean;
    return_report: string | null;
    item_condition: string | null;
    item_condition_notes: string | null;
    returned_at: string | null;
    completed_at: string | null;
};

type PaginationLink = { url: string | null; label: string; active: boolean };

function statusLabel(status: string): string {
    return (
        {
            disetujui: "Disetujui",
            menunggu_pengembalian: "Menunggu konfirmasi pengembalian",
            menunggu_survei: "Menunggu pemeriksaan survei",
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

function ReturnForm({ booking }: { booking: Booking }) {
    const form = useForm({
        return_report: "",
        item_condition: "",
        item_condition_notes: "",
    });

    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                form.post(`/mahasiswa/pengembalian/${booking.id}`, {
                    preserveScroll: true,
                });
            }}
            className="mt-4 space-y-3 border-t border-slate-100 pt-4"
        >
            <label className="block text-sm font-medium text-slate-700">
                Laporan penyelesaian penggunaan
                <textarea
                    required
                    maxLength={2000}
                    rows={3}
                    value={form.data.return_report}
                    onChange={(event) =>
                        form.setData("return_report", event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border-slate-300 text-sm focus:border-slate-700 focus:ring-slate-700"
                    placeholder="Jelaskan bahwa penggunaan fasilitas telah selesai dan fasilitas sudah dikembalikan."
                />
                {form.errors.return_report && (
                    <span className="mt-1 block text-xs text-red-700">
                        {form.errors.return_report}
                    </span>
                )}
            </label>

            {booking.jenis === "barang" && (
                <>
                    <label className="block text-sm font-medium text-slate-700">
                        Survei kondisi barang
                        <select
                            required
                            value={form.data.item_condition}
                            onChange={(event) =>
                                form.setData(
                                    "item_condition",
                                    event.target.value,
                                )
                            }
                            className="mt-1 w-full rounded-lg border-slate-300 text-sm focus:border-slate-700 focus:ring-slate-700"
                        >
                            <option value="">Pilih kondisi barang</option>
                            <option value="baik">Baik</option>
                            <option value="rusak_ringan">Rusak ringan</option>
                            <option value="rusak_berat">Rusak berat</option>
                        </select>
                        {form.errors.item_condition && (
                            <span className="mt-1 block text-xs text-red-700">
                                {form.errors.item_condition}
                            </span>
                        )}
                    </label>
                    <label className="block text-sm font-medium text-slate-700">
                        Catatan kondisi (opsional)
                        <textarea
                            maxLength={1000}
                            rows={2}
                            value={form.data.item_condition_notes}
                            onChange={(event) =>
                                form.setData(
                                    "item_condition_notes",
                                    event.target.value,
                                )
                            }
                            className="mt-1 w-full rounded-lg border-slate-300 text-sm focus:border-slate-700 focus:ring-slate-700"
                        />
                    </label>
                </>
            )}

            <button
                type="submit"
                disabled={form.processing}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
            >
                {form.processing ? "Mengirim..." : "Kirim laporan pengembalian"}
            </button>
        </form>
    );
}

export default function Returns({
    bookings,
}: {
    bookings: { data: Booking[]; links: PaginationLink[] };
}) {
    const { flash, errors } = usePage<PageProps>().props;

    return (
        <AuthenticatedLayout>
            <Head title="Pengembalian" />
            <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 md:p-6">
                <div className="mx-auto max-w-5xl">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900">
                                Pengembalian
                            </h1>
                            <p className="mt-1 text-sm text-slate-500">
                                Laporkan penyelesaian penggunaan setelah jadwal
                                berakhir. Pengembalian barang wajib disertai
                                survei kondisi.
                            </p>
                        </div>
                        <Link
                            href="/mahasiswa/peminjaman"
                            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                        >
                            Riwayat peminjaman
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
                                                Jadwal berakhir{" "}
                                                {new Date(
                                                    `${booking.tanggal}T00:00:00`,
                                                ).toLocaleDateString(
                                                    "id-ID",
                                                )}{" "}
                                                pukul {booking.jam_selesai}
                                            </p>
                                        </div>
                                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                                            {statusLabel(booking.status)}
                                        </span>
                                    </div>

                                    {booking.can_report ? (
                                        <ReturnForm booking={booking} />
                                    ) : booking.status === "disetujui" ? (
                                        <p className="mt-4 text-sm text-slate-500">
                                            Form pengembalian tersedia setelah
                                            jadwal penggunaan selesai.
                                        </p>
                                    ) : (
                                        <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                                            <p>{booking.return_report}</p>
                                            {booking.item_condition && (
                                                <p className="mt-2">
                                                    Kondisi barang:{" "}
                                                    {conditionLabel(
                                                        booking.item_condition,
                                                    )}
                                                    {booking.item_condition_notes
                                                        ? ` — ${booking.item_condition_notes}`
                                                        : ""}
                                                </p>
                                            )}
                                            {booking.returned_at && (
                                                <p className="mt-2 text-xs text-slate-500">
                                                    Dilaporkan{" "}
                                                    {new Date(
                                                        booking.returned_at,
                                                    ).toLocaleString("id-ID")}
                                                </p>
                                            )}
                                            {booking.completed_at && (
                                                <p className="mt-1 text-xs text-green-700">
                                                    Dikonfirmasi Admin{" "}
                                                    {new Date(
                                                        booking.completed_at,
                                                    ).toLocaleString("id-ID")}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </article>
                            ))
                        ) : (
                            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                                Belum ada peminjaman yang dapat dikembalikan.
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
