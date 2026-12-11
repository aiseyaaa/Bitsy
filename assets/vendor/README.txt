Offline libraries for the 3D game (Game 3)
--------------------------------------------------------------
Bitsy ships with its own copy of Three.js so the 3D game works in a
computer lab with no internet:

  assets/vendor/three.module.min.js   (Three.js r160)

Bitsy uses the local copy automatically when this file is present.
If you ever delete it, the game falls back to loading Three.js from:
https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js

GLTFLoader.js and BufferGeometryUtils.js are the matching add-ons.
All of these are open source (MIT license).
