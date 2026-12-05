<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Booking extends Model
{
    protected $fillable = [
        'user_id',
        'room_id',
        'item_id',
        'jenis',
        'jumlah',
        'tanggal',
        'jam_mulai',
        'jam_selesai',
        'keperluan',
        'surat_path',
        'status',
        'catatan_admin',
        'reviewed_by',
        'reviewed_at',
        'return_report',
        'item_condition',
        'item_condition_notes',
        'returned_at',
        'completed_at',
        'completed_by',
    ];

    protected function casts(): array
    {
        return [
            'tanggal' => 'date:Y-m-d',
            'reviewed_at' => 'datetime',
            'returned_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function completer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'completed_by');
    }
}
