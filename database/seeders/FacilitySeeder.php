<?php

namespace Database\Seeders;

use App\Models\Item;
use App\Models\Room;
use Illuminate\Database\Seeder;

class FacilitySeeder extends Seeder
{
    public function run(): void
    {
        $rooms = [];

        foreach (array_merge(range(101, 105), range(201, 205)) as $number) {
            $rooms[] = [
                'name' => 'DH '.$number,
                'building' => 'Gedung DH',
                'floor' => $number < 200 ? 'Lantai 1' : 'Lantai 2',
            ];
        }

        foreach (['Lab Power', 'Lab Komputer', 'Ruang Sidang', 'Ruang Ujian'] as $name) {
            $rooms[] = [
                'name' => $name,
                'building' => 'Gedung DH',
                'floor' => null,
            ];
        }

        foreach ($rooms as $room) {
            Room::firstOrCreate(['name' => $room['name']], $room);
        }

        foreach ([
            ['name' => 'Proyektor', 'category' => 'Elektronik', 'total_quantity' => 4, 'available_quantity' => 3],
            ['name' => 'Kabel HDMI', 'category' => 'Elektronik', 'total_quantity' => 1, 'available_quantity' => 0],
            ['name' => 'Kursi', 'category' => 'Perabot', 'total_quantity' => 80, 'available_quantity' => 80],
            ['name' => 'Meja', 'category' => 'Perabot', 'total_quantity' => 20, 'available_quantity' => 20],
        ] as $item) {
            Item::firstOrCreate(['name' => $item['name']], $item);
        }
    }
}
