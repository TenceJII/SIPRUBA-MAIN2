<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('shows the admin dashboard to admin users', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)
        ->get('/home')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('admin/Dashboard'));
});

it('keeps the calendar dashboard for mahasiswa users', function () {
    $mahasiswa = User::factory()->create(['role' => 'mahasiswa']);

    $this->actingAs($mahasiswa)
        ->get('/home')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('mahasiswa/index'));
});

it('defaults new users to the mahasiswa role', function () {
    expect(User::factory()->create()->role)->toBe('mahasiswa');
});

it('prevents mahasiswa from opening the admin dashboard route', function () {
    $mahasiswa = User::factory()->create(['role' => 'mahasiswa']);

    $this->actingAs($mahasiswa)
        ->get('/admin/dashboard')
        ->assertForbidden();
});
