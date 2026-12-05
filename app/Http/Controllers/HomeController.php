<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function index(Request $request): Response
    {
        if ($request->user()->isAdmin()) {
            return Inertia::render('admin/Dashboard', [
                'pendingCount' => Booking::query()->where('status', 'menunggu')->count(),
            ]);
        }

        return Inertia::render('mahasiswa/index');
    }
}
