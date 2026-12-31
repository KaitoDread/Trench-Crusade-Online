const {resolveRoster}=require('./data/resolve.cjs');
module.exports=['703595','say','op','707674'].map(presetId=>resolveRoster({presetId}));
