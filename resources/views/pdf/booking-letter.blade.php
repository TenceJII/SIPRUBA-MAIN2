<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Surat Pengajuan Peminjaman</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; color: #1e293b; font-size: 12px; line-height: 1.6; }
        h1 { margin: 0; text-align: center; font-size: 18px; }
        .subtitle { margin: 4px 0 24px; text-align: center; color: #475569; }
        table { width: 100%; border-collapse: collapse; margin: 16px 0; }
        td { padding: 6px 4px; vertical-align: top; }
        td:first-child { width: 150px; }
        .notice { margin-top: 20px; padding: 10px; background: #f1f5f9; }
        .signature { margin-top: 48px; text-align: right; }
    </style>
</head>
<body>
    <h1>SURAT PENGAJUAN PEMINJAMAN FASILITAS</h1>
    <p class="subtitle">Dokumen pengajuan mahasiswa</p>

    <p>Saya yang bertanda tangan di bawah ini:</p>
    <table>
        <tr><td>Nama</td><td>: {{ $booking->user->name }}</td></tr>
        <tr><td>NIM</td><td>: {{ $booking->user->nim }}</td></tr>
        <tr><td>Email</td><td>: {{ $booking->user->email }}</td></tr>
    </table>

    <p>Dengan ini mengajukan peminjaman fasilitas dengan rincian sebagai berikut:</p>
    <table>
        <tr><td>Jenis fasilitas</td><td>: {{ ucfirst($booking->jenis) }}</td></tr>
        <tr><td>Nama fasilitas</td><td>: {{ $booking->room?->name ?? $booking->item?->name ?? 'Fasilitas tidak tersedia' }}</td></tr>
        @if ($booking->jenis === 'barang')
            <tr><td>Jumlah</td><td>: {{ $booking->jumlah }} unit</td></tr>
        @endif
        <tr><td>Tanggal</td><td>: {{ $booking->tanggal->format('d-m-Y') }}</td></tr>
        <tr><td>Waktu</td><td>: {{ substr((string) $booking->jam_mulai, 0, 5) }}–{{ substr((string) $booking->jam_selesai, 0, 5) }}</td></tr>
        <tr><td>Keperluan</td><td>: {{ $booking->keperluan }}</td></tr>
        <tr><td>Status</td><td>: Menunggu validasi Admin</td></tr>
    </table>

    <p class="notice">Surat ini dibuat secara otomatis pada {{ $generatedAt->format('d-m-Y H:i') }} WITA dan merupakan dokumen pengajuan, bukan bukti persetujuan peminjaman.</p>

    <div class="signature">
        <p>Pemohon,</p>
        <br><br>
        <p><strong>{{ $booking->user->name }}</strong><br>NIM {{ $booking->user->nim }}</p>
    </div>
</body>
</html>
