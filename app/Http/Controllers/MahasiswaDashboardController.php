<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MahasiswaDashboardController extends Controller
{
    /**
     * Menampilkan kalender pada halaman utama mahasiswa.
     */
    public function index(): Response
    {
        return Inertia::render('mahasiswa/index');
    }

    /**
     * Mengambil jadwal peminjaman untuk rentang kalender yang sedang dibuka.
     * Identitas peminjam lain tidak dikirim ke halaman mahasiswa.
     */
    public function events(Request $request)
    {
        $validated = $request->validate([
            'start' => ['required', 'date'],
            'end' => ['required', 'date'],
        ]);

        // FullCalendar menggunakan tanggal akhir eksklusif.
        $start = substr($validated['start'], 0, 10);
        $end = substr($validated['end'], 0, 10);

        $bookings = Booking::query()
            ->with([
                'room:id,name',
                'item:id,name',
            ])
            ->where('tanggal', '>=', $start)
            ->where('tanggal', '<', $end)
            ->whereIn('status', [
                'menunggu',
                'disetujui',
                'menunggu_pengembalian',
                'menunggu_survei',
                'selesai',
            ])
            ->get([
                'id',
                'user_id',
                'jenis',
                'room_id',
                'item_id',
                'jumlah',
                'tanggal',
                'jam_mulai',
                'jam_selesai',
                'keperluan',
                'status',
            ]);

        $events = $bookings->map(function (Booking $booking) use ($request) {
            $date = substr((string) $booking->tanggal, 0, 10);
            $startTime = substr((string) $booking->jam_mulai, 0, 5);
            $endTime = substr((string) $booking->jam_selesai, 0, 5);

            if ($booking->jenis === 'ruangan') {
                $title = $booking->room?->name ?? 'Ruangan';
            } else {
                $itemName = $booking->item?->name ?? 'Barang';
                $title = $itemName . ' (' . ($booking->jumlah ?? 0) . ')';
            }

            return [
                'id' => (string) $booking->id,
                'title' => $title,
                'type' => $booking->jenis,
                'date' => $date,
                'start' => $date . 'T' . $startTime . ':00',
                'end' => $date . 'T' . $endTime . ':00',
                'time' => $startTime . ' - ' . $endTime . ' WITA',
                'activity' => $booking->keperluan,
                'status' => match ($booking->status) {
                    'menunggu' => 'Menunggu',
                    'disetujui' => 'Disetujui',
                    'ditolak' => 'Ditolak',
                    'menunggu_pengembalian' => 'Menunggu konfirmasi pengembalian',
                    'menunggu_survei' => 'Menunggu pemeriksaan survei',
                    'selesai' => 'Selesai',
                    default => 'Disetujui',
                },
                'isMine' => (int) $booking->user_id === (int) $request->user()->id,
            ];
        });

        return response()->json($events);
    }
}
