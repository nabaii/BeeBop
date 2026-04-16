-- Write policies for housing_student_rooms.
-- Read policy already exists; this adds INSERT / UPDATE / DELETE via service-role
-- and owner-scoped writes so property owners can manage their own rooms.

-- Service-role full access (used by API routes with admin client)
create policy "housing_student_rooms_service_insert"
  on housing_student_rooms for insert
  with check (true);

create policy "housing_student_rooms_service_update"
  on housing_student_rooms for update
  using (true)
  with check (true);

create policy "housing_student_rooms_service_delete"
  on housing_student_rooms for delete
  using (true);

-- Owner-scoped access: owners can manage rooms on their own properties
create policy "housing_student_rooms_owner_insert"
  on housing_student_rooms for insert
  with check (
    exists (
      select 1 from housing_properties
      where housing_properties.id = housing_student_rooms.property_id
        and housing_properties.owner_id = auth.uid()
    )
  );

create policy "housing_student_rooms_owner_update"
  on housing_student_rooms for update
  using (
    exists (
      select 1 from housing_properties
      where housing_properties.id = housing_student_rooms.property_id
        and housing_properties.owner_id = auth.uid()
    )
  );

create policy "housing_student_rooms_owner_delete"
  on housing_student_rooms for delete
  using (
    exists (
      select 1 from housing_properties
      where housing_properties.id = housing_student_rooms.property_id
        and housing_properties.owner_id = auth.uid()
    )
  );
