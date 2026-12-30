import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {setSpruce,branchDetector} from '../src/rendering/winter-spruce.js';
setSpruce(gunzipSync(readFileSync('src/rendering/assets/spruce.gz')));
const trees=[];
trees[501]={x:13,y:1700,z:16,h:16,width:1.2,yaw:.5};
import assert from 'node:assert/strict';
const brush=branchDetector(trees);
const pass=(x,air=0)=>brush({x,y:1700,z:16,air});
assert.equal(pass(7),false);
assert.equal(pass(10),true); // Branch overhang crosses a cell boundary.
assert.equal(pass(10),false);
assert.equal(pass(10,20),false);
assert.equal(pass(10),true);
assert.equal(pass(13,20),false);
assert.equal(pass(13,8),true);
assert.equal(pass(13,8),false);
