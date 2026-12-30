# 3D art kit

- **Material:** real handloom cloth, and lacquered turned wood like Channapatna and Etikoppaka toys
- **Palette:** saffron `#F58220`, leaf `#0E7A35`, navy `#17196B`, natural wood
- **Face:** none. The cloth is the character.
- **Background:** warm wall for cloth, transparent for objects
- **Subjects:** loom, charkha (still and 36 wheel frames), marigold toran, thread spools, cloth bag, shuttle, and six floating cloths, one for each category

Made in Blender 5.2 with Cycles on the GPU. `art/textiles.py` draws each weave thread by thread, `art/render_textiles.py` hangs and folds the cloth, `art/render_props.py` builds the objects, and `art/render_cloths.py` makes the floating category cloths.

To remake the charkha: run `render_props.py -- <folder> charkha toran`, then `render_props.py -- <folder> spin 36 .06 .115 .585 .79` until all 36 frames exist, then `python art/pack_charkha.py <folder>`. These use EEVEE, which needs far less GPU memory than Cycles.
