<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Item;
use App\Models\Room;
use App\Services\BookingAvailability;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;


class AdminController extends Controller
{
    public function __construct(private readonly BookingAvailability $availability) {}

    public function applications(): Response
    {
        return Inertia::render('admin/Pengajuan/Index', [
            'bookings' => Booking::query()
                ->with(['user:id,name,email,nim', 'room:id,name', 'item:id,name'])
                ->latest()
                ->paginate(20)
                ->through(fn(Booking $booking) => [
                    'id' => $booking->id,
                    'student' => [
                        'name' => $booking->user->name,
                        'nim' => $booking->user->nim,
                        'email' => $booking->user->email,
                    ],
                    'jenis' => $booking->jenis,
                    'fasilitas' => $booking->room?->name ?? $booking->item?->name,
                    'jumlah' => $booking->jumlah,
                    'tanggal' => $booking->tanggal->format('Y-m-d'),
                    'jam_mulai' => substr((string) $booking->jam_mulai, 0, 5),
                    'jam_selesai' => substr((string) $booking->jam_selesai, 0, 5),
                    'keperluan' => $booking->keperluan,
                    'status' => $booking->status,
                    'catatan_admin' => $booking->catatan_admin,
                    'has_surat' => filled($booking->surat_path),
                ]),
        ]);
    }

    public function returns(): Response
    {
        return Inertia::render('admin/Pengembalian/Index', [
            'bookings' => Booking::query()
                ->with(['user:id,name,email,nim', 'room:id,name', 'item:id,name'])
                ->whereIn('status', ['menunggu_pengembalian', 'menunggu_survei'])
                ->latest('returned_at')
                ->paginate(20)
                ->through(fn (Booking $booking) => [
                    'id' => $booking->id,
                    'student' => [
                        'name' => $booking->user->name,
                        'nim' => $booking->user->nim,
                    ],
                    'jenis' => $booking->jenis,
                    'fasilitas' => $booking->room?->name ?? $booking->item?->name,
                    'jumlah' => $booking->jumlah,
                    'return_report' => $booking->return_report,
                    'item_condition' => $booking->item_condition,
                    'item_condition_notes' => $booking->item_condition_notes,
                    'returned_at' => $booking->returned_at?->toIso8601String(),
                ]),
        ]);
    }

    public function completeReturn(Request $request, Booking $booking): RedirectResponse
    {
        DB::transaction(function () use ($request, $booking): void {
            $booking = Booking::query()->lockForUpdate()->findOrFail($booking->id);

            if (! in_array($booking->status, ['menunggu_pengembalian', 'menunggu_survei'], true)
                || blank($booking->return_report)
                || ($booking->jenis === 'barang' && blank($booking->item_condition))) {
                throw ValidationException::withMessages([
                    'status' => 'Pengembalian belum siap dikonfirmasi atau datanya belum lengkap.',
                ]);
            }

            $booking->update([
                'status' => 'selesai',
                'completed_at' => now(),
                'completed_by' => $request->user()->id,
            ]);
        });

        return back()->with('success', 'Pengembalian dikonfirmasi. Status peminjaman menjadi Selesai.');
    }

    public function updateStatus(Request $request, Booking $booking): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['disetujui', 'ditolak'])],
            'catatan_admin' => ['nullable', 'string', 'max:1000'],
        ]);

        DB::transaction(function () use ($request, $booking, $validated): void {
            $booking = Booking::query()->lockForUpdate()->findOrFail($booking->id);

            if ($booking->status !== 'menunggu') {
                throw ValidationException::withMessages([
                    'status' => 'Pengajuan ini sudah divalidasi sebelumnya.',
                ]);
            }

            if ($validated['status'] === 'disetujui') {
                if ($booking->room_id) {
                    $room = Room::query()->lockForUpdate()->find($booking->room_id);
                    if (! $room || ! $room->is_available || $this->availability->roomHasConflict(
                        $booking->room_id,
                        $booking->tanggal->format('Y-m-d'),
                        substr((string) $booking->jam_mulai, 0, 5),
                        substr((string) $booking->jam_selesai, 0, 5),
                        $booking->id,
                    )) {
                        throw ValidationException::withMessages([
                            'status' => 'Ruangan tidak lagi tersedia pada jadwal tersebut.',
                        ]);
                    }
                } elseif ($booking->item_id) {
                    $item = Item::query()->lockForUpdate()->find($booking->item_id);
                    if (! $item || ! $item->is_available || $this->availability->reservedItemQuantity(
                        $booking->item_id,
                        $booking->tanggal->format('Y-m-d'),
                        substr((string) $booking->jam_mulai, 0, 5),
                        substr((string) $booking->jam_selesai, 0, 5),
                        $booking->id,
                    ) + $booking->jumlah > $item->available_quantity) {
                        throw ValidationException::withMessages([
                            'status' => 'Stok barang tidak lagi mencukupi pada jadwal tersebut.',
                        ]);
                    }
                }
            }

            $booking->update([
                'status' => $validated['status'],
                'catatan_admin' => $validated['catatan_admin'] ?? null,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);
        });

        return back()->with(
            'success',
            $validated['status'] === 'disetujui'
                ? 'Pengajuan berhasil disetujui.'
                : 'Pengajuan berhasil ditolak.',
        );
    }

    public function downloadAttachment(Booking $booking): BinaryFileResponse
    {
        abort_unless($booking->surat_path && Storage::disk('local')->exists($booking->surat_path), 404);

        return response()->file(Storage::disk('local')->path($booking->surat_path), [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="surat-pengajuan-'.$booking->id.'.pdf"',
        ]);
    }
}
