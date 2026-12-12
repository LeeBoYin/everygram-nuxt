import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    GEAR_BRANDS,
    getGearBrandSearchTerms,
    normalizeBrandForMatch,
    resolveGearBrand,
    resolveGearBrandKey,
} from '../../utils/constants/gear-brands.ts';
import {
    parseManualMappings,
    planCustomBrandMigrations,
} from '../../functions/scripts/migrate-custom-brands-lib.mjs';

test('every built-in brand key, name, originalName, and alias resolves back to its own key without collisions', () => {
    for (const [key, data] of Object.entries(GEAR_BRANDS)) {
        assert.equal(
            resolveGearBrandKey(key),
            key,
            `key "${key}" should resolve to itself`,
        );
        assert.equal(
            resolveGearBrandKey(data.name),
            key,
            `name "${data.name}" should resolve to "${key}"`,
        );
        if (data.originalName) {
            assert.equal(
                resolveGearBrandKey(data.originalName),
                key,
                `originalName "${data.originalName}" should resolve to "${key}"`,
            );
        }
        for (const alias of data.aliases ?? []) {
            assert.equal(
                resolveGearBrandKey(alias),
                key,
                `alias "${alias}" should resolve to "${key}"`,
            );
        }
    }
});

test('normalizeBrandForMatch folds width, case, diacritics, and punctuation while preserving CJK/kana', () => {
    assert.equal(normalizeBrandForMatch('  Peak Design  '), 'peakdesign');
    assert.equal(
        normalizeBrandForMatch('ＰＥＡＫ　ＤＥＳＩＧＮ'),
        'peakdesign',
    );
    assert.equal(normalizeBrandForMatch("Arc'teryx"), 'arcteryx');
    assert.equal(normalizeBrandForMatch('Arc’teryx'), 'arcteryx');
    assert.equal(normalizeBrandForMatch('Fjällräven'), 'fjallraven');
    assert.equal(normalizeBrandForMatch('Haglöfs'), 'haglofs');
    assert.equal(normalizeBrandForMatch('Klättermusen'), 'klattermusen');
    assert.equal(normalizeBrandForMatch('Norrøna'), 'norrona');
    assert.equal(normalizeBrandForMatch('VÅGA'), 'vaga');
    // Japanese Katakana dakuten must stay intact (not stripped to モンヘル)
    assert.equal(normalizeBrandForMatch('モンベル'), 'モンベル');
    assert.equal(normalizeBrandForMatch('ﾓﾝﾍﾞﾙ'), 'モンベル');
    assert.equal(normalizeBrandForMatch('銳速'), '銳速');
});

test('resolveGearBrandKey resolves case, spacing, diacritics, original names, and aliases', () => {
    assert.equal(resolveGearBrandKey('Mammut'), 'mammut');
    assert.equal(resolveGearBrandKey('  peak   design '), 'peak-design');
    assert.equal(resolveGearBrandKey('PEAK-DESIGN'), 'peak-design');
    assert.equal(resolveGearBrandKey('DJI'), 'da-jiang');
    assert.equal(resolveGearBrandKey('dji'), 'da-jiang');
    assert.equal(resolveGearBrandKey('tnf'), 'the-north-face');
    assert.equal(resolveGearBrandKey('HMG'), 'hyperlite');
    assert.equal(resolveGearBrandKey('hoka'), 'hoka-one-one');
    assert.equal(resolveGearBrandKey('Zer0g Gear'), 'zero-g-gear');
    assert.equal(resolveGearBrandKey('montbell'), 'mont-bell');
    assert.equal(resolveGearBrandKey('モンベル'), 'mont-bell');
    assert.equal(resolveGearBrandKey('銳速'), 'race-on');
    assert.equal(resolveGearBrandKey('Fjallraven'), 'fjallraven');
    assert.equal(resolveGearBrandKey('Norrona'), 'norrona');
    assert.equal(resolveGearBrandKey('arcteryx'), 'arcteryx');

    // Typos and non-brands must NOT auto-match
    assert.equal(resolveGearBrandKey('ze0g gear'), undefined);
    assert.equal(resolveGearBrandKey('n/a'), undefined);
    assert.equal(resolveGearBrandKey('   '), undefined);
    assert.equal(resolveGearBrandKey(undefined), undefined);
});

test('resolveGearBrand returns built-in key, trimmed custom brand, or undefined', () => {
    assert.deepEqual(resolveGearBrand('Peak Design'), { key: 'peak-design' });
    assert.deepEqual(resolveGearBrand('DJI'), { key: 'da-jiang' });
    assert.deepEqual(resolveGearBrand('  My Indie Brand  '), {
        custom: 'My Indie Brand',
    });
    assert.equal(resolveGearBrand(''), undefined);
    assert.equal(resolveGearBrand('   '), undefined);
    assert.equal(resolveGearBrand(null), undefined);
    assert.equal(resolveGearBrand(undefined), undefined);
});

test('getGearBrandSearchTerms includes key, name, originalName, and aliases', () => {
    const terms = getGearBrandSearchTerms('da-jiang');
    assert.ok(terms.includes('da-jiang'));
    assert.ok(terms.includes('DJI | Da-Jiang'));
    assert.ok(terms.includes('DJI'));

    const montbellTerms = getGearBrandSearchTerms('mont-bell');
    assert.ok(montbellTerms.includes('モンベル'));
    assert.deepEqual(getGearBrandSearchTerms('non-existent'), []);
});

test('parseManualMappings validates format and target brand keys', () => {
    const mappings = parseManualMappings(['ze0g gear=zero-g-gear'], {
        'The NorthFace': 'the-north-face',
    });
    assert.equal(mappings.byDisplay.get('ze0g gear'), 'zero-g-gear');
    assert.equal(mappings.byNormalized.get('thenorthface'), 'the-north-face');

    assert.throws(
        () => parseManualMappings(['ze0g gear=not-a-real-brand']),
        /Invalid target brand key/,
    );
    assert.throws(
        () => parseManualMappings(['missing-equals']),
        /Invalid --map value/,
    );
});

test('planCustomBrandMigrations plans auto + manual migrations and reports unmatched cleanly', () => {
    const manualMappings = parseManualMappings(['ze0g gear=zero-g-gear']);
    const gearDocs = [
        // Already built-in: ignored
        {
            id: 'g1',
            data: { brand: { key: 'mammut' }, role: { u1: 'owner' } },
        },
        // No brand: ignored
        {
            id: 'g2',
            data: { role: { u1: 'owner' } },
        },
        // Auto-matched variants of same brand
        {
            id: 'g3',
            data: { brand: { custom: 'Mammut' }, role: { u1: 'owner' } },
        },
        {
            id: 'g4',
            data: { brand: { custom: 'mammut' }, role: { u2: 'owner' } },
        },
        // Auto-matched alias
        {
            id: 'g5',
            data: { brand: { custom: 'DJI' }, role: { u1: 'owner' } },
        },
        // Manual typo mapping
        {
            id: 'g6',
            data: { brand: { custom: 'ZE0G GEAR' }, role: { u3: 'owner' } },
        },
        // Missing owner still planned and counted
        {
            id: 'g7',
            data: { brand: { custom: 'Peak Design' }, role: {} },
        },
        // Unmatched custom brands
        {
            id: 'g8',
            data: { brand: { custom: 'n/a' }, role: { u1: 'owner' } },
        },
        {
            id: 'g9',
            data: { brand: { custom: 'N/A' }, role: { u2: 'owner' } },
        },
    ];

    const plan = planCustomBrandMigrations(gearDocs, manualMappings);

    assert.deepEqual(plan.stats, {
        totalScanned: 9,
        customBrandCount: 7,
        matchedCount: 5,
        autoMatchedCount: 4,
        manualMatchedCount: 1,
        unmatchedCount: 2,
        missingOwnerCount: 1,
    });

    assert.deepEqual(
        plan.migrations.map(({ gearId, ownerUid, toKey, source }) => ({
            gearId,
            ownerUid,
            toKey,
            source,
        })),
        [
            { gearId: 'g3', ownerUid: 'u1', toKey: 'mammut', source: 'auto' },
            { gearId: 'g4', ownerUid: 'u2', toKey: 'mammut', source: 'auto' },
            { gearId: 'g5', ownerUid: 'u1', toKey: 'da-jiang', source: 'auto' },
            {
                gearId: 'g6',
                ownerUid: 'u3',
                toKey: 'zero-g-gear',
                source: 'manual',
            },
            {
                gearId: 'g7',
                ownerUid: undefined,
                toKey: 'peak-design',
                source: 'auto',
            },
        ],
    );

    assert.deepEqual(plan.unmatched, [{ custom: 'n/a', count: 2 }]);
    assert.equal(plan.summary[0].toKey, 'mammut');
    assert.equal(plan.summary[0].count, 2);
    assert.deepEqual(plan.summary[0].rawVariants, ['Mammut', 'mammut']);
});
