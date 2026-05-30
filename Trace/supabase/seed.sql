-- Trace — reference data seed for the ingredients & certifications catalogs.
-- These power the rules engine's labels and the "what to verify" guidance.
-- Idempotent: re-running updates rows in place.

insert into public.ingredients (slug, label, category, aliases, description) values
  ('corn',            'Corn derivatives',     'corn',        array['corn','maize','corn syrup','high fructose corn syrup','dextrose','maltodextrin','corn starch','modified corn starch'], 'Corn and common corn-derived ingredients.'),
  ('soy',             'Soy',                  'soy',         array['soy','soya','soybean','soy lecithin','soy protein','soybean oil','textured vegetable protein'], 'Soy and soy-derived ingredients.'),
  ('seed_oil',        'Seed oil',             'seed_oil',    array['canola oil','rapeseed oil','soybean oil','sunflower oil','safflower oil','corn oil','cottonseed oil','grapeseed oil','rice bran oil','vegetable oil'], 'Industrial seed/vegetable oils.'),
  ('added_sugar',     'Added sugar',          'added_sugar', array['sugar','cane sugar','brown sugar','high fructose corn syrup','corn syrup','glucose syrup','agave','honey','maple syrup','dextrose','fruit juice concentrate','molasses'], 'Caloric sweeteners added during processing.'),
  ('artificial_color','Artificial colors',    'artificial_color', array['red 40','yellow 5','yellow 6','blue 1','blue 2','red 3','fd&c','tartrazine','allura red','artificial color'], 'Synthetic FD&C color additives.'),
  ('preservative',    'Preservatives',        'preservative', array['sodium benzoate','potassium sorbate','bha','bht','sodium nitrite','sodium nitrate','calcium propionate','tbhq','sulfur dioxide','sorbic acid','celery powder'], 'Common chemical and natural preservatives.'),
  ('gum_stabilizer',  'Gums / stabilizers',   'gum_stabilizer', array['xanthan gum','guar gum','carrageenan','locust bean gum','cellulose gum','gellan gum','pectin','soy lecithin','sunflower lecithin'], 'Texturizers, emulsifiers and stabilizers.'),
  ('natural_flavor',  'Natural flavor',       'natural_flavor', array['natural flavor','natural flavors','natural flavour','flavoring'], 'Undisclosed flavor compounds.'),
  ('artificial_sweetener','Artificial sweeteners','artificial_sweetener', array['aspartame','sucralose','acesulfame','saccharin','neotame'], 'Non-nutritive synthetic sweeteners.')
on conflict (slug) do update set
  label = excluded.label, category = excluded.category,
  aliases = excluded.aliases, description = excluded.description;

insert into public.certifications (slug, label, description, verification_note) values
  ('organic',         'Organic',                  'USDA/EU organic production claim.', 'Verify against a certifier and certification number; "made with organic" is weaker than "organic".'),
  ('non_gmo',         'Non-GMO',                  'Free of genetically modified ingredients.', 'Look for Non-GMO Project verification; an unbacked label claim is weaker.'),
  ('grass_fed',       'Grass-fed',                'Ruminant raised on a grass/forage diet.', 'Confirm a certifying body and whether animals are grass-finished, not just grass-fed.'),
  ('pasture_raised',  'Pasture-raised',           'Animals raised on pasture.', 'Definitions vary widely; confirm the standard behind the claim.'),
  ('no_antibiotics',  'No antibiotics',           'Raised without antibiotics.', 'Often self-asserted; a USDA Process Verified or third-party seal is stronger.'),
  ('no_hormones',     'No added hormones',        'No added growth hormones.', 'Hormones are prohibited in pork/poultry by law, so the claim is less meaningful there.'),
  ('whole_grain',     'Whole grain',              'Made with whole grains.', 'Confirmable from the ingredient list when whole grain is listed first.'),
  ('non_seed_oil',    'No seed oils',             'Free of industrial seed oils.', 'Confirmable directly from the ingredient list.')
on conflict (slug) do update set
  label = excluded.label, description = excluded.description,
  verification_note = excluded.verification_note;
