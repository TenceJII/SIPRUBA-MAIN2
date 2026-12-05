<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Item;
use App\Models\Room;
use App\Models\User;
use App\Services\BookingAvailability;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class PeminjamanController extends Controller
{
    public function __construct(private readonly BookingAvailability $availability) {}

    public function create(Request $request): Response
    {
        return Inertia::render('mahasiswa/peminjaman/create', [
            'rooms' => Room::query()
                ->where('is_available', true)
                ->orderBy('name')
                ->get(['id', 'name', 'building', 'floor', 'capacity']),
            'items' => Item::query()
                ->where('is_available', true)
                ->where('available_quantity', '>', 0)
                ->orderBy('name')
                ->get(['id', 'name', 'category', 'total_quantity', 'available_quantity']),
            'selectedType' => $request->query('jenis', 'ruangan'),
            'selectedRoomId' => $request->query('room_id'),
            'selectedItemId' => $request->query('item_id'),
            'selectedDate' => $request->query('tanggal'),
        ]);
    }

    public function index(Request $request): Response
    {
        return Inertia::render('mahasiswa/peminjaman/index', [
            'bookings' => Booking::query()
                ->with(['room:id,name', 'item:id,name', 'reviewer:id,name', 'completer:id,name'])
                ->where('user_id', $request->user()->id)
                ->latest()
                ->paginate(15)
                ->through(fn (Booking $booking) => [
                    'id' => $booking->id,
                    'jenis' => $booking->jenis,
                    'fasilitas' => $booking->room?->name ?? $booking->item?->name,
                    'has_surat' => filled($booking->surat_path),
                    'jumlah' => $booking->jumlah,
                    'tanggal' => $booking->tanggal->format('Y-m-d'),
                    'jam_mulai' => substr((string) $booking->jam_mulai, 0, 5),
                    'jam_selesai' => substr((string) $booking->jam_selesai, 0, 5),
                    'keperluan' => $booking->keperluan,
                    'status' => $booking->status,
                    'catatan_admin' => $booking->catatan_admin,
                    'return_report' => $booking->return_report,
                    'item_condition' => $booking->item_condition,
                    'item_condition_notes' => $booking->item_condition_notes,
                    'returned_at' => $booking->returned_at?->toIso8601String(),
                    'completed_at' => $booking->completed_at?->toIso8601String(),
                    'reviewed_at' => $booking->reviewed_at?->toIso8601String(),
                    'reviewer_name' => $booking->reviewer?->name,
                    'completed_by_name' => $booking->completer?->name,
                ]),
        ]);
    }

    public function returns(Request $request): Response
    {
        return Inertia::render('mahasiswa/pengembalian/index', [
            'bookings' => Booking::query()
                ->with(['room:id,name', 'item:id,name'])
                ->where('user_id', $request->user()->id)
                ->whereIn('status', [
                    'disetujui',
                    'menunggu_pengembalian',
                    'menunggu_survei',
                    'selesai',
                ])
                ->latest()
                ->paginate(15)
                ->through(fn (Booking $booking) => [
                    'id' => $booking->id,
                    'jenis' => $booking->jenis,
                    'fasilitas' => $booking->room?->name ?? $booking->item?->name,
                    'jumlah' => $booking->jumlah,
                    'tanggal' => $booking->tanggal->format('Y-m-d'),
                    'jam_selesai' => substr((string) $booking->jam_selesai, 0, 5),
                    'status' => $booking->status,
                    'can_report' => $booking->status === 'disetujui'
                        && Carbon::parse(
                            $booking->tanggal->format('Y-m-d').' '.$booking->jam_selesai,
                            'Asia/Makassar',
                        )->lessThanOrEqualTo(now('Asia/Makassar')),
                    'return_report' => $booking->return_report,
                    'item_condition' => $booking->item_condition,
                    'item_condition_notes' => $booking->item_condition_notes,
                    'returned_at' => $booking->returned_at?->toIso8601String(),
                    'completed_at' => $booking->completed_at?->toIso8601String(),
                ]),
        ]);
    }

    public function submitReturn(Request $request, Booking $booking): RedirectResponse
    {
        $validated = $request->validate([
            'return_report' => ['required', 'string', 'max:2000'],
            'item_condition' => ['nullable', Rule::in(['baik', 'rusak_ringan', 'rusak_berat'])],
            'item_condition_notes' => ['nullable', 'string', 'max:1000'],
        ], [
            'return_report.required' => 'Laporan penyelesaian penggunaan wajib diisi.',
            'item_condition.in' => 'Pilih kondisi barang yang tersedia.',
        ]);

        DB::transaction(function () use ($request, $booking, $validated): void {
            $booking = Booking::query()
                ->where('user_id', $request->user()->id)
                ->lockForUpdate()
                ->findOrFail($booking->id);

            if ($booking->status !== 'disetujui') {
                throw ValidationException::withMessages([
                    'return_report' => 'Peminjaman ini tidak dapat dilaporkan untuk pengembalian.',
                ]);
            }

            $scheduledEnd = Carbon::parse(
                $booking->tanggal->format('Y-m-d').' '.$booking->jam_selesai,
                'Asia/Makassar',
            );
            if ($scheduledEnd->isAfter(now('Asia/Makassar'))) {
                throw ValidationException::withMessages([
                    'return_report' => 'Laporan pengembalian hanya dapat dikirim setelah jadwal penggunaan selesai.',
                ]);
            }

            if ($booking->jenis === 'barang' && blank($validated['item_condition'] ?? null)) {
                throw ValidationException::withMessages([
                    'item_condition' => 'Survei kondisi barang wajib diisi sebelum pengembalian dilaporkan.',
                ]);
            }

            $booking->update([
                'status' => $booking->jenis === 'barang'
                    ? 'menunggu_survei'
                    : 'menunggu_pengembalian',
                'return_report' => $validated['return_report'],
                'item_condition' => $booking->jenis === 'barang'
                    ? $validated['item_condition']
                    : null,
                'item_condition_notes' => $booking->jenis === 'barang'
                    ? ($validated['item_condition_notes'] ?? null)
                    : null,
                'returned_at' => now(),
            ]);
        });

        return to_route('mahasiswa.pengembalian.index')
            ->with('success', 'Laporan pengembalian berhasil dikirim dan menunggu pemeriksaan Admin.');
    }

    public function downloadLetter(Request $request, Booking $booking): StreamedResponse
    {
        $booking = Booking::query()
            ->where('user_id', $request->user()->id)
            ->findOrFail($booking->id);

        abort_unless($booking->surat_path && Storage::disk('local')->exists($booking->surat_path), 404);

        return Storage::disk('local')->download(
            $booking->surat_path,
            'surat-pengajuan-'.$booking->id.'.pdf',
            ['Content-Type' => 'application/pdf'],
        );
    }

    public function edit(Request $request, Booking $booking): Response
    {
        $booking = $this->pendingBookingFor($request, $booking->id);
        $booking->load(['room:id,name', 'item:id,name']);

        return Inertia::render('mahasiswa/peminjaman/create', [
            'rooms' => Room::query()->orderBy('name')->get(['id', 'name', 'building', 'floor', 'capacity']),
            'items' => Item::query()->orderBy('name')->get([
                'id',
                'name',
                'category',
                'total_quantity',
                'available_quantity',
            ]),
            'selectedType' => $booking->jenis,
            'selectedRoomId' => (string) $booking->room_id,
            'selectedItemId' => (string) $booking->item_id,
            'selectedDate' => $booking->tanggal->format('Y-m-d'),
            'booking' => [
                'id' => $booking->id,
                'jenis' => $booking->jenis,
                'room_id' => (string) $booking->room_id,
                'item_id' => (string) $booking->item_id,
                'fasilitas' => $booking->room?->name ?? $booking->item?->name,
                'jumlah' => (string) $booking->jumlah,
                'tanggal' => $booking->tanggal->format('Y-m-d'),
                'jam_mulai' => substr((string) $booking->jam_mulai, 0, 5),
                'jam_selesai' => substr((string) $booking->jam_selesai, 0, 5),
                'keperluan' => $booking->keperluan,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        if (blank($request->user()->nim)) {
            throw ValidationException::withMessages([
                'nim' => 'Lengkapi NIM terlebih dahulu melalui halaman profil.',
            ]);
        }

        $validated = $request->validate([
            'jenis' => ['required', Rule::in(['ruangan', 'barang'])],
            'room_id' => ['nullable', 'required_if:jenis,ruangan', 'integer', 'exists:rooms,id'],
            'item_id' => ['nullable', 'required_if:jenis,barang', 'integer', 'exists:items,id'],
            'jumlah' => ['nullable', 'required_if:jenis,barang', 'integer', 'min:1'],
            'tanggal' => [
                'required',
                'date',
                'after_or_equal:'.now('Asia/Makassar')->toDateString(),
            ],
            'jam_mulai' => ['required', 'date_format:H:i'],
            'jam_selesai' => ['required', 'date_format:H:i', 'after:jam_mulai'],
            'keperluan' => ['required', 'string', 'max:2000'],
        ], [
            'tanggal.after_or_equal' => 'Tanggal peminjaman tidak boleh sebelum hari ini.',
            'jam_selesai.after' => 'Jam selesai harus setelah jam mulai.',
        ]);

        $suratPath = null;

        try {
            DB::transaction(function () use ($request, $validated, &$suratPath): void {
                User::query()
                    ->lockForUpdate()
                    ->findOrFail($request->user()->id);

                $activeBookings = Booking::query()
                    ->where('user_id', $request->user()->id)
                    ->where(function ($query): void {
                        $query->whereIn('status', [
                            'menunggu',
                            'menunggu_pengembalian',
                            'menunggu_survei',
                        ])
                            ->orWhere(function ($query): void {
                                $query->where('status', 'disetujui')
                                    ->whereDate('tanggal', '>=', now('Asia/Makassar')->toDateString());
                            });
                    })
                    ->count();

                if ($activeBookings >= 3) {
                    throw ValidationException::withMessages([
                        'jenis' => 'Maksimal 3 pengajuan aktif. Selesaikan pengajuan sebelumnya terlebih dahulu.',
                    ]);
                }

                $room = null;
                $item = null;
                $quantity = 1;

                if ($validated['jenis'] === 'ruangan') {
                    $room = Room::query()
                        ->where('is_available', true)
                        ->lockForUpdate()
                        ->find($validated['room_id']);

                    if (! $room) {
                        throw ValidationException::withMessages([
                            'room_id' => 'Ruangan tersebut sedang tidak tersedia.',
                        ]);
                    }

                    if ($this->availability->roomHasConflict(
                        $room->id,
                        $validated['tanggal'],
                        $validated['jam_mulai'],
                        $validated['jam_selesai'],
                    )) {
                        throw ValidationException::withMessages([
                            'room_id' => 'Ruangan sudah memiliki pengajuan atau jadwal pada waktu tersebut.',
                        ]);
                    }
                } else {
                    $item = Item::query()
                        ->where('is_available', true)
                        ->lockForUpdate()
                        ->find($validated['item_id']);
                    $quantity = (int) $validated['jumlah'];

                    if (! $item || $item->available_quantity < $quantity) {
                        throw ValidationException::withMessages([
                            'item_id' => 'Jumlah barang yang diminta melebihi stok yang tersedia.',
                        ]);
                    }

                    $reserved = $this->availability->reservedItemQuantity(
                        $item->id,
                        $validated['tanggal'],
                        $validated['jam_mulai'],
                        $validated['jam_selesai'],
                    );

                    if ($reserved + $quantity > $item->available_quantity) {
                        throw ValidationException::withMessages([
                            'item_id' => 'Stok barang tidak mencukupi pada waktu tersebut.',
                        ]);
                    }
                }

                $booking = Booking::create([
                    'user_id' => $request->user()->id,
                    'room_id' => $room?->id,
                    'item_id' => $item?->id,
                    'jenis' => $validated['jenis'],
                    'jumlah' => $quantity,
                    'tanggal' => $validated['tanggal'],
                    'jam_mulai' => $validated['jam_mulai'],
                    'jam_selesai' => $validated['jam_selesai'],
                    'keperluan' => $validated['keperluan'],
                    'status' => 'menunggu',
                ]);

                $suratPath = $this->generateBookingLetter($booking);
                $booking->update(['surat_path' => $suratPath]);
            });
        } catch (Throwable $exception) {
            if ($suratPath) {
                Storage::disk('local')->delete($suratPath);
            }

            throw $exception;
        }

        return to_route('mahasiswa.peminjaman.index')
            ->with('success', 'Pengajuan peminjaman berhasil dikirim dan menunggu validasi admin.');
    }

    public function update(Request $request, Booking $booking): RedirectResponse
    {
        $this->pendingBookingFor($request, $booking->id);

        $validated = $request->validate([
            'tanggal' => [
                'required',
                'date',
                'after_or_equal:'.now('Asia/Makassar')->toDateString(),
            ],
            'jam_mulai' => ['required', 'date_format:H:i'],
            'jam_selesai' => ['required', 'date_format:H:i', 'after:jam_mulai'],
            'keperluan' => ['required', 'string', 'max:2000'],
        ], [
            'tanggal.after_or_equal' => 'Tanggal peminjaman tidak boleh sebelum hari ini.',
            'jam_selesai.after' => 'Jam selesai harus setelah jam mulai.',
        ]);

        $newSuratPath = null;
        $oldSuratPath = null;

        try {
            DB::transaction(function () use ($request, $booking, $validated, &$newSuratPath, &$oldSuratPath): void {
                $booking = $this->pendingBookingFor($request, $booking->id, true);

                if ($booking->room_id) {
                    $room = Room::query()->lockForUpdate()->find($booking->room_id);
                    if (! $room || ! $room->is_available || $this->availability->roomHasConflict(
                        $booking->room_id,
                        $validated['tanggal'],
                        $validated['jam_mulai'],
                        $validated['jam_selesai'],
                        $booking->id,
                    )) {
                        throw ValidationException::withMessages([
                            'tanggal' => 'Ruangan tidak tersedia pada tanggal atau waktu tersebut.',
                        ]);
                    }
                } elseif ($booking->item_id) {
                    $item = Item::query()->lockForUpdate()->find($booking->item_id);
                    if (! $item || ! $item->is_available || $booking->jumlah > $item->available_quantity) {
                        throw ValidationException::withMessages([
                            'tanggal' => 'Barang yang diajukan tidak lagi tersedia.',
                        ]);
                    }

                    $reserved = $this->availability->reservedItemQuantity(
                        $booking->item_id,
                        $validated['tanggal'],
                        $validated['jam_mulai'],
                        $validated['jam_selesai'],
                        $booking->id,
                    );

                    if ($reserved + $booking->jumlah > $item->available_quantity) {
                        throw ValidationException::withMessages([
                            'tanggal' => 'Stok barang tidak mencukupi pada tanggal atau waktu tersebut.',
                        ]);
                    }
                }

                $oldSuratPath = $booking->surat_path;
                $booking->update([
                    'tanggal' => $validated['tanggal'],
                    'jam_mulai' => $validated['jam_mulai'],
                    'jam_selesai' => $validated['jam_selesai'],
                    'keperluan' => $validated['keperluan'],
                ]);

                $newSuratPath = $this->generateBookingLetter($booking);
                $booking->update(['surat_path' => $newSuratPath]);
            });
        } catch (Throwable $exception) {
            if ($newSuratPath) {
                Storage::disk('local')->delete($newSuratPath);
            }

            throw $exception;
        }

        if ($newSuratPath && $oldSuratPath && $newSuratPath !== $oldSuratPath) {
            Storage::disk('local')->delete($oldSuratPath);
        }

        return to_route('mahasiswa.peminjaman.index')
            ->with('success', 'Pengajuan berhasil diperbarui dan tetap menunggu validasi admin.');
    }

    private function generateBookingLetter(Booking $booking): string
    {
        $booking->load(['user:id,name,email,nim', 'room:id,name', 'item:id,name']);
        $path = 'booking-documents/surat-pengajuan-'.$booking->id.'-'.Str::uuid().'.pdf';
        $pdf = Pdf::loadView('pdf.booking-letter', [
            'booking' => $booking,
            'generatedAt' => now('Asia/Makassar'),
        ])->setPaper('a4');

        if (! Storage::disk('local')->put($path, $pdf->output())) {
            throw new RuntimeException('Surat pengajuan PDF gagal disimpan.');
        }

        return $path;
    }

    private function pendingBookingFor(Request $request, int $bookingId, bool $lockForUpdate = false): Booking
    {
        $booking = Booking::query()
            ->where('user_id', $request->user()->id)
            ->when($lockForUpdate, fn ($query) => $query->lockForUpdate())
            ->findOrFail($bookingId);

        abort_unless($booking->status === 'menunggu', 403, 'Hanya pengajuan yang menunggu validasi yang dapat diubah.');

        return $booking;
    }
}
