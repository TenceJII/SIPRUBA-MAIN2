import React from "react";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { Link } from "@inertiajs/react";

const summary = (pendingCount: number) => [
    {
        label: "Menunggu validasi",
        value: pendingCount,
        detail: "Pengajuan menunggu ditinjau",
    },
    { label: "Disetujui hari ini", value: 0, detail: "Tidak ada persetujuan" },
    { label: "Survei belum dicek", value: 0, detail: "Belum ada laporan" },
    { label: "Barang rusak", value: 0, detail: "Belum ada laporan rusak" },
];

function SectionCard({
    title,
    description,
    children,
}: {
    title: string;
    description: string;
    children: React.ReactNode;
}) {
    return (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4">
                <h2 className="text-sm font-semibold text-slate-900">
                    {title}
                </h2>
                <p className="mt-1 text-xs text-slate-500">{description}</p>
            </div>
            {children}
        </section>
    );
}

function EmptyState({ children }: { children: React.ReactNode }) {
    return (
        <p className="rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
            {children}
        </p>
    );
}

export default function Dashboard({ pendingCount }: { pendingCount: number }) {
    const today = new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(new Date());

    return (
        <AuthenticatedLayout>
            <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 md:p-6">
                <div className="mx-auto max-w-7xl space-y-5">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <h1 className="text-xl font-bold tracking-tight text-slate-900">
                            Dashboard TU
                        </h1>
                        <p className="text-xs capitalize text-slate-500">
                            {today}
                        </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        {summary(pendingCount).map((item) => (
                            <section
                                key={item.label}
                                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                            >
                                <p className="text-xs text-slate-500">
                                    {item.label}
                                </p>
                                <p className="mt-1 text-2xl font-semibold text-slate-900">
                                    {item.value}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                    {item.detail}
                                </p>
                            </section>
                        ))}
                    </div>

                    <SectionCard
                        title="Antrian pengajuan"
                        description="Diurutkan dari yang paling dulu masuk. Indikator bentrok dicek otomatis oleh sistem."
                    >
                        {pendingCount > 0 ? (
                            <div className="flex flex-col items-center gap-3 rounded-lg border border-slate-200 px-4 py-6 text-center">
                                <p className="text-sm text-slate-700">
                                    Ada {pendingCount} pengajuan menunggu
                                    validasi.
                                </p>
                                <Link
                                    href="/admin/pengajuan-masuk"
                                    className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
                                >
                                    Tinjau pengajuan
                                </Link>
                            </div>
                        ) : (
                            <EmptyState>
                                Belum ada pengajuan peminjaman.
                            </EmptyState>
                        )}
                    </SectionCard>

                    <div className="grid gap-5 lg:grid-cols-2">
                        <SectionCard
                            title="Hasil survei terbaru"
                            description="Laporan kondisi barang dari mahasiswa."
                        >
                            <EmptyState>Belum ada hasil survei.</EmptyState>
                        </SectionCard>
                        <SectionCard
                            title="Jadwal hari ini"
                            description="Ruangan dan barang yang sedang dipakai."
                        >
                            <EmptyState>
                                Tidak ada jadwal peminjaman hari ini.
                            </EmptyState>
                        </SectionCard>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
