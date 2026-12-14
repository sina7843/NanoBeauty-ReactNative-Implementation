-- NANO-17 phase 4 (R5-DEV-2, STF-06 / TAB-02): a campaign has its own Discount, and eligible items are picked
-- treatments whose was / now prices come from the catalogue and that discount (recomputed on publish). Existing
-- campaigns keep working: their typed lines stay as they are; a line is linked to the treatment of the same name only
-- when its "was" equals that treatment's fixed price (so the TRT-05 promo price it starts showing is the true one),
-- and the discount is filled in only where the old data states it unambiguously. Running this again changes nothing.

ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS discount jsonb;

-- Link legacy lines by name + matching regular price.
UPDATE campaigns c
   SET eligible = sub.el
  FROM (
    SELECT c2.id,
           jsonb_agg(
             CASE WHEN x.e ? 'serviceId' THEN x.e
                  ELSE COALESCE(
                    (SELECT x.e || jsonb_build_object('serviceId', s.id)
                       FROM services s
                      WHERE lower(trim(s.name)) = lower(trim(x.e ->> 'title'))
                        AND s.status <> 'draft'
                        AND s.price ->> 'kind' = 'fixed'
                        AND (s.price ->> 'amount')::numeric = (x.e ->> 'was')::numeric
                      ORDER BY s.id LIMIT 1),
                    x.e)
             END ORDER BY x.o) AS el
      FROM campaigns c2, jsonb_array_elements(c2.eligible) WITH ORDINALITY AS x(e, o)
     GROUP BY c2.id
  ) sub
 WHERE c.id = sub.id AND c.eligible IS DISTINCT FROM sub.el;

-- Discount from the old lines when every line is the same whole percent off.
UPDATE campaigns c
   SET discount = jsonb_build_object('type', 'percent', 'value', p.lo)
  FROM (
    SELECT c2.id,
           MIN(round(100 * ((e ->> 'was')::numeric - (e ->> 'now')::numeric) / NULLIF((e ->> 'was')::numeric, 0))) AS lo,
           MAX(round(100 * ((e ->> 'was')::numeric - (e ->> 'now')::numeric) / NULLIF((e ->> 'was')::numeric, 0))) AS hi,
           bool_and((e ->> 'was')::numeric > 0) AS priced
      FROM campaigns c2, jsonb_array_elements(c2.eligible) e
     GROUP BY c2.id
  ) p
 WHERE c.id = p.id AND c.discount IS NULL AND p.priced AND p.lo = p.hi AND p.lo BETWEEN 1 AND 100;

-- Otherwise from its one linked, not archived promo code (e.g. Halloween glow and HALLO26, "20% off facials").
UPDATE campaigns c
   SET discount = pc.discount
  FROM promo_codes pc
 WHERE pc.campaign_id = c.id AND c.discount IS NULL AND pc.archived_at IS NULL AND pc.discount IS NOT NULL
   AND (SELECT COUNT(*) FROM promo_codes q WHERE q.campaign_id = c.id AND q.archived_at IS NULL) = 1;

-- A draft in progress gets the same discount (it parses without one too: null).
UPDATE campaigns
   SET draft = draft || jsonb_build_object('discount', discount)
 WHERE draft IS NOT NULL AND NOT (draft ? 'discount') AND discount IS NOT NULL;
