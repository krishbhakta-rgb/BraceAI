import {
  DISH_CATEGORY_OF,
  METRICS,
  canonicalKey,
  composeDish,
  composeRationale,
  findPreparationModifier,
  normalizeName,
  recordIdFor,
  toScore,
  type Anchors,
  type ComponentRole,
  type FoodCategory,
  type FoodRecord,
  type Metric,
  type Preparation,
  type Rationale,
  type RecordStatus,
  type Scores,
} from "@braceai/core";
import type { Archetype, GenericFood, Modifier, NonFoodClass, ProductLine, Variant, VisualClass } from "./types.js";

export const SEED_SOURCE = "seed-gen-2026-09" as const;

/** Trailing packaging / unit words that never change what a food *is*. */
export const PACKAGING_SUFFIX =
  /\s+(Can|Bottle|Cup|Box|Bag|Pack|Pouch|Jar|Tub|Carton|Tin|Order|Pint|Packet|Tube|Shot|Bowl|Loaf|Cube|Bakery|Sandwich|Snack|Doughnut|Donut|Pastry)$/i;
/** Fixed so a rebuild from unchanged data is byte-identical (clean git diffs). */
export const SEED_GENERATED_AT = "2026-09-16T00:00:00.000Z";

export interface Overrides {
  [recordId: string]: {
    scores?: Partial<Scores>;
    status?: RecordStatus;
    aliases_add?: string[];
    note?: string;
  };
}

export interface GenerateInput {
  archetypes: Archetype[];
  modifiers: Modifier[];
  inferModifiers: (variantName: string, exclude?: ReadonlySet<string>) => Modifier[];
  products: ProductLine[];
  generics: GenericFood[];
  nonfood: NonFoodClass[];
  overrides?: Overrides;
}

export interface GenerateOutput {
  records: FoodRecord[];
  classes: VisualClass[];
  dictionaries: {
    archetypes: Record<string, { rationale: Rationale; anchors: Anchors }>;
    modifiers: Record<string, { clause: Partial<Record<Metric, string>> }>;
  };
  warnings: string[];
  stats: {
    archetypes: number;
    product_lines: number;
    products: number;
    generics: number;
    composites: number;
    records: number;
    classes: number;
    aliases: number;
    by_status: Record<RecordStatus, number>;
    by_category: Partial<Record<FoodCategory, number>>;
  };
}

function applyModifier(scores: Scores, m: Modifier): Scores {
  const out = { ...scores };
  for (const metric of METRICS) {
    let v = out[metric];
    if (m.mult?.[metric] !== undefined) v *= m.mult[metric]!;
    if (m.add?.[metric] !== undefined) v += m.add[metric]!;
    if (m.floor?.[metric] !== undefined) v = Math.max(v, m.floor[metric]!);
    if (m.cap?.[metric] !== undefined) v = Math.min(v, m.cap[metric]!);
    out[metric] = toScore(v);
  }
  return out;
}

function applyCaps(scores: Scores, caps: Partial<Scores> | undefined): Scores {
  if (!caps) return scores;
  const out = { ...scores };
  for (const m of METRICS) if (caps[m] !== undefined) out[m] = Math.min(out[m], caps[m]!);
  return out;
}

function classIdForGeneric(name: string): string {
  return `gen:${normalizeName(name)}`;
}
function classIdForLine(brand: string, line: string): string {
  return `line:${normalizeName(brand)}|${normalizeName(line)}`;
}

export function generate(input: GenerateInput): GenerateOutput {
  const warnings: string[] = [];
  const archetypes = new Map<string, Archetype>();
  for (const a of input.archetypes) {
    if (archetypes.has(a.id)) warnings.push(`duplicate archetype id ${a.id}`);
    archetypes.set(a.id, a);
  }
  const modifiersById = new Map(input.modifiers.map((m) => [m.id, m]));
  const usedModifiers = new Set<string>();

  const records = new Map<string, FoodRecord>();
  const classes = new Map<string, VisualClass>();

  const getArch = (id: string, ctx: string): Archetype => {
    const a = archetypes.get(id);
    if (!a) throw new Error(`${ctx}: unknown archetype "${id}"`);
    return a;
  };
  const getMods = (ids: readonly string[] | undefined, ctx: string): Modifier[] =>
    (ids ?? []).map((id) => {
      const m = modifiersById.get(id);
      if (!m) throw new Error(`${ctx}: unknown modifier "${id}"`);
      return m;
    });

  const build = (opts: {
    name: string;
    preparation: Preparation;
    archetype: Archetype;
    mods: Modifier[];
    overrides?: Partial<Scores> | undefined;
    category?: FoodCategory | undefined;
    aliases?: string[] | undefined;
    components?: FoodRecord["components"];
    scoresOverrideAll?: Scores | undefined;
    product?: { brand: string; line: string; variant: string; isDefault: boolean } | undefined;
    visual_class: string;
    ctx: string;
  }): FoodRecord => {
    const { archetype: a } = opts;
    let scores = opts.scoresOverrideAll ?? a.scores;
    for (const m of opts.mods) {
      scores = applyModifier(scores, m);
      usedModifiers.add(m.id);
    }
    scores = applyCaps(scores, a.caps);
    if (opts.overrides) scores = { ...scores, ...opts.overrides };
    const modifier_ids = opts.mods.map((m) => m.id);
    const id = recordIdFor(canonicalKey(opts.name, opts.preparation));
    const rec: FoodRecord = {
      id,
      name: opts.name,
      aliases: [...new Set((opts.aliases ?? []).filter((x) => normalizeName(x) !== normalizeName(opts.name)))],
      category: opts.category ?? a.category,
      preparation: opts.preparation,
      scores,
      rationale: composeRationale(a.rationale, opts.mods.map((m) => m.clause)),
      anchors: a.anchors,
      components: opts.components ?? [],
      status: "curated",
      evidence: { source: SEED_SOURCE, scan_id: null, model_confidence: 1, archetype_id: a.id, modifier_ids },
      review: { reviewed_by: null, reviewed_at: null, version: 1 },
      created_at: SEED_GENERATED_AT,
      updated_at: SEED_GENERATED_AT,
      visual_class: opts.visual_class,
    };
    if (opts.product) {
      rec.brand = opts.product.brand;
      rec.product_line = opts.product.line;
      rec.variant = opts.product.variant;
      rec.is_default_variant = opts.product.isDefault;
    }
    const existing = records.get(id);
    if (existing) {
      warnings.push(`duplicate record "${opts.name}" (${opts.preparation}) from ${opts.ctx}; keeping first, merging aliases`);
      existing.aliases = [...new Set([...existing.aliases, ...rec.aliases])];
      return existing;
    }
    records.set(id, rec);
    return rec;
  };

  const addToClass = (cls: VisualClass, rec: FoodRecord, isDefault: boolean) => {
    if (!cls.record_ids.includes(rec.id)) {
      if (isDefault) cls.record_ids.unshift(rec.id);
      else cls.record_ids.push(rec.id);
    }
    if (isDefault || cls.default_record_id === null) cls.default_record_id = rec.id;
  };
  const ensureClass = (id: string, init: Omit<VisualClass, "id" | "record_ids" | "default_record_id" | "family">): VisualClass => {
    let c = classes.get(id);
    if (!c) {
      c = { id, record_ids: [], default_record_id: null, family: null, ...init };
      classes.set(id, c);
    }
    return c;
  };
  const genericPrompts = (v: string) => [`a photo of ${v}`, `a plate of ${v}`, `${v}, food`];
  // Brand names alone mean little to CLIP ("Calbee"); pairing them with the texture archetype's
  // generic name ("Calbee baked potato crisps") anchors the class in what the food looks like.
  const linePrompts = (v: string, kind: string) => [`a photo of ${v}`, `a package of ${v} ${kind}`, `${v} ${kind}, snack food`];

  // ── 1. archetype canonical generics (unless a generic with the same name exists) ────────────
  const genericNames = new Set(input.generics.map((g) => normalizeName(g.name)));
  const allGenerics: GenericFood[] = [...input.generics];
  for (const a of input.archetypes) {
    if (a.abstract) continue;
    if (!genericNames.has(normalizeName(a.name))) {
      allGenerics.push({ name: a.name, archetype: a.id, aliases: a.aliases ?? [], ...(a.visual ? { visual: a.visual } : {}), ...(a.dish ? { dish: a.dish } : {}) });
      genericNames.add(normalizeName(a.name));
    }
  }

  // ── 2. generics (non-composite first so composites can reference them) ───────────────────
  const genericByName = new Map<string, FoodRecord>();
  let genericCount = 0;
  for (const g of allGenerics) {
    if (g.components) continue;
    const a = getArch(g.archetype, `generic "${g.name}"`);
    const prep = g.preparation ?? a.preparation;
    const mods = getMods(g.mods, `generic "${g.name}"`);
    // A generic declared with a different preparation than its archetype gets the §4.4.3 modifier automatically.
    if (prep !== a.preparation) {
      const pm = findPreparationModifier(a.preparation, prep);
      if (pm) {
        const mod = modifiersById.get(pm.id);
        if (!mod) throw new Error(`preparation modifier ${pm.id} missing from MODIFIERS`);
        mods.unshift(mod);
      }
    }
    const category = g.category ?? a.category;
    const visualName = g.visual ?? g.name;
    const classId = g.noVisual ? classIdForGeneric(a.name) : classIdForGeneric(g.name);
    const cls = ensureClass(classId, {
      kind: "generic",
      prompts: genericPrompts(g.noVisual ? (a.visual ?? a.name) : visualName),
      category,
      dish: g.dish ?? a.dish ?? DISH_CATEGORY_OF[category],
      label: g.noVisual ? a.name : g.name,
    });
    const base = build({ name: g.name, preparation: prep, archetype: a, mods, overrides: g.scores, category, aliases: g.aliases, visual_class: classId, ctx: `generic "${g.name}"` });
    genericByName.set(normalizeName(g.name), base);
    addToClass(cls, base, !g.noVisual);
    genericCount++;
    for (const extra of g.preparations ?? []) {
      if (extra === prep) continue;
      const pm = findPreparationModifier(prep, extra);
      if (!pm) {
        warnings.push(`generic "${g.name}": no §4.4.3 modifier from ${prep} to ${extra}; skipped`);
        continue;
      }
      const mod = modifiersById.get(pm.id);
      if (!mod) throw new Error(`preparation modifier ${pm.id} missing from MODIFIERS`);
      const variant = build({ name: g.name, preparation: extra, archetype: a, mods: [...mods, mod], category, aliases: [], visual_class: classId, ctx: `generic "${g.name}" (${extra})` });
      addToClass(cls, variant, false);
    }
  }

  // ── 3. composites ─────────────────────────────────────────────────────────────────────────
  let compositeCount = 0;
  for (const g of allGenerics) {
    if (!g.components) continue;
    const a = getArch(g.archetype, `composite "${g.name}"`);
    const parts: Array<{ rec: FoodRecord; role: ComponentRole }> = [];
    for (const [partName, role] of g.components) {
      const rec = genericByName.get(normalizeName(partName));
      if (!rec) {
        warnings.push(`composite "${g.name}": unknown part "${partName}"; skipped`);
        continue;
      }
      parts.push({ rec, role });
    }
    if (parts.length < 2) {
      warnings.push(`composite "${g.name}" has fewer than 2 resolvable parts; skipped`);
      continue;
    }
    const composed = composeDish(parts.map((p) => ({ name: p.rec.name, role: p.role, scores: p.rec.scores })));
    const category = g.category ?? a.category;
    const classId = classIdForGeneric(g.name);
    const cls = ensureClass(classId, { kind: "generic", prompts: genericPrompts(g.visual ?? g.name), category, dish: g.dish ?? a.dish ?? DISH_CATEGORY_OF[category], label: g.name });
    const rec = build({
      name: g.name,
      preparation: g.preparation ?? a.preparation,
      archetype: a,
      mods: getMods(g.mods, `composite "${g.name}"`),
      scoresOverrideAll: composed.scores,
      overrides: g.scores,
      category,
      aliases: g.aliases,
      components: parts.map((p) => ({ record_id: p.rec.id, role: p.role })),
      visual_class: classId,
      ctx: `composite "${g.name}"`,
    });
    genericByName.set(normalizeName(g.name), rec);
    addToClass(cls, rec, true);
    compositeCount++;
  }

  // ── 4. commercial products ────────────────────────────────────────────────────────────────
  let productCount = 0;
  for (const line of input.products) {
    const lineName = line.line ?? line.brand;
    const lineCtx = `product line "${line.brand} / ${lineName}"`;
    // A `V()` object with the same name as a plain string variant overrides it (same line only).
    // Packaging words on an object variant ("Zero Sugar Can") are dropped so it overrides / names
    // the plain product ("Zero Sugar") instead of creating a near-duplicate record.
    const byName = new Map<string, Variant>();
    const plain = new Set<string>();
    for (const v of line.variants) if (typeof v === "string") plain.add(v);
    for (const v of line.variants) {
      if (typeof v === "string") {
        if (!byName.has(v)) byName.set(v, { name: v });
        continue;
      }
      const stripped = v.name.replace(PACKAGING_SUFFIX, "").trim();
      const name = stripped && (plain.has(stripped) || !byName.has(stripped)) ? stripped : v.name;
      byName.set(name, { ...v, name });
    }
    const variants: Variant[] = [...byName.values()];
    if (variants.length === 0) {
      warnings.push(`${lineCtx}: no variants`);
      continue;
    }
    const defaultName = line.default ?? variants[0]!.name;
    if (!variants.some((v) => v.name === defaultName)) warnings.push(`${lineCtx}: default "${defaultName}" is not a variant`);
    const display = line.visual ?? (normalizeName(lineName) === normalizeName(line.brand) ? line.brand : `${line.brand} ${lineName}`);
    const lineArch = getArch(line.archetype, lineCtx);
    const category = line.category ?? lineArch.category;
    const lineClassId = classIdForLine(line.brand, lineName);
    const lineCls = line.classPerVariant
      ? null
      : ensureClass(lineClassId, { kind: "line", prompts: linePrompts(display, lineArch.visual ?? lineArch.name), category, dish: lineArch.dish ?? DISH_CATEGORY_OF[category], label: display });
    for (const v of variants) {
      const a = v.archetype ? getArch(v.archetype, `${lineCtx} variant "${v.name}"`) : lineArch;
      const vCategory = line.category ?? a.category;
      const cls =
        lineCls ??
        ensureClass(classIdForLine(line.brand, v.name), {
          kind: "line",
          prompts: [`a photo of ${line.brand} ${v.name}`, `${v.name} from ${line.brand}`, `${v.name}, ${a.visual ?? a.name}`],
          category: vCategory,
          dish: a.dish ?? DISH_CATEGORY_OF[vCategory],
          label: `${line.brand} ${v.name}`,
        });
      const classId = cls.id;
      const explicit = getMods(v.mods, `${lineCtx} variant "${v.name}"`);
      const auto = v.noAuto ? [] : input.inferModifiers(v.name, new Set(explicit.map((m) => m.id)));
      const mods = [...auto, ...explicit];
      const isDefault = v.name === defaultName;
      const bare = v.name.trim();
      const sameAsLine = normalizeName(bare) === normalizeName(lineName) || bare === "";
      const name =
        line.nameFormat === "variant-only" ? bare : sameAsLine ? lineName : `${lineName} ${bare}`;
      const aliases = [
        ...(v.aliases ?? []),
        ...(isDefault ? (line.aliases ?? []) : []),
        // The bare brand / line name always finds the default variant ("goldfish" → Goldfish Cheddar).
        ...(isDefault && !line.classPerVariant ? [line.brand, lineName, display] : []),
        ...(line.bareVariantAlias && !sameAsLine ? [bare] : []),
        ...(line.nameFormat === "variant-only" && !sameAsLine ? [`${line.brand} ${bare}`] : []),
      ];
      const rec = build({
        name,
        preparation: line.preparation ?? a.preparation,
        archetype: a,
        mods,
        overrides: v.scores,
        category: vCategory,
        aliases,
        product: {
          brand: line.brand,
          line: line.classPerVariant ? bare : lineName,
          variant: bare,
          isDefault: line.classPerVariant ? true : isDefault,
        },
        visual_class: classId,
        ctx: `${lineCtx} variant "${v.name}"`,
      });
      addToClass(cls, rec, line.classPerVariant ? true : isDefault);
      productCount++;
    }
  }

  // ── 5. non-food classes ───────────────────────────────────────────────────────────────────
  for (const nf of input.nonfood) {
    ensureClass(`nonfood:${nf.id}`, { kind: "nonfood", prompts: nf.prompts, category: null, dish: null, label: nf.id });
  }

  // ── 6. overrides from the review tool ─────────────────────────────────────────────────────
  for (const [id, patch] of Object.entries(input.overrides ?? {})) {
    const rec = records.get(id);
    if (!rec) {
      warnings.push(`override for unknown record ${id}`);
      continue;
    }
    if (patch.scores) rec.scores = { ...rec.scores, ...patch.scores };
    if (patch.status) rec.status = patch.status;
    if (patch.aliases_add) rec.aliases = [...new Set([...rec.aliases, ...patch.aliases_add])];
    rec.evidence = { ...rec.evidence, source: patch.scores ? "reviewer" : rec.evidence.source };
    rec.review = { reviewed_by: "owner", reviewed_at: SEED_GENERATED_AT, version: rec.review.version + 1 };
  }

  const out = [...records.values()];
  for (const c of classes.values()) {
    const def = c.default_record_id ? records.get(c.default_record_id) : undefined;
    c.family = def?.evidence.archetype_id ?? null;
  }
  const by_status: Record<RecordStatus, number> = { curated: 0, provisional: 0, flagged: 0 };
  const by_category: Partial<Record<FoodCategory, number>> = {};
  let aliases = 0;
  for (const r of out) {
    by_status[r.status] = (by_status[r.status] ?? 0) + 1;
    by_category[r.category] = (by_category[r.category] ?? 0) + 1;
    aliases += r.aliases.length;
  }

  const dictionaries = {
    archetypes: Object.fromEntries([...archetypes.values()].map((a) => [a.id, { rationale: a.rationale, anchors: a.anchors }])),
    modifiers: Object.fromEntries(input.modifiers.map((m) => [m.id, { clause: m.clause }])),
  };

  return {
    records: out,
    classes: [...classes.values()],
    dictionaries,
    warnings,
    stats: {
      archetypes: archetypes.size,
      product_lines: input.products.length,
      products: productCount,
      generics: genericCount,
      composites: compositeCount,
      records: out.length,
      classes: classes.size,
      aliases,
      by_status,
      by_category,
    },
  };
}
