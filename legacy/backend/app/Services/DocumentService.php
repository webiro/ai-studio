<?php

namespace App\Services;

use App\Models\Document;
use App\Models\Project;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class DocumentService
{
    public const ALLOWED_EXT = ['pdf', 'docx', 'doc', 'txt', 'csv', 'xlsx', 'xls', 'html', 'md'];

    public function store(Project $project, UploadedFile $file, bool $allowDuplicate = false): array
    {
        $ext = strtolower($file->getClientOriginalExtension());
        if (!in_array($ext, self::ALLOWED_EXT, true)) {
            return ['error' => "unsupported file type: .{$ext}"];
        }

        $sha256 = hash_file('sha256', $file->getRealPath());

        $existing = Document::withTrashed()
            ->where('project_id', $project->id)
            ->where('sha256', $sha256)
            ->whereNull('deleted_at')
            ->first();

        if ($existing && !$allowDuplicate) {
            return ['duplicate' => $existing];
        }

        $path = "documents/{$project->id}/{$sha256}.{$ext}";
        Storage::disk('local')->put($path, file_get_contents($file->getRealPath()));

        $document = Document::create([
            'project_id' => $project->id,
            'original_name' => $file->getClientOriginalName(),
            'disk_path' => $path,
            'mime_type' => $file->getClientMimeType() ?: 'application/octet-stream',
            'file_ext' => $ext,
            'file_size' => filesize($file->getRealPath()),
            'sha256' => $sha256,
            'status' => 'uploaded',
        ]);

        return ['document' => $document];
    }

    public function delete(Document $document): void
    {
        Storage::disk('local')->delete($document->disk_path);
        $document->delete(); // chunks cascade via FK on delete
    }
}
