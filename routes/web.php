<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\FacilityCatalogController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\MahasiswaDashboardController;
use App\Http\Controllers\PeminjamanController;
use App\Http\Controllers\ProfileController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Home', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
    ]);
});

Route::get('home', [HomeController::class, 'index'])
    ->middleware(['auth', 'verified', 'role:admin,mahasiswa,user'])
    ->name('dashboard');

Route::middleware(['auth', 'role:admin'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {

        Route::get('/dashboard', fn () => redirect()->route('dashboard'))
            ->name('dashboard');
        Route::get('/pengajuan-masuk', [AdminController::class, 'applications'])
            ->name('pengajuan.index');
        Route::get('/pengembalian', [AdminController::class, 'returns'])
            ->name('pengembalian.index');
        Route::patch('/pengembalian/{booking}/selesai', [AdminController::class, 'completeReturn'])
            ->name('pengembalian.complete');
        Route::patch('/pengajuan/{booking}/status', [AdminController::class, 'updateStatus'])
            ->name('pengajuan.status');
        Route::get('/pengajuan/{booking}/surat', [AdminController::class, 'downloadAttachment'])
            ->name('pengajuan.surat');
    });

// Role "user" tetap diterima untuk kompatibilitas selama data lama dimigrasikan.
Route::middleware(['auth', 'role:mahasiswa,user'])
    ->prefix('mahasiswa')
    ->name('mahasiswa.')
    ->group(function () {

        Route::get('/dashboard', fn () => redirect()->route('dashboard'))
            ->name('dashboard');
        Route::get('/kalender/events', [MahasiswaDashboardController::class, 'events'])
            ->name('kalender.events');
        Route::get('/katalog', [FacilityCatalogController::class, 'index'])
            ->name('katalog');
        Route::get('/peminjaman/create', [PeminjamanController::class, 'create'])
            ->name('peminjaman.create');
        Route::post('/peminjaman', [PeminjamanController::class, 'store'])
            ->name('peminjaman.store');
        Route::get('/peminjaman/{booking}/edit', [PeminjamanController::class, 'edit'])
            ->name('peminjaman.edit');
        Route::get('/peminjaman/{booking}/surat', [PeminjamanController::class, 'downloadLetter'])
            ->name('peminjaman.surat');
        Route::put('/peminjaman/{booking}', [PeminjamanController::class, 'update'])
            ->name('peminjaman.update');
        Route::get('/peminjaman', [PeminjamanController::class, 'index'])
            ->name('peminjaman.index');
        Route::get('/pengembalian', [PeminjamanController::class, 'returns'])
            ->name('pengembalian.index');
        Route::post('/pengembalian/{booking}', [PeminjamanController::class, 'submitReturn'])
            ->name('pengembalian.store');
    });

Route::middleware(['auth', 'role:mahasiswa,user'])
    ->get('/dashboard-user', fn () => redirect()->route('dashboard'))
    ->name('user.dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
