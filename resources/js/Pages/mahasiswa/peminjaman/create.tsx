import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { PageProps } from "@/types";
import { Head, Link, useForm, usePage } from "@inertiajs/react";
import { FormEvent } from "react";

type Room = {
    id: number;
    name: string;
    building: string | null;
    floor: string | null;
    capacity: number | null;
};

type Item = {
    id: number;
    name: string;
    category: string | null;
    total_quantity: number;
    available_quantity: number;
};

type EditableBooking = {
    id: number;
    jenis: "ruangan" | "barang";
    room_id: string;
    item_id: string;
    fasilitas: string | null;
    jumlah: string;
    tanggal: string;
    jam_mulai: string;
    jam_selesai: string;
    keperluan: string;
};

type FormData = {
    jenis: "ruangan" | "barang";
    room_id: string;
    item_id: string;
    jumlah: string;
    tanggal: string;
    jam_mulai: string;
    jam_selesai: string;
    keperluan: string;
};

function today(): string {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${now.getFullYear()}-${month}-${day}`;
}

export default function CreateBooking({
    rooms,
    items,
    selectedType,
    selectedRoomId,
    selectedItemId,
    selectedDate,
    booking,
}: {
    rooms: Room[];
    items: Item[];
    selectedType: string;
    selectedRoomId?: string;
    selectedItemId?: string;
    selectedDate?: string;
    booking?: EditableBooking;
}) {
    const { auth } = usePage<PageProps>().props;
    const { data, setData, post, put, processing, errors } =
        useForm<FormData>({
            jenis: booking?.jenis ?? (selectedType === "barang" ? "barang" : "ruangan"),
            room_id: booking?.room_id ?? selectedRoomId ?? "",
            item_id: booking?.item_id ?? selectedItemId ?? "",
            jumlah: booking?.jumlah ?? "1",
            tanggal: booking?.tanggal ?? selectedDate ?? today(),
            jam_mulai: booking?.jam_mulai ?? "13:00",
            jam_selesai: booking?.jam_selesai ?? "15:00",
            keperluan: booking?.keperluan ?? "",
        });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (booking) {
            put(`/mahasiswa/peminjaman/${booking.id}`);
            return;
        }

        post("/mahasiswa/peminjaman");
    };

    const selectedItem = items.find(
        (item) => String(item.id) === data.item_id,
    );

    return (
        <AuthenticatedLayout>
            <Head title={booking ? "Ubah pengajuan" : "Ajukan peminjaman"} />
            <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 md:p-6">
                <div className="mx-auto max-w-6xl">
                    <h1 className="text-2xl font-bold text-slate-900">
                        {booking ? "Ubah pengajuan" : "Ajukan peminjaman"}
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        {booking
                            ? "Perbarui tanggal, waktu, atau keperluan pengajuan. Surat PDF akan dibuat ulang otomatis."
                            : "Isi formulir; sistem akan membuat surat pengajuan PDF secara otomatis."}
                    </p>

                    <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.9fr)]">
                        <form
                            onSubmit={submit}
                            encType="multipart/form-data"
                            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
                        >
                            <fieldset>
                                <legend className="text-sm font-medium text-slate-700">
                                    Jenis
                                </legend>
                                <div className="mt-2 flex gap-5">
                                    {(["ruangan", "barang"] as const).map(
                                        (type) => (
                                            <label
                                                key={type}
                                                className="flex items-center gap-2 text-sm text-slate-700"
                                            >
                                                <input
                                                    type="radio"
                                                    name="jenis"
                                                    value={type}
                                                    checked={data.jenis === type}
                                                    disabled={Boolean(booking)}
                                                    onChange={() => {
                                                        setData("jenis", type);
                                                        setData(
                                                            type === "ruangan"
                                                                ? "item_id"
                                                                : "room_id",
                                                            "",
                                                        );
                                                    }}
                                                    className="border-slate-300 text-slate-900 focus:ring-slate-700"
                                                />
                                                {type === "ruangan"
                                                    ? "Ruangan"
                                                    : "Barang"}
                                            </label>
                                        ),
                                    )}
                                </div>
                            </fieldset>

                            {data.jenis === "ruangan" ? (
                                <div>
                                    <label
                                        htmlFor="room_id"
                                        className="mb-1 block text-sm font-medium text-slate-700"
                                    >
                                        Ruangan
                                    </label>
                                    <select
                                        id="room_id"
                                        value={data.room_id}
                                        disabled={Boolean(booking)}
                                        onChange={(event) =>
                                            setData("room_id", event.target.value)
                                        }
                                        required
                                        className="w-full rounded-lg border-slate-300 text-sm focus:border-slate-700 focus:ring-slate-700"
                                    >
                                        <option value="">Pilih ruangan</option>
                                        {rooms.map((room) => (
                                            <option
                                                key={room.id}
                                                value={room.id}
                                            >
                                                {room.name}
                                                {room.building
                                                    ? ` · ${room.building}`
                                                    : ""}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.room_id && (
                                        <p className="mt-1 text-sm text-red-600">
                                            {errors.room_id}
                                        </p>
                                    )}
                                    {!rooms.length && (
                                        <p className="mt-1 text-sm text-slate-500">
                                            Belum ada ruangan tersedia.
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <>
                                    <div>
                                        <label
                                            htmlFor="item_id"
                                            className="mb-1 block text-sm font-medium text-slate-700"
                                        >
                                            Barang
                                        </label>
                                        <select
                                            id="item_id"
                                            value={data.item_id}
                                            disabled={Boolean(booking)}
                                            onChange={(event) =>
                                                setData(
                                                    "item_id",
                                                    event.target.value,
                                                )
                                            }
                                            required
                                            className="w-full rounded-lg border-slate-300 text-sm focus:border-slate-700 focus:ring-slate-700"
                                        >
                                            <option value="">
                                                Pilih barang
                                            </option>
                                            {items.map((item) => (
                                                <option
                                                    key={item.id}
                                                    value={item.id}
                                                >
                                                    {item.name} (tersedia{" "}
                                                    {item.available_quantity})
                                                </option>
                                            ))}
                                        </select>
                                        {errors.item_id && (
                                            <p className="mt-1 text-sm text-red-600">
                                                {errors.item_id}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="jumlah"
                                            className="mb-1 block text-sm font-medium text-slate-700"
                                        >
                                            Jumlah
                                        </label>
                                        <input
                                            id="jumlah"
                                            type="number"
                                            min="1"
                                            max={
                                                selectedItem?.available_quantity ??
                                                undefined
                                            }
                                            value={data.jumlah}
                                            disabled={Boolean(booking)}
                                            onChange={(event) =>
                                                setData(
                                                    "jumlah",
                                                    event.target.value,
                                                )
                                            }
                                            required
                                            className="w-full rounded-lg border-slate-300 text-sm focus:border-slate-700 focus:ring-slate-700"
                                        />
                                        {errors.jumlah && (
                                            <p className="mt-1 text-sm text-red-600">
                                                {errors.jumlah}
                                            </p>
                                        )}
                                    </div>
                                </>
                            )}

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="student_name"
                                        className="mb-1 block text-sm font-medium text-slate-700"
                                    >
                                        Nama
                                    </label>
                                    <input
                                        id="student_name"
                                        value={auth.user.name}
                                        readOnly
                                        className="w-full rounded-lg border-slate-200 bg-slate-100 text-sm text-slate-600"
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="student_nim"
                                        className="mb-1 block text-sm font-medium text-slate-700"
                                    >
                                        NIM
                                    </label>
                                    <input
                                        id="student_nim"
                                        value={auth.user.nim ?? ""}
                                        readOnly
                                        className="w-full rounded-lg border-slate-200 bg-slate-100 text-sm text-slate-600"
                                    />
                                    {!auth.user.nim && (
                                        <p className="mt-1 text-xs text-red-600">
                                            Lengkapi NIM di{" "}
                                            <Link
                                                href="/profile"
                                                className="underline"
                                            >
                                                profil
                                            </Link>{" "}
                                            sebelum mengajukan.
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="tanggal"
                                        className="mb-1 block text-sm font-medium text-slate-700"
                                    >
                                        Tanggal
                                    </label>
                                    <input
                                        id="tanggal"
                                        type="date"
                                        min={today()}
                                        value={data.tanggal}
                                        onChange={(event) =>
                                            setData("tanggal", event.target.value)
                                        }
                                        required
                                        className="w-full rounded-lg border-slate-300 text-sm focus:border-slate-700 focus:ring-slate-700"
                                    />
                                    {errors.tanggal && (
                                        <p className="mt-1 text-sm text-red-600">
                                            {errors.tanggal}
                                        </p>
                                    )}
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label
                                            htmlFor="jam_mulai"
                                            className="mb-1 block text-sm font-medium text-slate-700"
                                        >
                                            Jam mulai
                                        </label>
                                        <input
                                            id="jam_mulai"
                                            type="time"
                                            value={data.jam_mulai}
                                            onChange={(event) =>
                                                setData(
                                                    "jam_mulai",
                                                    event.target.value,
                                                )
                                            }
                                            required
                                            className="w-full rounded-lg border-slate-300 text-sm focus:border-slate-700 focus:ring-slate-700"
                                        />
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="jam_selesai"
                                            className="mb-1 block text-sm font-medium text-slate-700"
                                        >
                                            Jam selesai
                                        </label>
                                        <input
                                            id="jam_selesai"
                                            type="time"
                                            value={data.jam_selesai}
                                            onChange={(event) =>
                                                setData(
                                                    "jam_selesai",
                                                    event.target.value,
                                                )
                                            }
                                            required
                                            className="w-full rounded-lg border-slate-300 text-sm focus:border-slate-700 focus:ring-slate-700"
                                        />
                                    </div>
                                    {errors.jam_mulai && (
                                        <p className="text-sm text-red-600">
                                            {errors.jam_mulai}
                                        </p>
                                    )}
                                    {errors.jam_selesai && (
                                        <p className="text-sm text-red-600">
                                            {errors.jam_selesai}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="keperluan"
                                    className="mb-1 block text-sm font-medium text-slate-700"
                                >
                                    Keperluan
                                </label>
                                <textarea
                                    id="keperluan"
                                    rows={4}
                                    value={data.keperluan}
                                    onChange={(event) =>
                                        setData("keperluan", event.target.value)
                                    }
                                    placeholder="Tulis tujuan atau kegiatan"
                                    required
                                    maxLength={2000}
                                    className="w-full rounded-lg border-slate-300 text-sm focus:border-slate-700 focus:ring-slate-700"
                                />
                                {errors.keperluan && (
                                    <p className="mt-1 text-sm text-red-600">
                                        {errors.keperluan}
                                    </p>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={processing || !auth.user.nim}
                                className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {processing
                                    ? "Mengirim pengajuan..."
                                    : booking
                                      ? "Simpan perubahan"
                                      : "Ajukan Peminjaman"}
                            </button>
                        </form>

                        <aside className="rounded-2xl border border-slate-200 bg-white p-5">
                            <h2 className="font-semibold text-slate-900">
                                Yang perlu diketahui
                            </h2>
                            <ul className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
                                <li>
                                    {booking
                                        ? "Fasilitas dan jumlah tetap seperti pengajuan awal."
                                        : "Pilih jenis fasilitas; jumlah hanya diminta untuk peminjaman barang."}
                                </li>
                                {booking && (
                                    <li>
                                        Fasilitas tidak dapat diganti saat
                                        mengubah pengajuan. Perubahan jadwal
                                        tetap menunggu validasi admin.
                                    </li>
                                )}
                                <li>
                                    Nama dan NIM diambil dari akun dan tidak
                                    dapat diubah pada formulir ini.
                                </li>
                                <li>
                                    Jadwal yang bentrok dengan pengajuan aktif
                                    tidak dapat dikirim.
                                </li>
                                <li>
                                    Maksimal 3 pengajuan aktif. Pengajuan yang
                                    menunggu survei juga perlu diselesaikan.
                                </li>
                                <li>
                                    Pengajuan akan berstatus menunggu sampai
                                    divalidasi admin.
                                </li>
                                <li>
                                    Surat pengajuan bersifat opsional. Jika
                                    dilampirkan, admin dapat mengunduhnya.
                                </li>
                            </ul>
                        </aside>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}