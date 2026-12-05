<?php

namespace App\Http\Controllers;

use App\Models\Item;
use App\Models\Room;
use Inertia\Inertia;
use Inertia\Response;

class FacilityCatalogController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('mahasiswa/katalog', [
            'rooms' => Room::query()->orderBy('name')->get([
                'id',
                'name',
                'building',
                'floor',
                'capacity',
                'is_available',
            ]),
            'items' => Item::query()->orderBy('name')->get([
                'id',
                'name',
                'category',
                'total_quantity',
                'available_quantity',
                'is_available',
            ]),
        ]);
    }
}
