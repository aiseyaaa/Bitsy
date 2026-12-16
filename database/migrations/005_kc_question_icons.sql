-- 005: pictures for the knowledge-check questions that had none.
--
-- Five questions ask "which of these is ...", so they shipped with no icon and
-- showed no picture. Give each one the icon of the item it is about, so every
-- question in the knowledge check shows a turnable 3D model like the rest.

UPDATE kc_questions SET icon = 'motherboard' WHERE sort_order = 3;
UPDATE kc_questions SET icon = 'scanner' WHERE sort_order = 8;
UPDATE kc_questions SET icon = 'cpu-cooler' WHERE sort_order = 10;
UPDATE kc_questions SET icon = 'power-cable' WHERE sort_order = 11;
UPDATE kc_questions SET icon = 'ssd' WHERE sort_order = 12;
