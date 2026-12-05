<?php

namespace App\Services;

use App\Models\Booking;

class BookingAvailability
{
    private const ACTIVE_STATUSES = [
        'menunggu',
        'disetujui',
        'menunggu_pengembalian',
        'menunggu_survei',
    ];

    public function roomHasConflict(
        int $roomId,
        string $date,
        string $startTime,
        string $endTime,
        ?int $exceptBookingId = null,
    ): bool {
        return $this->overlappingBookings($date, $startTime, $endTime)
            ->where('room_id', $roomId)
            ->when($exceptBookingId, fn ($query) => $query->where('id', '!=', $exceptBookingId))
            ->exists();
    }

    public function reservedItemQuantity(
        int $itemId,
        string $date,
        string $startTime,
        string $endTime,
        ?int $exceptBookingId = null,
    ): int {
        return (int) $this->overlappingBookings($date, $startTime, $endTime)
            ->where('item_id', $itemId)
            ->when($exceptBookingId, fn ($query) => $query->where('id', '!=', $exceptBookingId))
            ->sum('jumlah');
    }

    private function overlappingBookings(string $date, string $startTime, string $endTime)
    {
        return Booking::query()
            ->whereDate('tanggal', $date)
            ->whereIn('status', self::ACTIVE_STATUSES)
            ->where('jam_mulai', '<', $this->normalizeTime($endTime))
            ->where('jam_selesai', '>', $this->normalizeTime($startTime));
    }

    private function normalizeTime(string $time): string
    {
        return strlen($time) === 5 ? $time.':00' : $time;
    }
}
