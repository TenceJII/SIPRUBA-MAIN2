import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { Head, Link } from "@inertiajs/react";

type Room = {
    id: number;
    name: string;
    building: string | null;
    floor: string | null;
    capacity: number | null;
    is_available: boolean;
};

type Item = {
    id: number;
    name: string;
    category: string | null;
    total_quantity: number;
    available_quantity: number;
    is_available: boolean;
};

export default function Catalog({
    rooms,
    items,
}: {
    rooms: Room[];
    items: Item[];
}) {
    return (
        <AuthenticatedLayout>
            <Head title="Katalog fasilitas" />
            <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 md:p-6">
                <div className="mx-auto max-w-7xl">
                    <h1 className="text-2xl font-bold text-slate-900">
                        Katalog
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Daftar ruangan dan barang yang bisa dipinjam.
                    </p>

                    <section className="mt-8">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-slate-900">
                                Ruangan ({rooms.length})
                            </h2>
                            <Link
                                href="/mahasiswa/peminjaman/create?jenis=ruangan"
                                className="text-sm font-medium text-slate-700 underline"
                            >
                                Ajukan ruangan
                            </Link>
                        </div>
                        {rooms.length ? (
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {rooms.map((room) => (
                                    <article
                                        key={room.id}
                                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                                    >
                                        <h3 className="font-semibold text-slate-900">
                                            {room.name}
                                        </h3>
                                        <p className="mt-2 text-sm text-slate-500">
                                            {[room.building, room.floor]
                                                .filter(Boolean)
                                                .join(", ") ||
                                                "Lokasi belum diisi"}
                                            {" · "}
                                            {room.capacity
                                                ? `Kapasitas ${room.capacity} orang`
                                                : "Kapasitas belum diisi"}
                                        </p>
                                        <span
                                            className={`mt-3 inline-flex rounded-md px-2 py-1 text-xs font-medium ${
                                                room.is_available
                                                    ? "bg-green-100 text-green-800"
                                                    : "bg-slate-100 text-slate-600"
                                            }`}
                                        >
                                            {room.is_available
                                                ? "Tersedia"
                                                : "Tidak tersedia"}
                                        </span>
                                        {room.is_available ? (
                                            <Link
                                                href={`/mahasiswa/peminjaman/create?jenis=ruangan&room_id=${room.id}`}
                                                className="mt-3 flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                                            >
                                                Ajukan
                                            </Link>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled
                                                className="mt-3 w-full rounded-lg bg-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-500"
                                            >
                                                Tidak tersedia
                                            </button>
                                        )}
                                    </article>
                                ))}
                            </div>
                        ) : (
                            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                                Belum ada ruangan di katalog.
                            </p>
                        )}
                    </section>

                    <section className="mt-8">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900">
                            Barang ({items.length})
                        </h2>
                        {items.length ? (
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                {items.map((item) => {
                                    const available =
                                        item.is_available &&
                                        item.available_quantity > 0;
                                    return (
                                        <article
                                            key={item.id}
                                            className={`rounded-2xl border p-4 shadow-sm ${
                                                available
                                                    ? "border-slate-200 bg-white"
                                                    : "border-slate-200 bg-slate-50"
                                            }`}
                                        >
                                            <h3 className="font-semibold text-slate-900">
                                                {item.name}
                                            </h3>
                                            <p className="mt-2 text-sm text-slate-500">
                                                {item.category ??
                                                    "Kategori belum diisi"}
                                            </p>
                                            <span
                                                className={`mt-3 inline-flex rounded-md px-2 py-1 text-xs font-medium ${
                                                    available
                                                        ? "bg-green-100 text-green-800"
                                                        : "bg-slate-200 text-slate-600"
                                                }`}
                                            >
                                                {available
                                                    ? `Tersedia ${item.available_quantity} dari ${item.total_quantity}`
                                                    : "Tidak tersedia"}
                                            </span>
                                            {available ? (
                                                <Link
                                                    href={`/mahasiswa/peminjaman/create?jenis=barang&item_id=${item.id}`}
                                                    className="mt-3 flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                                                >
                                                    Ajukan
                                                </Link>
                                            ) : (
                                                <p className="mt-3 text-sm text-slate-500">
                                                    Sedang tidak bisa dipinjam
                                                </p>
                                            )}
                                        </article>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                                Belum ada barang di katalog.
                            </p>
                        )}
                    </section>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
