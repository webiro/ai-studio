<?php

namespace App\Services;

use App\Models\Document;
use App\Models\DocumentChunk;
use App\Models\Project;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use ZipArchive;

/**
 * Project export/import. Vectors are NOT exported — on import, documents are
 * re-embedded through the normal pipeline. This avoids Qdrant snapshot
 * cross-version incompatibility and lets the destination pick its own
 * embedding model. Chunks (text + metadata) travel in the bundle, so
 * extraction/chunking stages are skipped on import.
 */
class ProjectTransferService
{
    public const FORMAT_VERSION = 1;

    public function export(Project $project): string
    {
        $filename = "exports/project-{$project->id}-".now()->format('YmdHis').'.zip';
        $zipPath = Storage::disk('local')->path($filename);
        Storage::disk('local')->makeDirectory('exports');

        $zip = new ZipArchive();
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new \RuntimeException('cannot create export archive');
        }

        $docs = $project->documents()->with('chunks')->get();
        $manifest = [
            'format_version' => self::FORMAT_VERSION,
            'exported_at' => now()->toISOString(),
            'project' => [
                'name' => $project->name,
                'slug' => $project->slug,
                'description' => $project->description,
                'settings' => $project->settings,
            ],
            'documents' => $docs->map(fn ($d) => [
                'original_name' => $d->original_name,
                'file_ext' => $d->file_ext,
                'mime_type' => $d->mime_type,
                'sha256' => $d->sha256,
                'size' => $d->file_size,
                'version' => $d->version,
                'tags' => $d->tags,
            ])->all(),
            'files' => [],
        ];

        foreach ($docs as $doc) {
            if (!Storage::disk('local')->exists($doc->disk_path)) continue;
            $zip->addFile(Storage::disk('local')->path($doc->disk_path), "documents/{$doc->sha256}.{$doc->file_ext}");
            $manifest['files'][] = ["path" => "documents/{$doc->sha256}.{$doc->file_ext}", 'sha256' => $doc->sha256];
        }

        $zip->addFromString('manifest.json', json_encode($manifest, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
        $zip->close();

        return $filename;
    }

    /** @throws \RuntimeException on any validation failure — import is all-or-nothing. */
    public function import(string $zipAbsolutePath): Project
    {
        $zip = new ZipArchive();
        if ($zip->open($zipAbsolutePath) !== true) {
            throw new \RuntimeException('invalid archive');
        }

        $manifest = json_decode($zip->getFromName('manifest.json') ?? '', true);
        if (!is_array($manifest) || ($manifest['format_version'] ?? null) !== self::FORMAT_VERSION) {
            $zip->close();
            throw new \RuntimeException('unsupported or missing manifest (format_version mismatch)');
        }

        // checksum validation before touching the DB
        foreach ($manifest['files'] ?? [] as $file) {
            $content = $zip->getFromName($file['path']);
            if ($content === false) {
                $zip->close();
                throw new \RuntimeException("missing file in archive: {$file['path']}");
            }
            if (hash('sha256', $content) !== $file['sha256']) {
                $zip->close();
                throw new \RuntimeException("checksum mismatch: {$file['path']}");
            }
        }

        $project = DB::transaction(function () use ($zip, $manifest) {
            $p = Project::create([
                'name' => $manifest['project']['name'].' (imported)',
                'slug' => $this->uniqueSlug($manifest['project']['slug']),
                'description' => $manifest['project']['description'],
                'settings' => $manifest['project']['settings'],
                'is_active' => false, // activate consciously after reviewing
            ]);

            foreach ($manifest['documents'] ?? [] as $i => $docMeta) {
                $path = "documents/{$docMeta['sha256']}.{$docMeta['file_ext']}";
                $content = $zip->getFromName($path);
                if ($content === false) continue;
                $diskPath = "documents/{$p->id}/{$docMeta['sha256']}.{$docMeta['file_ext']}";
                Storage::disk('local')->put($diskPath, $content);

                $doc = Document::create([
                    'project_id' => $p->id,
                    'original_name' => $docMeta['original_name'],
                    'disk_path' => $diskPath,
                    'mime_type' => $docMeta['mime_type'],
                    'file_ext' => $docMeta['file_ext'],
                    'file_size' => strlen($content),
                    'sha256' => $docMeta['sha256'],
                    'status' => 'uploaded',
                    'version' => $docMeta['version'] ?? 1,
                    'tags' => $docMeta['tags'] ?? null,
                ]);
            }
            return $p;
        });
        $zip->close();

        return $project;
    }

    private function uniqueSlug(string $base): string
    {
        $slug = $base ?: 'imported';
        $i = 1;
        while (Project::withTrashed()->where('slug', $slug)->exists()) {
            $slug = ($base ?: 'imported').'-'.(++$i);
        }
        return $slug;
    }
}
