<?php

use App\Models\Booking;
use App\Models\Item;
use App\Models\Room;
use App\Models\User;
use Database\Seeders\FacilitySeeder;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

function createRoomForBooking(array $attributes = []): Room
{
    return Room::create(array_merge([
        'name' => 'DH 101',
        'building' => 'Gedung DH',
        'floor' => 'Lantai 1',
        'is_available' => true,
    ], $attributes));
}

function roomBookingPayload(Room $room, array $attributes = []): array
{
    return array_merge([
        'jenis' => 'ruangan',
        'room_id' => $room->id,
        'tanggal' => now()->addDay()->toDateString(),
        'jam_mulai' => '13:00',
        'jam_selesai' => '15:00',
        'keperluan' => 'Kegiatan mahasiswa',
    ], $attributes);
}

it('seeds the requested rooms and inventory idempotently', function () {
    $seeder = app(FacilitySeeder::class);
    $seeder->run();
    $seeder->run();

    expect(Room::query()->count())->toBe(14)
        ->and(Item::query()->count())->toBe(4)
        ->and(Room::query()->where('name', 'DH 105')->exists())->toBeTrue()
        ->and(Room::query()->where('name', 'Ruang Ujian')->exists())->toBeTrue()
        ->and(Item::query()->where('name', 'Kabel HDMI')->exists())->toBeTrue();
});

it('shows catalog data and allows a student to send a room request for admin validation', function () {
    $room = createRoomForBooking();
    $student = User::factory()->create(['role' => 'mahasiswa']);

    $this->actingAs($student)
        ->get(route('mahasiswa.katalog'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('mahasiswa/katalog')
            ->has('rooms', 1));

    $this->actingAs($student)
        ->get(route('mahasiswa.peminjaman.create', ['jenis' => 'ruangan']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('mahasiswa/peminjaman/create')
            ->where('selectedType', 'ruangan'));

    $this->actingAs($student)
        ->post(route('mahasiswa.peminjaman.store'), roomBookingPayload($room))
        ->assertRedirect(route('mahasiswa.peminjaman.index'));

    $booking = Booking::query()->sole();
    expect($booking->status)->toBe('menunggu')
        ->and($booking->user_id)->toBe($student->id);

    $this->actingAs($student)
        ->get(route('mahasiswa.kalender.events', [
            'start' => now()->toDateString(),
            'end' => now()->addDays(30)->toDateString(),
        ]))
        ->assertOk()
        ->assertJsonPath('0.title', 'DH 101')
        ->assertJsonPath('0.status', 'Menunggu');

    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)
        ->get(route('admin.pengajuan.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/Pengajuan/Index')
            ->has('bookings.data', 1));

    $this->actingAs($admin)
        ->patch(route('admin.pengajuan.status', $booking), [
            'status' => 'disetujui',
        ])
        ->assertRedirect();

    expect($booking->fresh()->status)->toBe('disetujui')
        ->and($booking->fresh()->reviewed_by)->toBe($admin->id);

    $this->actingAs($student)
        ->get(route('mahasiswa.peminjaman.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('mahasiswa/peminjaman/index')
            ->has('bookings.data', 1));
});

it('rejects overlapping room requests and prevents students from validating requests', function () {
    $room = createRoomForBooking();
    $student = User::factory()->create(['role' => 'mahasiswa']);
    $payload = roomBookingPayload($room);

    $this->actingAs($student)
        ->post(route('mahasiswa.peminjaman.store'), $payload)
        ->assertRedirect(route('mahasiswa.peminjaman.index'));

    $this->actingAs($student)
        ->from(route('mahasiswa.peminjaman.create'))
        ->post(route('mahasiswa.peminjaman.store'), $payload)
        ->assertSessionHasErrors('room_id');

    $booking = Booking::query()->sole();
    $this->actingAs($student)
        ->patch(route('admin.pengajuan.status', $booking), [
            'status' => 'disetujui',
        ])
        ->assertForbidden();

    expect($booking->fresh()->status)->toBe('menunggu');
});

it('allows students to update only their pending booking schedule', function () {
    Storage::fake('local');
    $room = createRoomForBooking();
    $student = User::factory()->create(['role' => 'mahasiswa']);
    $otherStudent = User::factory()->create(['role' => 'mahasiswa']);

    $this->actingAs($student)
        ->post(route('mahasiswa.peminjaman.store'), roomBookingPayload($room))
        ->assertRedirect(route('mahasiswa.peminjaman.index'));

    $booking = Booking::query()->sole();

    $this->actingAs($otherStudent)
        ->get(route('mahasiswa.peminjaman.edit', $booking))
        ->assertNotFound();

    $this->actingAs($student)
        ->get(route('mahasiswa.peminjaman.edit', $booking))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('mahasiswa/peminjaman/create')
            ->where('booking.id', $booking->id));

    $previousSuratPath = $booking->surat_path;
    $newDate = now()->addDays(2)->toDateString();
    $this->actingAs($student)
        ->post(route('mahasiswa.peminjaman.update', $booking), [
            '_method' => 'PUT',
            'tanggal' => $newDate,
            'jam_mulai' => '10:00',
            'jam_selesai' => '12:00',
            'keperluan' => 'Jadwal diperbarui',
        ])
        ->assertRedirect(route('mahasiswa.peminjaman.index'));

    expect($booking->fresh()->tanggal->format('Y-m-d'))->toBe($newDate)
        ->and($booking->fresh()->status)->toBe('menunggu')
        ->and($booking->fresh()->surat_path)->not->toBeNull();
    Storage::disk('local')->assertExists($booking->fresh()->surat_path);
    expect($booking->fresh()->surat_path)->not->toBe($previousSuratPath);
    Storage::disk('local')->assertMissing($previousSuratPath);

    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)
        ->patch(route('admin.pengajuan.status', $booking), [
            'status' => 'disetujui',
        ])
        ->assertRedirect();

    $this->actingAs($student)
        ->put(route('mahasiswa.peminjaman.update', $booking), [
            'tanggal' => now()->addDays(3)->toDateString(),
            'jam_mulai' => '10:00',
            'jam_selesai' => '12:00',
            'keperluan' => 'Perubahan setelah disetujui',
        ])
        ->assertForbidden();
});

it('allows a room request to start exactly when an earlier booking ends', function () {
    $room = createRoomForBooking();
    $student = User::factory()->create(['role' => 'mahasiswa']);
    $date = now()->addDay()->toDateString();

    $this->actingAs($student)
        ->post(route('mahasiswa.peminjaman.store'), roomBookingPayload($room, [
            'tanggal' => $date,
            'jam_mulai' => '13:00',
            'jam_selesai' => '15:00',
        ]))
        ->assertRedirect(route('mahasiswa.peminjaman.index'));

    $this->actingAs($student)
        ->post(route('mahasiswa.peminjaman.store'), roomBookingPayload($room, [
            'tanggal' => $date,
            'jam_mulai' => '15:00',
            'jam_selesai' => '16:00',
        ]))
        ->assertRedirect(route('mahasiswa.peminjaman.index'));

    expect(Booking::query()->count())->toBe(2);
});

it('limits students to three active requests', function () {
    $room = createRoomForBooking();
    $student = User::factory()->create(['role' => 'mahasiswa']);

    foreach ([1, 2, 3] as $daysAhead) {
        $this->actingAs($student)
            ->post(route('mahasiswa.peminjaman.store'), roomBookingPayload($room, [
                'tanggal' => now()->addDays($daysAhead)->toDateString(),
            ]))
            ->assertRedirect(route('mahasiswa.peminjaman.index'));
    }

    $this->actingAs($student)
        ->from(route('mahasiswa.peminjaman.create'))
        ->post(route('mahasiswa.peminjaman.store'), roomBookingPayload($room, [
            'tanggal' => now()->addDays(4)->toDateString(),
        ]))
        ->assertSessionHasErrors('jenis');

    expect(Booking::query()->count())->toBe(3);
});

it('checks item stock and creates private PDF letters for student and admin', function () {
    Storage::fake('local');
    $item = Item::create([
        'name' => 'Proyektor',
        'category' => 'Elektronik',
        'total_quantity' => 4,
        'available_quantity' => 2,
        'is_available' => true,
    ]);
    $student = User::factory()->create(['role' => 'mahasiswa']);
    $payload = [
        'jenis' => 'barang',
        'item_id' => $item->id,
        'jumlah' => 3,
        'tanggal' => now()->addDay()->toDateString(),
        'jam_mulai' => '09:00',
        'jam_selesai' => '10:00',
        'keperluan' => 'Presentasi',
    ];

    $this->actingAs($student)
        ->from(route('mahasiswa.peminjaman.create'))
        ->post(route('mahasiswa.peminjaman.store'), $payload)
        ->assertSessionHasErrors('item_id');

    $payload['jumlah'] = 1;
    $this->actingAs($student)
        ->post(route('mahasiswa.peminjaman.store'), $payload)
        ->assertRedirect(route('mahasiswa.peminjaman.index'));

    $booking = Booking::query()->sole();
    expect($booking->jumlah)->toBe(1)
        ->and($booking->status)->toBe('menunggu');
    Storage::disk('local')->assertExists($booking->surat_path);
    expect(Storage::disk('local')->get($booking->surat_path))->toStartWith('%PDF');

    $this->actingAs($student)
        ->get(route('admin.pengajuan.surat', $booking))
        ->assertForbidden();

    $this->actingAs($student)
        ->get(route('mahasiswa.peminjaman.surat', $booking))
        ->assertOk()
        ->assertDownload('surat-pengajuan-'.$booking->id.'.pdf');

    $anotherStudent = User::factory()->create(['role' => 'mahasiswa']);
    $this->actingAs($anotherStudent)
        ->get(route('mahasiswa.peminjaman.surat', $booking))
        ->assertNotFound();

    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)
        ->get(route('admin.pengajuan.surat', $booking))
        ->assertOk()
        ->assertHeader('content-disposition', 'inline; filename="surat-pengajuan-'.$booking->id.'.pdf"');

    $payload['jumlah'] = 2;
    $payload['tanggal'] = now()->addDay()->toDateString();
    $payload['jam_mulai'] = '09:30';
    $payload['jam_selesai'] = '10:30';
    $this->actingAs($student)
        ->from(route('mahasiswa.peminjaman.create'))
        ->post(route('mahasiswa.peminjaman.store'), $payload)
        ->assertSessionHasErrors('item_id');
});

it('records a room return report and completes it after admin confirmation', function () {
    $room = createRoomForBooking();
    $student = User::factory()->create(['role' => 'mahasiswa']);
    $otherStudent = User::factory()->create(['role' => 'mahasiswa']);
    $admin = User::factory()->create(['role' => 'admin']);
    $booking = Booking::create([
        'user_id' => $student->id,
        'room_id' => $room->id,
        'jenis' => 'ruangan',
        'jumlah' => 1,
        'tanggal' => now()->subDay()->toDateString(),
        'jam_mulai' => '09:00',
        'jam_selesai' => '10:00',
        'keperluan' => 'Kegiatan mahasiswa',
        'status' => 'disetujui',
    ]);

    $this->actingAs($student)
        ->get(route('mahasiswa.pengembalian.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('mahasiswa/pengembalian/index')
            ->where('bookings.data.0.can_report', true));

    $this->actingAs($otherStudent)
        ->post(route('mahasiswa.pengembalian.store', $booking), [
            'return_report' => 'Laporan milik mahasiswa lain.',
        ])
        ->assertNotFound();

    $this->actingAs($student)
        ->post(route('mahasiswa.pengembalian.store', $booking), [
            'return_report' => 'Ruangan telah digunakan dan ditinggalkan dalam keadaan bersih.',
        ])
        ->assertRedirect(route('mahasiswa.pengembalian.index'));

    expect($booking->fresh()->status)->toBe('menunggu_pengembalian')
        ->and($booking->fresh()->returned_at)->not->toBeNull();

    $this->actingAs($student)
        ->patch(route('admin.pengembalian.complete', $booking))
        ->assertForbidden();

    $this->actingAs($admin)
        ->get(route('admin.pengembalian.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/Pengembalian/Index')
            ->where('bookings.data.0.return_report', 'Ruangan telah digunakan dan ditinggalkan dalam keadaan bersih.'));

    $this->actingAs($admin)
        ->patch(route('admin.pengembalian.complete', $booking))
        ->assertRedirect();

    expect($booking->fresh()->status)->toBe('selesai')
        ->and($booking->fresh()->completed_by)->toBe($admin->id)
        ->and($booking->fresh()->completed_at)->not->toBeNull();

    $this->actingAs($student)
        ->get(route('mahasiswa.peminjaman.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('bookings.data.0.status', 'selesai')
            ->where('bookings.data.0.return_report', 'Ruangan telah digunakan dan ditinggalkan dalam keadaan bersih.')
            ->where('bookings.data.0.completed_by_name', $admin->name));

    $this->actingAs($student)
        ->from(route('mahasiswa.pengembalian.index'))
        ->post(route('mahasiswa.pengembalian.store', $booking), [
            'return_report' => 'Laporan ulang.',
        ])
        ->assertSessionHasErrors('return_report');
});

it('requires an item condition survey and a finished schedule before accepting return reports', function () {
    $student = User::factory()->create(['role' => 'mahasiswa']);
    $item = Item::create([
        'name' => 'Proyektor',
        'category' => 'Elektronik',
        'total_quantity' => 2,
        'available_quantity' => 2,
        'is_available' => true,
    ]);
    $booking = Booking::create([
        'user_id' => $student->id,
        'item_id' => $item->id,
        'jenis' => 'barang',
        'jumlah' => 1,
        'tanggal' => now()->subDay()->toDateString(),
        'jam_mulai' => '09:00',
        'jam_selesai' => '10:00',
        'keperluan' => 'Presentasi',
        'status' => 'disetujui',
    ]);

    $this->actingAs($student)
        ->from(route('mahasiswa.pengembalian.index'))
        ->post(route('mahasiswa.pengembalian.store', $booking), [
            'return_report' => 'Barang sudah dikembalikan.',
        ])
        ->assertSessionHasErrors('item_condition');

    expect($booking->fresh()->status)->toBe('disetujui');

    $this->actingAs($student)
        ->post(route('mahasiswa.pengembalian.store', $booking), [
            'return_report' => 'Barang sudah dikembalikan.',
            'item_condition' => 'baik',
            'item_condition_notes' => 'Tidak ada kerusakan.',
        ])
        ->assertRedirect(route('mahasiswa.pengembalian.index'));

    expect($booking->fresh()->status)->toBe('menunggu_survei')
        ->and($booking->fresh()->item_condition)->toBe('baik')
        ->and($booking->fresh()->item_condition_notes)->toBe('Tidak ada kerusakan.');

    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)
        ->patch(route('admin.pengembalian.complete', $booking))
        ->assertRedirect();

    expect($booking->fresh()->status)->toBe('selesai');

    $futureBooking = Booking::create([
        'user_id' => $student->id,
        'room_id' => createRoomForBooking(['name' => 'DH 102'])->id,
        'jenis' => 'ruangan',
        'jumlah' => 1,
        'tanggal' => now()->addDay()->toDateString(),
        'jam_mulai' => '09:00',
        'jam_selesai' => '10:00',
        'keperluan' => 'Kegiatan mahasiswa',
        'status' => 'disetujui',
    ]);

    $this->actingAs($student)
        ->from(route('mahasiswa.pengembalian.index'))
        ->post(route('mahasiswa.pengembalian.store', $futureBooking), [
            'return_report' => 'Penggunaan selesai.',
        ])
        ->assertSessionHasErrors('return_report');

    expect($futureBooking->fresh()->status)->toBe('disetujui');
});
