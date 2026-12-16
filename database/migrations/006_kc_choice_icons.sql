-- 006: question 3 of the knowledge check shows a model on every choice.
--
-- The four storage columns hold the icon of the device each choice names. When a
-- choice has an icon the question shows a turnable 3D model inside that choice
-- (instead of one picture above the question). Add the columns and fill them in
-- for the "which part is the main circuit board" question, then drop the single
-- picture it had.

ALTER TABLE kc_questions ADD COLUMN choice_a_icon VARCHAR(60) NULL;
ALTER TABLE kc_questions ADD COLUMN choice_b_icon VARCHAR(60) NULL;
ALTER TABLE kc_questions ADD COLUMN choice_c_icon VARCHAR(60) NULL;
ALTER TABLE kc_questions ADD COLUMN choice_d_icon VARCHAR(60) NULL;

UPDATE kc_questions SET icon = NULL, choice_a_icon = 'motherboard', choice_b_icon = 'gpu', choice_c_icon = 'ssd', choice_d_icon = 'case-fan' WHERE game = 1 AND sort_order = 3;
