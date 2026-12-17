<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Normalize resource kind, category and tags into dedicated tables.
     *
     * The legacy columns added by 2026_12_16_000001 are backfilled into
     * the taxonomy tables (creating rows for any existing values) and
     * then removed so the normalized relations are the single source of
     * truth.
     */
    public function up(): void
    {
        if (! Schema::hasTable('resource_kinds')) {
            Schema::create('resource_kinds', function (Blueprint $table): void {
                $table->id();
                $table->string('name');
                $table->string('slug')->unique();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('resource_categories')) {
            Schema::create('resource_categories', function (Blueprint $table): void {
                $table->id();
                $table->string('name');
                $table->string('slug')->unique();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('resource_tags')) {
            Schema::create('resource_tags', function (Blueprint $table): void {
                $table->id();
                $table->string('name');
                $table->string('slug')->unique();
                $table->timestamps();
            });
        }

        $now = now();

        $canonicalKinds = [
            ['name' => 'Plantilla', 'slug' => 'plantilla'],
            ['name' => 'E-book', 'slug' => 'ebook'],
            ['name' => 'Guía', 'slug' => 'guia'],
            ['name' => 'Dataset', 'slug' => 'dataset'],
            ['name' => 'Asset', 'slug' => 'asset'],
            ['name' => 'Bundle', 'slug' => 'bundle'],
            ['name' => 'Otro', 'slug' => 'otro'],
        ];

        DB::table('resource_kinds')->insertOrIgnore(array_map(
            fn (array $kind): array => [
                ...$kind,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            $canonicalKinds,
        ));

        $defaultKindId = DB::table('resource_kinds')->where('slug', 'otro')->value('id');

        if (! Schema::hasColumn('resources', 'kind_id') || ! Schema::hasColumn('resources', 'category_id')) {
            Schema::table('resources', function (Blueprint $table) use ($defaultKindId): void {
                if (! Schema::hasColumn('resources', 'kind_id')) {
                    $table->foreignId('kind_id')
                        ->default($defaultKindId)
                        ->after('is_active')
                        ->constrained('resource_kinds')
                        ->restrictOnDelete();
                    $table->index('kind_id');
                }

                if (! Schema::hasColumn('resources', 'category_id')) {
                    $table->foreignId('category_id')
                        ->nullable()
                        ->after('kind_id')
                        ->constrained('resource_categories')
                        ->restrictOnDelete();
                    $table->index('category_id');
                }
            });
        }

        if (! Schema::hasTable('resource_resource_tag')) {
            Schema::create('resource_resource_tag', function (Blueprint $table): void {
                $table->foreignId('resource_id')
                    ->constrained('resources')
                    ->cascadeOnDelete();
                $table->foreignId('resource_tag_id')
                    ->constrained('resource_tags')
                    ->restrictOnDelete();

                $table->primary(['resource_id', 'resource_tag_id']);
            });
        }

        if (Schema::hasColumns('resources', ['kind', 'category', 'tags'])) {
            $this->backfillTaxonomies();

            Schema::table('resources', function (Blueprint $table): void {
                $table->dropIndex(['kind']);
                $table->dropIndex(['category']);
                $table->dropColumn(['kind', 'category', 'tags']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('resources', function (Blueprint $table): void {
            $table->string('kind')->nullable()->default('otro');
            $table->string('category')->nullable();
            $table->json('tags')->nullable();
            $table->index('kind');
            $table->index('category');
        });

        $this->restoreLegacyColumns();

        Schema::table('resources', function (Blueprint $table): void {
            $table->dropForeign(['kind_id']);
            $table->dropForeign(['category_id']);
            $table->dropIndex(['kind_id']);
            $table->dropIndex(['category_id']);
            $table->dropColumn(['kind_id', 'category_id']);
        });

        Schema::dropIfExists('resource_resource_tag');
        Schema::dropIfExists('resource_tags');
        Schema::dropIfExists('resource_categories');
        Schema::dropIfExists('resource_kinds');
    }

    /**
     * Move the legacy string/json values into the normalized tables.
     */
    private function backfillTaxonomies(): void
    {
        $kinds = DB::table('resource_kinds')->pluck('id', 'slug')->all();
        $categories = DB::table('resource_categories')->pluck('id', 'slug')->all();
        $tags = DB::table('resource_tags')->pluck('id', 'slug')->all();
        $now = now();

        DB::table('resources')
            ->select(['id', 'kind', 'category', 'tags'])
            ->orderBy('id')
            ->chunkById(200, function (Collection $rows) use (&$kinds, &$categories, &$tags, $now): void {
                foreach ($rows as $row) {
                    $kindValue = is_string($row->kind) ? trim($row->kind) : '';
                    $kindSlug = Str::slug($kindValue) ?: 'otro';

                    if (! isset($kinds[$kindSlug])) {
                        DB::table('resource_kinds')->insertOrIgnore([
                            'name' => $this->displayName($kindValue, 'Otro'),
                            'slug' => $kindSlug,
                            'created_at' => $now,
                            'updated_at' => $now,
                        ]);
                        $kinds[$kindSlug] = DB::table('resource_kinds')->where('slug', $kindSlug)->value('id');
                    }

                    $categoryId = null;

                    if (is_string($row->category) && trim($row->category) !== '') {
                        $categoryName = trim($row->category);
                        $categorySlug = Str::slug($categoryName) ?: 'category';

                        if (! isset($categories[$categorySlug])) {
                            DB::table('resource_categories')->insertOrIgnore([
                                'name' => $categoryName,
                                'slug' => $categorySlug,
                                'created_at' => $now,
                                'updated_at' => $now,
                            ]);
                            $categories[$categorySlug] = DB::table('resource_categories')->where('slug', $categorySlug)->value('id');
                        }

                        $categoryId = $categories[$categorySlug];
                    }

                    DB::table('resources')->where('id', $row->id)->update([
                        'kind_id' => $kinds[$kindSlug] ?? $kinds['otro'] ?? null,
                        'category_id' => $categoryId,
                    ]);

                    $legacyTags = is_string($row->tags) ? json_decode($row->tags, true) : $row->tags;
                    $legacyTags = is_array($legacyTags) ? $legacyTags : [];

                    foreach ($legacyTags as $legacyTag) {
                        if (! is_string($legacyTag) || trim($legacyTag) === '') {
                            continue;
                        }

                        $tagName = trim($legacyTag);
                        $tagSlug = Str::slug($tagName) ?: 'tag';

                        if (! isset($tags[$tagSlug])) {
                            DB::table('resource_tags')->insertOrIgnore([
                                'name' => $tagName,
                                'slug' => $tagSlug,
                                'created_at' => $now,
                                'updated_at' => $now,
                            ]);
                            $tags[$tagSlug] = DB::table('resource_tags')->where('slug', $tagSlug)->value('id');
                        }

                        DB::table('resource_resource_tag')->insertOrIgnore([
                            'resource_id' => $row->id,
                            'resource_tag_id' => $tags[$tagSlug],
                        ]);
                    }
                }
            });
    }

    /**
     * Recreate the legacy string/json columns from the normalized tables.
     */
    private function restoreLegacyColumns(): void
    {
        DB::table('resources')
            ->leftJoin('resource_kinds', 'resources.kind_id', '=', 'resource_kinds.id')
            ->leftJoin('resource_categories', 'resources.category_id', '=', 'resource_categories.id')
            ->select([
                'resources.id',
                'resource_kinds.slug as kind_slug',
                'resource_categories.name as category_name',
            ])
            ->orderBy('resources.id')
            ->chunkById(200, function (Collection $rows): void {
                foreach ($rows as $row) {
                    $tagNames = DB::table('resource_resource_tag')
                        ->join('resource_tags', 'resource_tags.id', '=', 'resource_resource_tag.resource_tag_id')
                        ->where('resource_resource_tag.resource_id', $row->id)
                        ->orderBy('resource_tags.name')
                        ->pluck('resource_tags.name')
                        ->all();

                    DB::table('resources')->where('id', $row->id)->update([
                        'kind' => $row->kind_slug ?: 'otro',
                        'category' => $row->category_name,
                        'tags' => $tagNames === [] ? null : json_encode($tagNames),
                    ]);
                }
            }, 'resources.id', 'id');
    }

    private function displayName(string $value, string $fallback): string
    {
        if ($value === '') {
            return $fallback;
        }

        return Str::of($value)->replace(['-', '_'], ' ')->headline()->toString();
    }
};
