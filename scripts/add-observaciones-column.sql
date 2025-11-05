-- Adding observaciones column to reclamos table
ALTER TABLE reclamos ADD COLUMN IF NOT EXISTS observaciones TEXT;

-- Update RLS policies to allow updates to observaciones column
DROP POLICY IF EXISTS "Users can update their own reclamos" ON reclamos;

CREATE POLICY "Users can update their own reclamos" ON reclamos
FOR UPDATE USING (true)
WITH CHECK (true);
