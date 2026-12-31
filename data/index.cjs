'use strict';

const {loadCatalog}=require('./catalog.cjs');
module.exports=loadCatalog({
  version:1,
  sources:[
    {id:'rosters',document:'docs/v0.18/ROSTERS.md',revision:'v0.18 Batch 00'},
    {id:'decisions',document:'docs/DECISIONS.md',revision:'v0.18 Batch 00'},
    {id:'equipment',document:'docs/EQUIPMENT.md',revision:'v0.18 Batch 00'},
    {id:'rules',document:'docs/RULES.md',revision:'v0.18 Batch 00'}
  ],
  factions:require('./factions.json'),
  variants:require('./variants.json'),
  models:require('./models.json'),
  weapons:require('./weapons.json'),
  battlekit:require('./battlekit.json'),
  abilities:require('./abilities.json'),
  keywords:require('./keywords.json'),
  upgrades:require('./upgrades.json'),
  presets:require('./presets.json'),
  external:require('./external.json')
});
